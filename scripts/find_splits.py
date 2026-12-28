"""Looks for stock splits in Binance's candles: python scripts/find_splits.py [first day, e.g. 2026-12-25] (D-146)

Prints every split that config/splits.toml does not have yet: what the price was, what it became, how long trading was
paused. Look up the company's or the fund's announcement, add the line with that source, and set `checked_until` to
today. The app recognises such a split by itself too; the table makes it certain and names where it comes from.

One light request for each of about 270 contracts, then one-minute candles only around days with a very wide range.
"""
from __future__ import annotations

import sys
from concurrent.futures import ThreadPoolExecutor
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parents[1] / "src"))

import pandas as pd  # noqa: E402

from tradinglab.data.binance_http import FUTURES_API, get_json  # noqa: E402
from tradinglab.splits import SMALLEST_GAP, find_split, load_splits  # noqa: E402

DAY = pd.Timedelta(days=1)


def candles(symbol: str, interval: str, start: pd.Timestamp, limit: int) -> pd.DataFrame:
    rows, _ = get_json(f"{FUTURES_API}/fapi/v1/klines", {"symbol": symbol, "interval": interval, "startTime": int(start.timestamp() * 1000), "limit": limit})
    index = pd.to_datetime([r[0] for r in rows], unit="ms", utc=True).as_unit("ns")
    return pd.DataFrame({k: [float(r[i]) for r in rows] for i, k in enumerate(("open", "high", "low", "close", "volume"), start=1)}, index=index)


def main() -> None:
    known, checked = load_splits()
    since = pd.Timestamp(sys.argv[1], tz="UTC") if len(sys.argv) > 1 else checked - DAY
    info, _ = get_json(f"{FUTURES_API}/fapi/v1/exchangeInfo", {})
    symbols = [s["symbol"] for s in info["symbols"] if s["contractType"] == "TRADIFI_PERPETUAL" and s["status"] == "TRADING"]
    limit = min(499, int((pd.Timestamp.now(tz="UTC") - since) / DAY) + 2)
    with ThreadPoolExecutor(6) as pool:
        daily = dict(zip(symbols, pool.map(lambda s: candles(s, "1d", since - DAY, limit), symbols)))
    wide = [(s, day) for s, f in daily.items() for day in f.index[(f["high"] / f["low"]) >= SMALLEST_GAP]]
    print(f"{len(symbols)} contracts since {since:%d %b %Y}, {len(wide)} days with a range of more than {SMALLEST_GAP - 1:.0%}")
    with ThreadPoolExecutor(6) as pool:
        near = list(pool.map(lambda w: find_split(w[0], candles(w[0], "5m", w[1] - pd.Timedelta(hours=1), 320)), wide))
    new = 0
    for (symbol, _), found in zip(wide, near):
        if found is None or any(abs(s.at - found.at) < DAY for s in known.get(symbol, ())):
            continue
        minutes = candles(symbol, "1m", found.at - pd.Timedelta(minutes=1490), 1499)
        traded = minutes[minutes["volume"] > 0]
        before, after = traded[traded.index < found.at - pd.Timedelta(minutes=5)], traded[traded.index >= found.at - pd.Timedelta(minutes=5)]
        if before.empty or after.empty:
            continue
        new += 1
        print(f"\n[[split]]\nsymbol = \"{symbol}\"\nat = {after.index[0]:%Y-%m-%dT%H:%M:%SZ}\nnew = {found.new:g}\nold = {found.old:g}\nsource = \"\"   "
              f"# {before['close'].iloc[-1]:g} became {after['open'].iloc[0]:g} (factor {after['open'].iloc[0] / before['close'].iloc[-1]:.4g}) after {(after.index[0] - before.index[-1]) / pd.Timedelta(minutes=1) - 1:.0f} minutes")
    print(f"\n{new} new" if new else "Nothing that the table does not have.")


if __name__ == "__main__":
    main()
