"""What the best ideas of one year did in the next: the numbers that the lesson on locked tests quotes (D-156).

    python scripts/forward_study.py fetch <folder>     # candles of ten coins from 2022, about a minute
    python scripts/forward_study.py report <folder>

Written down on 28 December 2026 before any result was looked at, and not changed afterwards:
ten coins together. All chart ideas of the scan on the candles from 1 January 2022 to 31 December 2025, the way the app
judges them (first 70 % judged, the rest unseen). The ten ideas with the largest |z| are locked, each in the direction
found, and then measured on the candles of 2026 only, to 25 December. Twice: daily candles held 5 days, and 4-hour
candles held 1 day.
"""
from __future__ import annotations

import pickle
import sys
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
sys.path.insert(0, str(ROOT / "src"))

import pandas as pd  # noqa: E402

from tradinglab.research.events import Loaded, study  # noqa: E402
from tradinglab.research.scan import scan  # noqa: E402

START, LOCK, END = "2022-01-01", "2025-12-31T00:00:00Z", "2026-12-25"
COINS = "BTC ETH SOL XRP DOGE ADA AVAX LINK LTC BCH".split()
RUNS = (("1d", 5, 1440), ("4h", 6, 240))
BEST = 10


def fetch(folder: Path) -> None:
    from tradinglab.api.backtest_routes import BacktestRequest, _config, _load, with_payments
    from tradinglab.browser import connect_markets, create_browser_app
    app = create_browser_app()
    connect_markets(app)
    state = app.state
    folder.mkdir(parents=True, exist_ok=True)
    for interval, _, _ in RUNS:
        for name in COINS:
            to = folder / f"{name}-{interval}.pkl"
            if to.exists():
                continue
            body = BacktestRequest(symbol=name, interval=interval, source="binance", start=f"{START}T00:00:00Z", end=f"{END}T00:00:00Z")
            spec, data, bars = _load(state.service, body, 365)
            data, bars = with_payments(state, spec, data, bars, interval, "binance")
            to.write_bytes(pickle.dumps((name, bars, spec, _config(state.execution_config, body))))
            print(name, interval, len(bars), "candles from", bars.index[0].date(), flush=True)


def report(folder: Path) -> None:
    for interval, hold, minutes in RUNS:
        all_ = [Loaded(*pickle.loads((folder / f"{n}-{interval}.pkl").read_bytes())) for n in COINS]
        lock = pd.Timestamp(LOCK)
        if interval == "4h":
            lock = lock + pd.Timedelta(hours=20)          # the last candle of 2025
        before = [Loaded(m.symbol, m.bars[m.bars.index <= lock], m.spec, m.config) for m in all_]
        out = scan(before, [hold], minutes=minutes)
        rows = sorted(out["rows"], key=lambda r: -abs(r["z"]))
        print(f"== {interval} candles, held {hold}: {len(rows)} ideas judged up to 2025, {out['found']['passed']} beat chance alone")
        print("idea | then: cases, difference | 2026: cases, difference, after costs")
        kept, earned, then, later = 0, 0, [], []
        for r in rows[:BEST]:
            way = 1 if r["diff_bps"] >= 0 else -1
            got = study(all_, r["section"], hold, direction="up" if way > 0 else "down", since=lock.isoformat())["forward"]
            same = got["diff_bps"] is not None and way * got["diff_bps"] > 0
            kept += same
            earned += got["net_bps"] is not None and got["net_bps"] > 0
            then.append(way * r["diff_bps"])
            later.append(way * got["diff_bps"] if got["diff_bps"] is not None else 0.0)
            print(f"{r['name']} ({'buy' if way > 0 else 'sell short'}) | {r['count']}, {r['diff_bps'] / 100:+.3f} % (z {r['z']:.2f}) | "
                  f"{got['count']}, {'-' if got['diff_bps'] is None else format(got['diff_bps'] / 100, '+.3f')} %, "
                  f"{'-' if got['net_bps'] is None else format(got['net_bps'] / 100, '+.3f')} %")
        print(f"kept their direction: {kept} of {BEST}; earned their costs: {earned} of {BEST}; "
              f"average advantage then {sum(then) / BEST / 100:+.3f} %, in 2026 {sum(later) / BEST / 100:+.3f} %")


if __name__ == "__main__":
    what, folder = sys.argv[1], Path(sys.argv[2])
    fetch(folder) if what == "fetch" else report(folder)
