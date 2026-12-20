"""Ranking backtest over many coins (D-135): rank, hold the top and the bottom, rebalance.

Timing (no look-ahead):
  * Everything that decides a trade on day T uses daily candles that closed by T 00:00 UTC and funding paid
    before T 00:00. The trade happens at the OPEN of day T.
  * The coins to choose from are picked again at every rebalancing: the `universe` largest by dollar volume of the
    last 30 finished days, among coins with at least 90 days of history. Coins that have since been delisted are
    included, so the test does not only contain survivors.
Money:
  * Positions are numbers of coins, set at each rebalancing from the capital of that moment, and left alone in
    between. Costs are charged on everything traded, also on closing. Funding is paid or received at every
    settlement while a position is open; its size uses that day's opening price.
  * A coin whose candles end while it is held is closed at its last close, with costs; the money waits until the next
    rebalancing.
"""
from __future__ import annotations

import hashlib
import json
import math
from dataclasses import asdict, dataclass

import numpy as np
import pandas as pd

SCORES = ("return", "funding", "volatility")
SIDES = ("long_short", "long", "short")
WEIGHTINGS = ("equal", "inverse_vol")
MIN_HISTORY, VOLUME_DAYS, VOL_DAYS = 90, 30, 60
DAY = pd.Timedelta(days=1)


@dataclass(frozen=True)
class RankingRules:
    score: str = "return"        # what coins are ranked by
    lookback: int = 21           # days
    skip: int = 0                # newest days left out of the score (return only)
    hold: int = 7                # days between rebalancings
    universe: int = 30           # largest coins to choose from
    picks: int = 6               # coins per side
    reverse: bool = False        # buy the LOWEST score instead of the highest
    side: str = "long_short"
    weighting: str = "equal"

    def __post_init__(self):
        if self.score not in SCORES or self.side not in SIDES or self.weighting not in WEIGHTINGS:
            raise ValueError("unknown score, side or weighting")
        if not 5 <= self.universe <= 50:
            raise ValueError("the number of coins to choose from must be 5 to 50")
        if not 1 <= self.picks <= self.universe // 2:
            raise ValueError("coins per side must be 1 to half of the coins to choose from")
        if not 2 <= self.lookback <= 365 or not 0 <= self.skip < self.lookback:
            raise ValueError("the lookback must be 2 to 365 days, and fewer days skipped than that")
        if not 1 <= self.hold <= 90:
            raise ValueError("rebalancing must be every 1 to 90 days")

    def warmup(self) -> int:
        """Days of candles needed before the first trade."""
        return max(MIN_HISTORY, self.lookback, VOL_DAYS if self.weighting == "inverse_vol" else 0) + 2


def rebalance_days(start: pd.Timestamp, end: pd.Timestamp, hold: int) -> list[pd.Timestamp]:
    """Every `hold` days, counted from Monday 2020-01-06, so moving the start of the window does not move the days."""
    anchor = pd.Timestamp("2020-01-06", tz="UTC")
    first = anchor + DAY * (math.ceil((start - anchor) / DAY / hold) * hold)
    return list(pd.date_range(first, end, freq=DAY * hold))


def members(close: pd.DataFrame, dollars: pd.DataFrame, day: pd.Timestamp, n: int) -> list[str]:
    """The n largest coins as known at `day` 00:00, largest first."""
    i = close.index.get_indexer([day - DAY])[0] + 1      # rows up to the last finished day; one row per day
    if i < MIN_HISTORY:
        return []
    size = dollars.to_numpy()[i - VOLUME_DAYS:i].sum(axis=0)
    ok = ~np.isnan(close.to_numpy()[i - MIN_HISTORY:i]).any(axis=0) & ~np.isnan(size)
    names = close.columns
    return sorted((names[k] for k in np.flatnonzero(ok)), key=lambda s, size=dict(zip(names, size, strict=True)): (-size[s], s))[:n]


def scores(rules: RankingRules, close: pd.DataFrame, funding: dict[str, pd.Series], coins: list[str], day: pd.Timestamp) -> pd.Series:
    last = day - DAY
    if rules.score == "funding":
        start, out = day - DAY * rules.lookback, {}
        for s in coins:
            f = funding.get(s)
            if f is None:
                continue
            a, b = f.index.searchsorted(start), f.index.searchsorted(day)     # start <= time < day
            if b > a:
                out[s] = float(f.to_numpy()[a:b].sum()) / rules.lookback * 365   # per year
        return pd.Series(out, dtype="float64")
    if rules.score == "volatility":
        window = close.loc[last - DAY * rules.lookback:last, coins]
        moves = window.pct_change(fill_method=None).iloc[1:]
        return moves.std(ddof=1)[moves.notna().all()].dropna() * math.sqrt(365)
    a, b = last - DAY * rules.lookback, last - DAY * rules.skip
    if a not in close.index:
        return pd.Series(dtype="float64")
    return (close.loc[b, coins] / close.loc[a, coins] - 1).dropna()


