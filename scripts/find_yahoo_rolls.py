#!/usr/bin/env python3
"""Find where Yahoo's continuous series (ES=F etc.) switched to each live contract.

Yahoo publishes no roll dates. This compares the continuous series with each
contract Yahoo still lists, hour by hour. The first bar of the final run where
the two closes are identical is where Yahoo started using that contract. The
result is printed as TOML rows for config/observed_rolls.toml, to paste after
checking them.

Limit: Yahoo deletes expired contracts, so only rolls INTO a contract that is
still listed can be found, and the gap is measured against the continuous
series' own last bar before the switch.

Usage: python scripts/find_yahoo_rolls.py [ES NQ ...]
"""
from __future__ import annotations

import sys
from datetime import datetime, timedelta, timezone
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parent.parent / "src"))

import yfinance as yf  # noqa: E402

from tradinglab.contracts import load_contracts  # noqa: E402
from tradinglab.data.rolls import contracts_between  # noqa: E402


def hourly(ticker: str, start: datetime, end: datetime):
    frame = yf.download(ticker, interval="1h", start=start, end=end, auto_adjust=False,
                        progress=False, threads=False, multi_level_index=False)
    if not frame.empty:
        frame.index = frame.index.tz_convert("UTC")
    return frame


def main() -> int:
    contracts = load_contracts()
    roots = sys.argv[1:] or [s for s, spec in contracts.items() if spec.yfinance_symbol and spec.roll]
    now = datetime.now(timezone.utc)
    start = now - timedelta(days=729)
    for root in roots:
        spec = contracts[root]
        continuous = hourly(spec.yfinance_symbol, start, now)
        if continuous.empty:
            print(f"# {root}: no data for {spec.yfinance_symbol}")
            continue
        for contract in contracts_between(spec, now.year - 1, now.year + 1):
            ticker = contract.code + spec.yahoo_contract_suffix
            single = hourly(ticker, start, now)
            if single.empty:
                continue
            joined = continuous[["Close"]].join(single[["Close"]].rename(columns={"Close": "Single"}), how="inner")
            # Newest bars are still moving and were fetched at different moments.
            joined = joined[joined.index < now - timedelta(hours=2)]
            same = (joined["Close"] - joined["Single"]).abs() < 1e-9
            if not same.any():
                print(f"# {ticker}: listed, but never identical to {spec.yfinance_symbol}")
                continue
            if same.all():
                print(f"# {ticker}: identical for the whole overlap; switch is before {joined.index[0]}")
                continue
            last_different = joined.index[~same][-1]
            later = joined[joined.index > last_different]
            if later.empty:
                print(f"# {ticker}: was identical earlier but not on the newest settled bar; no switch found")
                continue
            switch = later.index[0]
            before = continuous[continuous.index < switch]["Close"].iloc[-1]
            gap = float(joined.at[last_different, "Single"] - before)
            print("[[roll]]")
            print(f'provider_symbol = "{spec.yfinance_symbol}"')
            print(f'first_bar_utc = "{switch.strftime("%Y-%m-%dT%H:%M:%SZ")}"')
            print('from_contract = "?"  # the expired contract; Yahoo no longer lists it')
            print(f'to_contract = "{contract.code}"')
            print(f"approx_gap_points = {gap:.2f}")
            print(f'evidence = "{spec.yfinance_symbol} closes equal {ticker} from this bar on; '
                  f'on the bar before, {ticker} was {gap:+.2f} vs the series. Found {now.date()}."\n')
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
