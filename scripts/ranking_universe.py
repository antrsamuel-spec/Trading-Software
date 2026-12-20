"""Writes config/ranking_universe.json: which coins were among the largest in each month, also those delisted since (D-135).

    python scripts/ranking_universe.py <folder>    # the folder made by `scripts/edge_study.py fetch`

The ranking backtest needs this list because Binance's live market list no longer names delisted coins. The app works
out the exact ranking of each day itself; the list only says whose candles to load. Run it again from time to time:
for months after `as_of` the app adds today's largest coins, which cannot include a coin that came and went since.
"""
from __future__ import annotations

import json
import sys
from pathlib import Path

import pandas as pd

TOP, FROM = 60, "2020-12-27"


def main(folder: Path) -> None:
    close, volume = (pd.read_parquet(folder / f"{n}.parquet").iloc[:-1] for n in ("close", "vol"))  # the last day was unfinished
    month = volume.rolling(30, min_periods=30).sum().where(close.notna().cumsum() >= 90)
    top = month.rank(axis=1, ascending=False) <= TOP
    # The ranking used on the first day of a month is made from the last day of the month before.
    top = (top | top.shift(1, fill_value=False)).loc["2020-12-01":]
    months = {str(m): sorted(part.columns[part.any()]) for m, part in top.groupby(top.index.tz_localize(None).to_period("M"))}
    out = {"about": "Coins among the 60 largest Binance USDT perpetuals by 30-day dollar volume on any day of the month (scripts/ranking_universe.py)",
           "from": FROM, "as_of": str(close.index[-1].date()),
           "not_coins": ["BTCDOMUSDT", "DEFIUSDT", "USDCUSDT", "FOOTBALLUSDT", "BLUEBIRDUSDT", "ALLUSDT"], "months": months}
    path = Path(__file__).resolve().parents[1] / "config" / "ranking_universe.json"
    path.write_text(json.dumps(out, separators=(",", ":")) + "\n", encoding="utf-8", newline="\n")
    print(len(months), "months,", len(set().union(*months.values())), "coins,", path.stat().st_size, "bytes")


if __name__ == "__main__":
    main(Path(sys.argv[1]))