def target_weights(rules: RankingRules, score: pd.Series, close: pd.DataFrame, day: pd.Timestamp) -> pd.Series:
    """Share of capital per coin; negative is short. Empty when there are too few coins for both sides."""
    if len(score) < 2 * rules.picks:
        return pd.Series(dtype="float64")
    order = sorted(score.index, key=lambda s: (score[s] if rules.reverse else -score[s], s))
    out: dict[str, float] = {}
    sides = [(1, order[:rules.picks])] if rules.side != "short" else []
    if rules.side != "long":
        sides.append((-1, order[-rules.picks:]))
    share = 1 / len(sides)
    for sign, coins in sides:
        if rules.weighting == "inverse_vol":
            last = day - DAY
            vol = close.loc[last - DAY * VOL_DAYS:last, coins].pct_change(fill_method=None).std(ddof=1)
            inverse = 1 / vol.clip(lower=1e-4)
            part = inverse / inverse.sum()
        else:
            part = pd.Series(1 / len(coins), index=coins)
        for s in coins:
            out[s] = sign * share * float(part[s])
    return pd.Series(out)


@dataclass
class RankingResult:
    equity: pd.Series                # at each day's open, starting capital first
    parts: pd.DataFrame              # per day: long, short, funding, costs (dollars)
    trades: list[dict]               # one row per rebalancing
    by_coin: pd.Series               # dollars made per coin, after its own funding and costs
    market: pd.Series                # the coins to choose from held equally, per day (return), for comparison
    delisted: list[str]
    skipped: int


def run_ranking(rules: RankingRules, opens: pd.DataFrame, close: pd.DataFrame, dollars: pd.DataFrame,
                funding: dict[str, pd.Series], start: pd.Timestamp, end: pd.Timestamp, capital: float = 100_000.0,
                cost: float = 0.0007) -> RankingResult:
    """`opens`, `close`, `dollars`: one row per UTC day, one column per coin, NaN when the coin did not trade.
    `funding`: settlement time -> rate per coin. `end` is the last day whose candle is finished."""
    days = [d for d in pd.date_range(start, end, freq="D") if d in close.index]
    if len(days) < 2:
        raise ValueError("The window is too short: choose a longer history.")
    planned = set(rebalance_days(start, end, rules.hold))
    units: dict[str, float] = {}
    money, rows, log = capital, [], []
    coin_pnl: dict[str, float] = {}
    equity, market, delisted, skipped = {}, {}, set(), 0
    # Plain arrays for the daily loop: the same values as opens.at[day, s], much faster.
    row_of = {d: i for i, d in enumerate(close.index)}
    open_at = {s: opens[s].to_numpy() for s in opens.columns}
    last_at = {s: v.to_numpy() for s, v in close.ffill().items()}
    universe: list[str] = []
    # Funding per coin and day: a settlement at 00:00 belongs to whoever held the coin before the trade of that moment.
    paid = {s: f.groupby((f.index - pd.Timedelta(seconds=1)).floor("D")).sum() for s, f in funding.items() if len(f)}

    def charge(s: str, traded: float) -> float:
        fee = abs(traded) * cost
        coin_pnl[s] = coin_pnl.get(s, 0.0) - fee
        return fee

    for day in days:
        now, row = row_of[day], {"long": 0.0, "short": 0.0, "funding": 0.0, "costs": 0.0}
        if day in planned:
            universe = members(close, dollars, day, rules.universe)
            tradable = [s for s in universe if not math.isnan(open_at[s][now])]
            score = scores(rules, close, funding, tradable, day)
            w = target_weights(rules, score, close, day)
            if w.empty:
                skipped += 1        # earlier positions stay as they are
            else:
                new = {s: float(w[s]) * money / open_at[s][now] for s in w.index}
                traded = 0.0
                for s in sorted(set(new) | set(units)):
                    change = (new.get(s, 0.0) - units.get(s, 0.0)) * open_at[s][now]
                    row["costs"] -= charge(s, change)
                    traded += abs(change)
                log.append({"day": day, "long": [s for s in w.index if w[s] > 0], "short": [s for s in w.index if w[s] < 0],
                            "traded": traded / money, "coins": len(score)})
                units = new
        equity[day] = money
        after = day + DAY
        for s in list(units):
            a = open_at[s][now]
            b = open_at[s][row_of[after]] if after in row_of and day != days[-1] else math.nan
            gone = math.isnan(b)                        # its candles end here, or the test does
            if gone:
                b = last_at[s][now]
            move = units[s] * (b - a)
            fund = -units[s] * a * float(paid[s].get(day, 0.0)) if s in paid else 0.0
            row["long" if units[s] > 0 else "short"] += move
            row["funding"] += fund
            coin_pnl[s] = coin_pnl.get(s, 0.0) + move + fund
            if gone:
                row["costs"] -= charge(s, units[s] * b)
                if day != days[-1]:
                    delisted.add(s)
                del units[s]
        if universe and after in opens.index:
            ratio = [open_at[s][row_of[after]] / open_at[s][now] - 1 for s in universe]
            ratio = [x for x in ratio if not math.isnan(x)]
            market[day] = math.fsum(ratio) / len(ratio) if ratio else 0.0
        money += sum(row.values())
        rows.append(row)
        if money <= 0:
            raise ValueError(f"The capital was gone on {day.date()}: this rule lost more than everything.")
    equity[days[-1] + DAY] = money
    return RankingResult(pd.Series(equity), pd.DataFrame(rows, index=pd.DatetimeIndex(days)), log,
                         pd.Series(coin_pnl, dtype="float64").sort_values(kind="stable"), pd.Series(market, dtype="float64"), sorted(delisted), skipped)


