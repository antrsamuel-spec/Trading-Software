"""Hedged backtest with two legs (D-136): buy the coin on the spot market, short the same amount of its perpetual.

The profit is meant to come from the funding the short receives, not from the price. What this simulates, hour by hour:

  * Decisions are made once a day at 00:00 UTC from funding paid BEFORE that moment, and traded at that hour's
    opening prices (no look-ahead). Each leg uses its own market's price, so a widening gap between the two costs money.
  * Capital is split so that both legs have the same number of coins: with leverage L, the spot leg takes L/(L+1) of
    the capital and the margin of the short 1/(L+1).
  * Funding goes to the margin account at every settlement: units x mark price x rate. A settlement belongs to whoever
    held the position before the trades of the same moment.
  * Liquidation (isolated margin): when the HIGH of the mark price within an hour reaches the liquidation price
        p* = (margin + units x entry) / (units x (1 + maintenance)),
    the short is gone and its whole margin is lost (the rest goes to the exchange). The spot leg is sold at the next
    hour's open. The next day's decision may start again.
  * Refill: when the margin ratio at an hour's close falls below `refill` x its starting value, both legs are brought
    back to the starting split at the next hour's open: coins are sold, and the same amount of the short is closed.
"""
from __future__ import annotations

import hashlib
import json
import math
from dataclasses import asdict, dataclass, field

import numpy as np
import pandas as pd

from .ranking import points, statistics

HOUR, DAY = pd.Timedelta(hours=1), pd.Timedelta(days=1)


@dataclass(frozen=True)
class TwoLegRules:
    mode: str = "always"          # "always": hold all the time; "signal": only while funding has been high enough
    lookback: int = 7             # days of funding averaged for the signal
    enter: float = 0.10           # yearly funding rate above which to open
    leave: float = 0.0            # yearly funding rate below which to close
    leverage: float = 2.0         # of the short leg
    refill: float = 0.5           # 0: never refill; otherwise share of the starting margin ratio
    maintenance: float = 0.01     # maintenance margin rate

    def __post_init__(self):
        if self.mode not in ("always", "signal"):
            raise ValueError("unknown mode")
        if not 1 <= self.lookback <= 90:
            raise ValueError("the funding average must cover 1 to 90 days")
        if self.mode == "signal" and self.leave > self.enter:
            raise ValueError("the rate for closing must not be above the rate for opening")
        if not 1 <= self.leverage <= 20:
            raise ValueError("the leverage must be 1 to 20")
        if not 0 <= self.refill <= 0.95:
            raise ValueError("the refill level must be 0 to 95 % of the starting margin")
        if not 0.001 <= self.maintenance <= 0.2:
            raise ValueError("the maintenance margin must be 0.1 to 20 %")
        if 1 / self.leverage <= self.maintenance:
            raise ValueError("with this leverage the position would be liquidated at once")


def liquidation_price(margin: float, units: float, entry: float, maintenance: float) -> float:
    return (margin + units * entry) / (units * (1 + maintenance))


@dataclass
class TwoLegResult:
    equity: pd.Series                       # at every hour's close, starting capital first
    parts: pd.DataFrame                     # per UTC day: price (both legs together), funding, costs, liquidation
    events: list[dict]
    hours_held: int
    hours: int
    nearest: float | None                   # smallest distance to the liquidation price seen, as a share of the price
    margin_low: pd.Series = field(default_factory=lambda: pd.Series(dtype="float64"))   # daily lowest margin ratio


