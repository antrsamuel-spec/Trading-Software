"""Compare our Black-Scholes gamma with Deribit's published gamma for a sample of live options.

Usage: python scripts/verify_gamma.py [BTC|ETH] [sample_size]
Deribit quotes gamma per 1 unit of the underlying's futures price; small gaps are
expected because Deribit prices each expiry off its own futures price.
"""
from __future__ import annotations

import sys
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parents[1] / "src"))

from tradinglab.options.deribit import DeribitOptions  # noqa: E402
from tradinglab.options.gamma import bs_gamma  # noqa: E402

ROUNDING = 1e-5


def main() -> int:
    currency = sys.argv[1] if len(sys.argv) > 1 else "BTC"
    size = int(sys.argv[2]) if len(sys.argv) > 2 else 12
    source = DeribitOptions()
    chain = source.snapshot(currency).chain
    chain = chain[(chain["open_interest"] > 0) & (chain["years"] > 2 / 365)]
    sample = chain.sort_values("open_interest", ascending=False).head(size)
    worst = 0.0
    for row in sample.itertuples():
        theirs, underlying = source.deribit_gamma(row.instrument_name)
        ours = float(bs_gamma(underlying, row.strike, row.iv, row.years))
        # Deribit publishes gamma rounded to 5 decimals (F-029): allow half a rounding step.
        gap = max(abs(ours - theirs) - ROUNDING / 2, 0.0) / max(abs(theirs), ROUNDING)
        worst = max(worst, gap)
        print(f"{row.instrument_name:24} ours {ours:.3e}  deribit {theirs:.3e}  gap beyond rounding {gap:6.2%}")
    ok = worst < 0.05
    print(f"worst gap beyond rounding {worst:.2%} -> {'PASS' if ok else 'FAIL'} (limit 5%)")
    return 0 if ok else 1


if __name__ == "__main__":
    raise SystemExit(main())
