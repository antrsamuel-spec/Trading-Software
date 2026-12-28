"""What the measures from outside the market's own candles showed: the numbers that the lessons of phase 61 quote (D-150 to D-152).

    python scripts/outside_study.py fetch <folder>     # two years of hours of twelve coins with their spot candles, about ten minutes
    python scripts/outside_study.py report <folder>    # under a minute

The questions below were written down on 27 December 2026 before any of this data was loaded. No setting was changed afterwards.

positions   daily, three years, each coin with its own CFTC report, held 5 days: funds unusually long (more than 1.5
            deviations), unusually short, adding more than 5 points in a report, taking off more than 5
spot        hourly, two years, twelve coins together, held 12 hours: contract unusually dear against spot (2 deviations),
            unusually cheap, spot buyers above 52 % of a day, below 48 %
bitcoin     hourly, two years, eleven coins together: Bitcoin up or down more than 1 % in an hour (held 1 and 12 hours),
            Bitcoin above or below its 200-hour average (held 24 hours)
"""
from __future__ import annotations

import pickle
import sys
import time
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
sys.path.insert(0, str(ROOT / "src"))

from tradinglab.research.events import Loaded, study  # noqa: E402
from tradinglab.research.ideas import ind, rule  # noqa: E402

START, END = "2024-12-25", "2026-12-25"
DAILY_START = "2023-12-25"
COINS = "BTC ETH SOL XRP BNB DOGE ADA LINK AVAX LTC BCH SUI".split()
REPORTED = "BTC ETH SOL XRP".split()
PAUSE = 12.0


def fetch(folder: Path) -> None:
    from tradinglab.api.backtest_routes import BacktestRequest, _config, _load, with_cot, with_markets, with_payments, with_spot
    from tradinglab.browser import connect_markets, create_browser_app
    app = create_browser_app()
    connect_markets(app)
    state = app.state
    folder.mkdir(parents=True, exist_ok=True)
    for name, interval, start in [*((c, "1h", START) for c in COINS), *((c, "1d", DAILY_START) for c in REPORTED)]:
        to = folder / f"{name}-{interval}.pkl"
        if to.exists():
            continue
        began = time.time()
        body = BacktestRequest(symbol=name, interval=interval, source="binance", start=f"{start}T00:00:00Z", end=f"{END}T00:00:00Z")
        spec, data, bars = _load(state.service, body, 365)
        if interval == "1h":
            data, bars = with_markets(state, data, bars, body, {"BTC"}, {"1h": 365})
            data, bars = with_spot(state, spec, data, bars, interval, "binance")
        else:
            data, bars = with_cot(state, data, bars, interval, {name})
        data, bars = with_payments(state, spec, data, bars, interval, "binance")
        to.write_bytes(pickle.dumps((name, bars, spec, _config(state.execution_config, body))))
        print(name, interval, len(bars), "candles from", bars.index[0].date(), "|", "; ".join(data.warnings)[:200], flush=True)
        time.sleep(max(0.0, PAUSE - (time.time() - began)))


def shelf(folder: Path, names, interval: str) -> list[Loaded]:
    return [Loaded(*pickle.loads((folder / f"{n}-{interval}.pkl").read_bytes())) for n in names]


def say(name: str, loaded: list[Loaded], section: dict, hold: int) -> None:
    out = study(loaded, section, hold)
    a, unseen = out["main"]["all"], out["main"]["out_of_sample"]
    pct = lambda v: "none" if v is None else f"{v / 100:+.3f} %"
    share = lambda v: "none" if v is None else f"{v:.1%}"
    chance = "none" if a["p"] is None else f"{a['p']:.3f}"
    print(f"{name:46s} {a['count']:6d} cases, difference {pct(a['diff_bps'])}, chance {chance}, higher {share(a['up_share'])} against "
          f"{share(a['any_up_share'])}, unseen {unseen['count']} cases, difference {pct(unseen['diff_bps'])} after costs {pct(unseen['net_bps'])} | {out['verdict']['level']}")


def one(measure: str, op: str, value: float, **params) -> dict:
    return {"mode": "all", "rules": [rule(ind(measure, **params), op, value)]}


def report(folder: Path) -> None:
    print("== positions")
    for coin in REPORTED:
        days = shelf(folder, [coin], "1d")
        for name, section in (("unusually long", one("cot_spec_z", "gt", 1.5, market=coin)), ("unusually short", one("cot_spec_z", "lt", -1.5, market=coin)),
                              ("adding", one("cot_spec_change", "gt", 5, market=coin)), ("taking off", one("cot_spec_change", "lt", -5, market=coin))):
            try:
                say(f"{coin}: funds {name}", days, section, 5)
            except ValueError as exc:
                print(f"{coin}: funds {name}: {exc}")
    print("== spot")
    hours = shelf(folder, COINS, "1h")
    say("contract unusually dear", hours, one("spot_premium_z", "gt", 2, period=168), 12)
    say("contract unusually cheap", hours, one("spot_premium_z", "lt", -2, period=168), 12)
    say("spot buyers above 52 % of a day", hours, one("spot_buy_share", "gt", 52, period=24), 12)
    say("spot buyers below 48 % of a day", hours, one("spot_buy_share", "lt", 48, period=24), 12)
    print("== bitcoin")
    alts = shelf(folder, COINS[1:], "1h")
    for name, section, hold in (("Bitcoin up 1 % in an hour, next hour", one("other_change", "gt", 1, market="BTC", period=1), 1),
                                ("Bitcoin up 1 % in an hour, 12 hours", one("other_change", "gt", 1, market="BTC", period=1), 12),
                                ("Bitcoin down 1 % in an hour, next hour", one("other_change", "lt", -1, market="BTC", period=1), 1),
                                ("Bitcoin down 1 % in an hour, 12 hours", one("other_change", "lt", -1, market="BTC", period=1), 12),
                                ("Bitcoin above its 200-hour average, a day", one("other_above", "gt", 0, market="BTC", period=200), 24),
                                ("Bitcoin below its 200-hour average, a day", one("other_above", "lt", 0, market="BTC", period=200), 24)):
        say(name, alts, section, hold)


if __name__ == "__main__":
    what, folder = sys.argv[1], Path(sys.argv[2])
    fetch(folder) if what == "fetch" else report(folder)