def run_two_legs(rules: TwoLegRules, spot: pd.DataFrame, perp: pd.DataFrame, mark: pd.DataFrame, funding: pd.Series,
                 start: pd.Timestamp, end: pd.Timestamp, capital: float = 10_000.0, spot_cost: float = 0.0012,
                 perp_cost: float = 0.0007) -> TwoLegResult:
    """Hourly candles indexed by opening time. `spot` and `perp` need open and close, `mark` open, high and close.
    `funding`: settlement time -> rate. Hours from `start` up to, not including, `end`."""
    hours = pd.date_range(start, end - HOUR, freq="h")
    if len(hours) < 48:
        raise ValueError("The window is too short: choose a longer history.")
    s, p, m = (f.reindex(hours) for f in (spot, perp, mark))
    if s["close"].notna().sum() < 24 or p["close"].notna().sum() < 24:
        raise ValueError("There are not enough candles of both markets in this window.")
    s_open, p_open, m_high, m_open = s["open"].to_numpy(), p["open"].to_numpy(), m["high"].to_numpy(), m["open"].to_numpy()
    # For valuing only: in an hour without a candle the last known price stays.
    s_close, p_close, m_close = s["close"].ffill().to_numpy(), p["close"].ffill().to_numpy(), m["close"].ffill().to_numpy()
    rate_at = funding.groupby(funding.index.floor("h")).sum().reindex(hours).fillna(0.0).to_numpy()
    paid = funding.sort_index()
    times, rates = paid.index, paid.to_numpy()

    cash, units, coins = capital, 0.0, 0.0        # cash outside both legs; short units; spot coins
    margin, entry = 0.0, 0.0                      # isolated margin incl. realised profit and funding; average entry
    want, refill_now, spot_left = False, False, False
    start_ratio = 1 / rules.leverage
    nearest: float | None = None
    events: list[dict] = []
    held = 0
    equity = np.empty(len(hours))
    parts = {k: np.zeros(len(hours)) for k in ("price", "funding", "costs", "liquidation")}
    ratio_now = np.full(len(hours), np.nan)
    before = capital

    def log(i: int, what: str, **more) -> None:
        events.append({"time": hours[i].isoformat(), "what": what, **more})

    def yearly(day: pd.Timestamp) -> float | None:
        a, b = times.searchsorted(day - DAY * rules.lookback), times.searchsorted(day)     # strictly before the decision
        return float(rates[a:b].sum()) / rules.lookback * 365 if b > a else None

    for i, hour in enumerate(hours):
        cost = lost = got = 0.0
        if units and rate_at[i]:
            price = m_open[i] if not math.isnan(m_open[i]) else p_close[i - 1]
            got = units * price * rate_at[i]
            margin += got
        tradable = not (math.isnan(s_open[i]) or math.isnan(p_open[i]))
        if spot_left and not math.isnan(s_open[i]):          # the hedge is gone: sell the coins that are left
            value = coins * s_open[i]
            cost += value * spot_cost
            cash += value * (1 - spot_cost)
            coins, spot_left = 0.0, False
            log(i, "sold the coins", amount=value)
        if hour.hour == 0:
            rate = yearly(hour)
            if rules.mode == "always":
                want = True
            elif rate is not None:
                want = rate >= rules.enter if not units else rate >= rules.leave
        if tradable and not spot_left:
            so, po = s_open[i], p_open[i]
            if units and not want:                           # close both legs
                fee = coins * so * spot_cost + units * po * perp_cost
                cash += coins * so + margin - units * (po - entry) - fee
                cost += fee
                log(i, "closed", amount=units * po)
                units = coins = margin = entry = 0.0
            elif not units and want and hour.hour == 0 and cash > 0:
                # cash = spot + spot fee + margin + perp fee, with equal numbers of coins
                units = cash / (so * (1 + spot_cost) + po * (1 / rules.leverage + perp_cost))
                fee = units * so * spot_cost + units * po * perp_cost
                coins, entry, margin = units, po, units * po / rules.leverage
                cash -= units * so + margin + fee
                cost += fee
                log(i, "opened", amount=units * po)
            elif units and refill_now:                       # sell coins, close as much of the short, refill the margin
                worth = coins * so + margin - units * (po - entry) + cash
                new = worth / (so + po / rules.leverage)
                cut = units - new
                if cut > 0:
                    fee = cut * so * spot_cost + cut * po * perp_cost
                    margin_after = margin - units * (po - entry) - fee + cut * so + cash
                    cost += fee
                    units = coins = new
                    margin, entry, cash = margin_after, po, 0.0
                    log(i, "refilled the margin", amount=cut * po)
                refill_now = False
        if units:
            held += 1
            limit = liquidation_price(margin, units, entry, rules.maintenance)
            high = m_high[i]
            if not math.isnan(high):
                distance = limit / high - 1
                nearest = distance if nearest is None else min(nearest, distance)
                if high >= limit:
                    lost = margin - units * (limit - entry)  # what was left in the margin account goes to the exchange
                    log(i, "LIQUIDATED", amount=units * limit, price=limit)
                    units = margin = entry = 0.0
                    spot_left, refill_now = True, False
        if i == len(hours) - 1 and (units or coins):         # the end of the test: closing costs as well
            fee = coins * s_close[i] * spot_cost + units * p_close[i] * perp_cost
            cash -= fee
            cost += fee
        if units:
            worth_short = margin - units * (m_close[i] - entry)
            ratio_now[i] = worth_short / (units * m_close[i])
            refill_now = rules.refill > 0 and ratio_now[i] < rules.refill * start_ratio
        now = cash + coins * s_close[i] + (margin - units * (p_close[i] - entry) if units else 0.0)
        equity[i] = now
        parts["funding"][i], parts["costs"][i], parts["liquidation"][i] = got, -cost, -lost
        parts["price"][i] = now - before - got + cost + lost
        before = now
        if now <= 0:
            raise ValueError(f"The capital was gone on {hour:%Y-%m-%d}.")
    days = hours.floor("D")
    curve = pd.concat([pd.Series([capital], index=[start]), pd.Series(equity, index=hours + HOUR)])
    low = pd.Series(ratio_now, index=days).groupby(level=0).min().dropna()
    return TwoLegResult(curve, pd.DataFrame(parts, index=days).groupby(level=0).sum(), events, held, len(hours), nearest, low)


