"""Checks and renews the opening hours in config/home_hours.toml (D-145).

    python scripts/home_hours.py --check        # minute by minute against Binance's own schedule of the coming days
    python scripts/home_hours.py --write 2028   # prints a year's holidays and early closes, to be pasted into the file
    python scripts/home_hours.py --test-data    # writes the same hours for the tests of the interface

`--write` needs the open-source package exchange_calendars, which the app itself does not use (Apache licence 2.0):
install it in an environment of its own. Compare what it prints with the exchanges' own pages before using it.
"""
from __future__ import annotations

import json
import sys
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
sys.path.insert(0, str(ROOT / "src"))

import numpy as np  # noqa: E402
import pandas as pd  # noqa: E402

from tradinglab.data.binance_http import FUTURES_API, get_json  # noqa: E402
from tradinglab.home_hours import STATES, home_markets, home_times  # noqa: E402

MARKETS = {"EQUITY": "us_stocks", "HK_EQUITY": "hk_stocks", "KR_EQUITY": "kr_stocks", "TW_EQUITY": "tw_stocks", "CN_EQUITY": "cn_stocks",
           "COMMODITY": "metals_energy", "FX": "currencies"}
KINDS = {"REGULAR": "open", "PRE_MARKET": "pre", "AFTER_MARKET": "after", "OVERNIGHT": "night", "NO_TRADING": "closed"}
CALENDARS = {"us_stocks": "XNYS", "hk_stocks": "XHKG", "kr_stocks": "XKRX", "tw_stocks": "XTAI", "cn_stocks": "XSHG"}
FIXTURE = ROOT / "frontend" / "src" / "everyMarket.data.json"


def check() -> int:
    """Every minute of Binance's schedule. The daily pause of the futures (17:00 to 18:00 New York) is a known difference."""
    schedules, _ = get_json(f"{FUTURES_API}/fapi/v1/tradingSchedule", {})
    markets, wrong = home_markets(), 0
    for kind, value in schedules["marketSchedules"].items():
        name, sessions = MARKETS.get(kind), value["sessions"]
        if name is None:
            print(f"{kind}: a market that the app does not know yet")
            wrong += 1
            continue
        at = lambda ms: pd.Timestamp(ms, unit="ms", tz="UTC")  # noqa: E731
        index = pd.date_range(at(sessions[0]["startTime"]), at(sessions[-1]["endTime"]), freq="1min", inclusive="left")
        mine = np.array(STATES)[home_times(index, markets[name]).state]
        mine = np.where(mine == "break", "open" if name == "metals_energy" else "closed", mine)
        theirs = np.empty(len(index), dtype=object)
        for s in sessions:
            theirs[(index >= at(s["startTime"])) & (index < at(s["endTime"]))] = KINDS[s["type"]]
        bad = mine != theirs
        print(f"{name}: {index[0]:%d %b} to {index[-1]:%d %b %Y}, {bad.sum()} of {len(index)} minutes differ")
        if bad.any():
            rows = pd.DataFrame({"t": index[bad], "mine": mine[bad], "theirs": theirs[bad]})
            for _, part in rows.groupby((rows.t.diff() != pd.Timedelta("1min")).cumsum()):
                print(f"   {part.t.iloc[0]:%a %d %b %H:%M} to {part.t.iloc[-1]:%d %b %H:%M} UTC: here {'/'.join(sorted(set(part.mine)))}, Binance {'/'.join(sorted(set(part.theirs)))}")
            wrong += 1
    for m in markets.values():
        left = (pd.Timestamp(m.covers_to) - pd.Timestamp.now()).days if m.covers_to else 9999
        if left < 120:
            print(f"{m.id}: the list ends on {m.covers_to}, in {left} days. Renew it with --write.")
    return wrong


def write(year: int) -> None:
    import exchange_calendars as xc
    print(f"# exchange_calendars {xc.__version__}, {year}")
    for name, code in CALENDARS.items():
        c = xc.get_calendar(code, start=f"{year - 1}-12-01")
        last = min(c.last_session, pd.Timestamp(f"{year}-12-31"))
        days = pd.date_range(f"{year}-01-01", last, freq="B")
        close = c.schedule["close"].dt.tz_convert(c.tz).dt.strftime("%H:%M")
        usual = close.mode()[0]
        closed = [str(d.date()) for d in days if d not in set(c.sessions)]
        early = {str(d.date()): t for d, t in close.items() if t != usual and d.year == year}
        print(f"\n[market.{name}]   # until {last.date()}\nclosed: {', '.join(json.dumps(d) for d in closed)}\nearly: {', '.join(f'{json.dumps(d)} = {json.dumps(t)}' for d, t in early.items()) or 'none'}")


def test_data() -> dict:
    """What the engine sends to the interface, and the schedule that both are compared with."""
    saved = json.loads((ROOT / "tests" / "data" / "binance_schedule.json").read_text(encoding="utf-8"))
    return {"homes": {name: m.to_dict() for name, m in home_markets().items()}, "schedule": saved["markets"]}


if __name__ == "__main__":
    args = sys.argv[1:]
    if args[:1] == ["--check"]:
        sys.exit(1 if check() else 0)
    elif args[:1] == ["--write"] and len(args) == 2:
        write(int(args[1]))
    elif args[:1] == ["--test-data"]:
        FIXTURE.write_text(json.dumps(test_data(), separators=(",", ":")) + "\n", encoding="utf-8", newline="\n")
        print(FIXTURE.relative_to(ROOT), FIXTURE.stat().st_size, "bytes")
    else:
        sys.exit(__doc__)
