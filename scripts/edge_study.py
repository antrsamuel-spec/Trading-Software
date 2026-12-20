"""Year-by-year check of three published edges (trend, momentum, carry) on Binance perpetuals, for the Academy (D-133).

    python scripts/edge_study.py fetch <folder>    # daily candles, also of delisted coins, and funding (about 30 minutes)
    python scripts/edge_study.py run <folder>      # prints the tables used in the lessons

Keep <folder> outside the vault (D-004). The rules below were fixed before the first run: RULES is hashed and
the hash is printed with the result, so a changed rule shows. Survivorship: delisted coins are included and the
list of coins is chosen each week from volume known at that time.
"""
from __future__ import annotations

import hashlib
import re
import sys
import time
from pathlib import Path

import numpy as np
import pandas as pd

RULES = """
common: rebalance weekly at the Sunday daily close (UTC), hold one week; coins need 90 days of history;
        coins chosen by dollar volume of the last 30 days; cost 0.05 % of everything traded; funding paid and received;
        a delisted coin is closed at its last price; years from 2021 (before that, fewer than 40 coins)
trend: the 20 largest coins; long if the last 28 days rose, short if they fell; weight min(1, 40 % / yearly volatility of 60 days) / 20
momentum: the 40 largest coins ranked by the return of the last 21 days; long the top 8, short the bottom 8; 50 % of capital on each side
carry: the 40 largest coins ranked by the funding of the last 7 days; long the 8 lowest, short the 8 highest; 50 % on each side
basis: long spot and short the perpetual of BTC and ETH, half each, sum of the funding, before costs
""".strip()
COST = 0.0005


def fetch(out: Path) -> None:
    import requests

    out.mkdir(parents=True, exist_ok=True)
    session = requests.Session()

    def get(url: str, **params):
        for _ in range(6):
            try:
                r = session.get(url, params=params, timeout=30)
            except requests.RequestException:
                time.sleep(3)
                continue
            if r.status_code in (418, 429):   # asked to slow down
                time.sleep(70)
                continue
            return r
        raise RuntimeError(f"no answer from {url}")

    names: set[str] = set()
    marker, root = "", "data/futures/um/monthly/klines/"
    while True:
        page = get("https://s3-ap-northeast-1.amazonaws.com/data.binance.vision", delimiter="/", prefix=root, marker=marker).text
        got = re.findall(rf"<CommonPrefixes><Prefix>{root}([^<]+)/</Prefix>", page)
        names |= set(got)
        if "<IsTruncated>true" not in page or not got:
            break
        marker = f"{root}{got[-1]}/"
    info = {s["symbol"]: s for s in get("https://fapi.binance.com/fapi/v1/exchangeInfo").json()["symbols"]}
    not_coins = {"BTCDOMUSDT", "DEFIUSDT", "USDCUSDT", "FOOTBALLUSDT", "BLUEBIRDUSDT", "ALLUSDT"}
    symbols = sorted(s for s in names | set(info) if re.fullmatch(r"[A-Z0-9]+USDT", s) and s not in not_coins
                     and info.get(s, {}).get("underlyingType", "COIN") == "COIN")
    print(len(symbols), "symbols", flush=True)
    first_day = int(pd.Timestamp("2019-09-01", tz="UTC").timestamp() * 1000)

    def pages(url: str, start: int, limit: int, key, pause: float, **params) -> list:
        rows: list = []
        while True:
            r = get(url, startTime=start, limit=limit, **params)
            time.sleep(pause)
            batch = r.json()
            if r.status_code != 200 or not batch:
                return rows
            rows += batch
            if len(batch) < limit:
                return rows
            start = key(batch[-1]) + 1

    close, volume = {}, {}
    for symbol in symbols:
        rows = pages("https://fapi.binance.com/fapi/v1/klines", first_day, 1500, lambda x: x[0], 0.6, symbol=symbol, interval="1d")
        if rows:
            d = pd.DataFrame(rows).iloc[:, [0, 4, 7]].astype(float).set_axis(["t", "close", "dollars"], axis=1).drop_duplicates("t")
            d.index = pd.to_datetime(d.t, unit="ms", utc=True)
            d = d[d.dollars > 0]
            close[symbol], volume[symbol] = d.close, d.dollars
    pd.DataFrame(close).sort_index().to_parquet(out / "close.parquet")
    vol = pd.DataFrame(volume).sort_index()
    vol.to_parquet(out / "vol.parquet")
    month, first = vol.rolling(30, min_periods=30).sum(), {}
    for day in pd.date_range(month.index[0], month.index[-1], freq="MS"):
        for s in month.loc[day].dropna().nlargest(50).index:
            first.setdefault(s, day)
    funding = {}
    for symbol, day in first.items():
        start = int((day - pd.Timedelta(days=40)).timestamp() * 1000)
        rows = pages("https://fapi.binance.com/fapi/v1/fundingRate", start, 1000, lambda x: x["fundingTime"], 0.9, symbol=symbol)
        if rows:
            f = pd.Series([float(x["fundingRate"]) for x in rows], index=pd.to_datetime([x["fundingTime"] for x in rows], unit="ms", utc=True))
            funding[symbol] = f.groupby(f.index.floor("D")).sum()
    pd.DataFrame(funding).sort_index().to_parquet(out / "funding.parquet")


