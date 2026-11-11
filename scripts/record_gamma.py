"""Record one Deribit options snapshot per currency for the current UTC hour (D-061).

The app records hourly by itself while it runs. Use this script from Windows
Task Scheduler (hourly) to keep recording while the app is closed:
    <venv>\\Scripts\\python.exe scripts\\record_gamma.py
Hours that already have a file are skipped, so running it too often is harmless.
"""
from __future__ import annotations

import sys
from datetime import datetime, timezone
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parents[1] / "src"))

from tradinglab.options.deribit import DeribitOptions  # noqa: E402
from tradinglab.options.recorder import CURRENCIES, record_once, summary  # noqa: E402
from tradinglab.settings import cache_root  # noqa: E402


def main() -> int:
    root = cache_root() / "gamma_snapshots"
    written = record_once(DeribitOptions(), root, datetime.now(timezone.utc))
    for path in written:
        print(f"saved {path}")
    if not written:
        print("this hour is already recorded")
    for currency in CURRENCIES:
        s = summary(root, currency)
        print(f"{currency}: {s.snapshots} snapshot(s), {s.first} to {s.last}")
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