def statistics(returns: pd.Series) -> dict:
    n, sd = len(returns), float(returns.std(ddof=1)) if len(returns) > 2 else 0.0
    if n < 20 or sd <= 0:
        return {"days": n, "sharpe": None, "t": None}
    return {"days": n, "sharpe": float(returns.mean()) / sd * math.sqrt(365), "t": float(returns.mean()) / sd * math.sqrt(n)}


def points(series: pd.Series) -> list[dict]:
    return [{"time": int(t.timestamp()), "value": float(v)} for t, v in series.items()]


def report(rules: RankingRules, r: RankingResult, capital: float, cost: float) -> dict:
    equity = r.equity
    returns = equity.pct_change().iloc[1:]
    returns.index = equity.index[:-1]                  # the day on which the return was made
    share = r.parts.div(equity.iloc[:-1].to_numpy(), axis=0)
    peak = equity.cummax()
    years = []
    for year, part in share.groupby(share.index.year):
        x = returns.loc[part.index]
        years.append({"year": int(year), "days": len(part), **{k: float(part[k].sum() * 100) for k in part.columns},
                      "net": float(((1 + x).prod() - 1) * 100), "sharpe": statistics(x)["sharpe"]})
    half = len(returns) // 2
    common = returns.index.intersection(r.market.index)
    market = r.market.loc[common]
    beta = float(np.cov(returns.loc[common], market)[0, 1] / market.var(ddof=1)) if len(common) > 20 and market.var(ddof=1) > 0 else None
    net = float(equity.iloc[-1] - capital)
    stats = statistics(returns)
    turnover = float(np.mean([t["traded"] for t in r.trades])) if r.trades else 0.0
    identity = {"rules": asdict(rules), "capital": capital, "cost": cost, "equity": [round(float(v), 6) for v in equity], "start": str(equity.index[0])}
    warnings = []
    if len(returns) < 365:
        warnings.append(f"Only {len(returns)} days: a ranking rule needs years to show anything.")
    if len(r.trades) < 30:
        warnings.append(f"Only {len(r.trades)} rebalancings: every statistic below is very uncertain.")
    if r.skipped:
        warnings.append(f"{r.skipped} rebalancings were skipped: too few coins had the data the score needs.")
    if rules.side != "long":
        warnings.append("Short positions in small coins can be squeezed or closed by the exchange. The test assumes they always stay open.")
    return {
        "fingerprint": hashlib.sha256(json.dumps(identity, sort_keys=True).encode()).hexdigest(),
        "rules": asdict(rules), "capital": capital, "cost": cost, "warnings": warnings,
        "window": {"start": equity.index[0].isoformat(), "end": equity.index[-1].isoformat()},
        "metrics": {"net_pnl": net, "return_pct": net / capital * 100, "max_drawdown_pct": float(-(equity / peak - 1).min() * 100),
                    "sharpe": stats["sharpe"], "t": stats["t"], "days": stats["days"], "rebalancings": len(r.trades),
                    "turnover_pct": turnover * 100, "beta": beta,
                    "market_return_pct": float(((1 + market).prod() - 1) * 100) if len(market) else None},
        "halves": [statistics(returns.iloc[:half])["sharpe"], statistics(returns.iloc[half:])["sharpe"]],
        "parts": {k: float(v) for k, v in r.parts.sum().items()}, "years": years,
        "best_coins": [{"coin": s, "pnl": float(v)} for s, v in r.by_coin.iloc[::-1][:5].items()],
        "worst_coins": [{"coin": s, "pnl": float(v)} for s, v in r.by_coin.iloc[:5].items()],
        "delisted": r.delisted,
        "rebalancings": [{**t, "day": t["day"].isoformat()} for t in r.trades[-200:]],
        "equity": points(equity), "drawdown": points(equity - peak),
        "market": points((1 + market).cumprod() * capital),
    }