def report(rules: TwoLegRules, r: TwoLegResult, symbol: str, funding: pd.Series, capital: float, spot_cost: float, perp_cost: float) -> dict:
    daily = r.equity[r.equity.index.hour == 0]
    returns = daily.pct_change().iloc[1:]
    returns.index = daily.index[:-1]
    peak = r.equity.cummax()
    share = r.parts.div(daily.iloc[:-1].reindex(r.parts.index).to_numpy(), axis=0)
    years = []
    for year, part in share.groupby(share.index.year):
        x = returns.reindex(part.index).dropna()
        years.append({"year": int(year), "days": len(part), **{k: float(part[k].sum() * 100) for k in part.columns},
                      "net": float(((1 + x).prod() - 1) * 100)})
    liquidations = sum(e["what"] == "LIQUIDATED" for e in r.events)
    net, stats = float(r.equity.iloc[-1] - capital), statistics(returns)
    inside = funding[(funding.index >= r.equity.index[0]) & (funding.index < r.equity.index[-1])]
    span = (r.equity.index[-1] - r.equity.index[0]) / DAY
    identity = {"rules": asdict(rules), "symbol": symbol, "capital": capital, "costs": [spot_cost, perp_cost],
                "equity": [round(float(v), 6) for v in daily], "start": str(daily.index[0])}
    warnings = []
    if liquidations:
        warnings.append(f"The short was liquidated {liquidations} time{'s' if liquidations > 1 else ''}. The test takes the whole margin as lost.")
    if len(returns) < 365:
        warnings.append(f"Only {len(returns)} days: funding changes from year to year.")
    warnings.append("A smooth curve hides rare losses: an exchange failure, a blocked withdrawal, or the exchange closing a winning short to cover others' losses are not in this test.")
    drawdown = (r.equity - peak).groupby((r.equity.index - pd.Timedelta(seconds=1)).floor("D")).min()
    return {
        "fingerprint": hashlib.sha256(json.dumps(identity, sort_keys=True).encode()).hexdigest(), "symbol": symbol,
        "rules": asdict(rules), "capital": capital, "warnings": warnings,
        "window": {"start": r.equity.index[0].isoformat(), "end": r.equity.index[-1].isoformat()},
        "metrics": {"net_pnl": net, "return_pct": net / capital * 100, "yearly_pct": float((r.equity.iloc[-1] / capital) ** (365 / span) - 1) * 100,
                    "max_drawdown_pct": float(-(r.equity / peak - 1).min() * 100), "sharpe": stats["sharpe"], "t": stats["t"], "days": stats["days"],
                    "held_pct": r.hours_held / r.hours * 100, "liquidations": liquidations,
                    "openings": sum(e["what"] == "opened" for e in r.events), "refills": sum(e["what"].startswith("refilled") for e in r.events),
                    "nearest_liquidation_pct": None if r.nearest is None else r.nearest * 100,
                    "funding_yearly_pct": float(inside.sum()) / span * 365 * 100},
        "parts": {k: float(v) for k, v in r.parts.sum().items()}, "years": years, "events": r.events[-300:],
        "equity": points(daily), "drawdown": points(drawdown), "margin": points(r.margin_low * 100),
    }