def weekly(close: pd.DataFrame, volume: pd.DataFrame, funding: pd.DataFrame, weights) -> pd.DataFrame:
    """Net weekly returns, with their parts. `weights(day, coins)` sees only data up to that day's close."""
    filled = close.ffill()
    days = [d for d in close.index if d.day_of_week == 6 and d >= pd.Timestamp("2020-12-27", tz="UTC")]
    old, rows = pd.Series(dtype=float), []
    for a, b in zip(days[:-1], days[1:], strict=True):
        w = weights(a)
        move = (filled.loc[b, w.index] / filled.loc[a, w.index] - 1).fillna(0)
        paid = funding.reindex(columns=w.index).loc[a + pd.Timedelta(days=1):b].sum()
        traded = w.sub(old, fill_value=0).abs().sum()
        rows.append((b, (w * move).sum(), -(w * paid).sum(), -COST * traded, traded))
        old = w * (1 + move)
    out = pd.DataFrame(rows, columns=["week", "price", "funding", "cost", "traded"]).set_index("week")
    out["net"] = out.price + out.funding + out.cost
    return out


def table(name: str, r: pd.DataFrame) -> None:
    def line(label, x):
        sharpe = x.net.mean() / x.net.std() * np.sqrt(52)
        print(f"{label:>8} price {x.price.sum():+7.1%} funding {x.funding.sum():+7.1%} cost {x.cost.sum():+7.1%} net {x.net.sum():+7.1%}"
              f"  Sharpe {sharpe:+5.2f}  worst week {x.net.min():+6.1%}")
    print(f"\n== {name}: sum of weekly returns, per unit of capital")
    for year, x in r.groupby(r.index.year):
        line(str(year), x)
    n = len(r)
    t = r.net.mean() / r.net.std() * np.sqrt(n)
    wealth = (1 + r.net).cumprod()
    line("all", r)
    print(f"         {n} weeks, t = {t:.2f}, yearly mean {r.net.mean() * 52:+.1%}, deepest fall {(wealth / wealth.cummax() - 1).min():.1%}, "
          f"traded per week {r.traded.mean():.0%}")
    half = n // 2
    for label, x in (("half 1", r.iloc[:half]), ("half 2", r.iloc[half:])):
        print(f"         {label}: to {x.index[-1].date()}, Sharpe {x.net.mean() / x.net.std() * np.sqrt(52):+.2f}")


def run(folder: Path) -> None:
    print(RULES, "\nrules hash", hashlib.sha256(RULES.encode()).hexdigest()[:16])
    close, volume, funding = (pd.read_parquet(folder / f"{n}.parquet") for n in ("close", "vol", "funding"))
    today = close.index[-1]
    close, volume = close.loc[:today - pd.Timedelta(days=1)], volume.loc[:today - pd.Timedelta(days=1)]   # the last day is unfinished
    funding = funding.reindex(close.index)
    print("coins", close.shape[1], "| ended before", close.index[-1].date(), int(close.iloc[-1].isna().sum()))
    month = volume.rolling(30, min_periods=30).sum()
    old_enough = close.notna().cumsum() >= 90
    daily = close.pct_change(fill_method=None)
    vol60 = daily.rolling(60, min_periods=60).std() * np.sqrt(365)

    def largest(day, n):
        ok = old_enough.loc[day] & close.loc[day].notna()
        return month.loc[day][ok].dropna().nlargest(n).index

    def long_short(score, low_is_long=False):
        def weights(day):
            coins = largest(day, 40)
            s = score.loc[day].reindex(coins).dropna().sort_values(ascending=low_is_long)
            return pd.concat([pd.Series(0.5 / 8, s.index[:8]), pd.Series(-0.5 / 8, s.index[-8:])])
        return weights

    r28, r21 = close / close.shift(28) - 1, close / close.shift(21) - 1

    def trend(day):
        coins = largest(day, 20)
        return (np.sign(r28.loc[day, coins]) * np.minimum(1, 0.40 / vol60.loc[day, coins]) / 20).dropna()

    table("trend", weekly(close, volume, funding, trend))
    table("momentum", weekly(close, volume, funding, long_short(r21)))
    table("carry", weekly(close, volume, funding, long_short(funding.rolling(7, min_periods=7).sum(), low_is_long=True)))
    both = funding[["BTCUSDT", "ETHUSDT"]].dropna().mean(axis=1)
    print("\n== basis: yearly funding of BTC and ETH perpetuals (what the short receives)")
    for year, x in both.groupby(both.index.year):
        print(f"{year}  {x.mean() * 365:+6.1%} a year, days below zero {(x < 0).mean():.0%}")


if __name__ == "__main__":
    {"fetch": fetch, "run": run}[sys.argv[1]](Path(sys.argv[2]))
