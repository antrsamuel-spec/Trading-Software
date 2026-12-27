"""The user's own long history of open interest and funding (D-137)."""
import asyncio
from datetime import datetime, timezone

import numpy as np
import pandas as pd
import pytest
from fastapi.testclient import TestClient

from tradinglab.altdata.archive import FUNDING, OI, LocalHistory, hourly
from tradinglab.altdata.service import AltDataService, attach
from tradinglab.altdata.sources import BinancePositioning, METRIC_COLUMNS
from tradinglab.api.app import create_app
from tradinglab.contracts import load_contracts
from tradinglab.data import binance_http
from tradinglab.data.errors import DataLimitExceeded
from tradinglab.data.history import HistoryStore, utc

DAY, HOUR = pd.Timedelta(days=1), pd.Timedelta(hours=1)
LISTED = pd.Timestamp("2026-01-10", tz="UTC")


def value(index) -> np.ndarray:
    """Open interest as a function of time, so that every copy of it must agree."""
    return 1000.0 + (index - LISTED) / pd.Timedelta(minutes=5)


class Positioning:
    """Daily files (a row each 5 minutes, known 5 minutes after its stamp) and the live endpoint, which agree."""
    def __init__(self, missing=(), changed=None):
        self.missing, self.files, self.live, self.changed = set(missing), [], 0, changed

    metrics_url = staticmethod(BinancePositioning.metrics_url)

    def _frame(self, index):
        out = pd.DataFrame({c: value(index) for c in METRIC_COLUMNS.values()}, index=index).rename_axis("known_at")
        if self.changed:
            out.loc[out.index >= self.changed, "alt_oi"] *= 2
        return out

    def metrics_day(self, symbol, day):
        first = pd.Timestamp(day, tz="UTC")
        self.files.append(first)
        if first < LISTED or str(day) in self.missing:
            return None
        return self._frame(pd.date_range(first + pd.Timedelta(minutes=5), periods=288, freq="5min"))

    def metrics_live(self, symbol, start, end, only_open_interest=False):
        self.live += 1
        return self._frame(pd.date_range(max(pd.Timestamp(start), LISTED).ceil("5min"), end, freq="5min", inclusive="left"))


def make(tmp_path, positioning, now="2026-03-20 12:30"):
    store, clock = HistoryStore(tmp_path / "history"), {"now": utc(now).to_pydatetime()}

    def pay(symbol, a, b):
        index = pd.date_range(max(a, LISTED).ceil("8h"), b, freq="8h", inclusive="left")
        store.add(FUNDING, symbol, pd.DataFrame({"rate": 0.0001}, index=index), (a, b))
    return LocalHistory(store, positioning, pay, lambda: 0.0, lambda: clock["now"]), clock


def finish(own, limit=300):
    for n in range(limit):
        status = own.step()
        if status != "ok":
            return status
    raise AssertionError("never finished")


@pytest.fixture(autouse=True)
def no_network(monkeypatch):
    async def nothing(urls):
        pass
    monkeypatch.setattr(binance_http, "_paused_until", 0.0)
    monkeypatch.setattr(binance_http, "_refused_until", 0.0)
    monkeypatch.setattr(binance_http, "prefetch", nothing)


def test_loads_the_newest_first_then_back_to_the_listing(tmp_path):
    p = Positioning()
    own, _ = make(tmp_path, p)
    assert own.step() == "idle"                                     # nobody is followed
    own.follow("XUSDT")
    assert own.next_piece("XUSDT")[0] == "live"                     # only these values can be lost
    assert finish(own) == "idle"
    f = own.store.read(OI, "XUSDT").frame
    assert f.index[0] == LISTED + pd.Timedelta(minutes=55) and f.index[-1] == utc("2026-03-20 11:55")
    assert (f.index.minute == 55).all() and len(f) == 69 * 24 + 12
    np.testing.assert_allclose(f["alt_oi"], value(f.index))
    # Before the first funding payment there is nothing to ask for: the years before the listing cost one question.
    assert min(p.files) == LISTED - DAY and p.files == sorted(p.files, reverse=True)
    s = own.state("XUSDT")
    assert s["complete"] and s["oi"]["gaps"] == 0 and s["funding"]["values"] == 69 * 3 + 2


def test_files_are_fetched_together_before_the_step_that_needs_them(tmp_path, monkeypatch):
    own, _ = make(tmp_path, Positioning())
    asked = []

    async def prefetch(urls):
        asked.append(urls)
    monkeypatch.setattr(binance_http, "prefetch", prefetch)
    asyncio.run(own.prefetch())                                     # nobody is followed
    own.follow("XUSDT")
    asyncio.run(own.prefetch())                                     # the live values come first, they are no files
    assert asked == []
    while own.next_piece("XUSDT")[0] != "archive":
        own.step()
    files = len(own.positioning.files)
    asyncio.run(own.prefetch())
    assert len(asked[0]) == 24 and asked[0][1] == asked[0][0] + ".CHECKSUM" and "XUSDT-metrics-2026-02-" in asked[0][0]
    own.step()
    assert len(own.positioning.files) - files == 12                 # exactly the days that were fetched


def test_a_prefetched_file_is_used_once(monkeypatch):
    calls = []
    monkeypatch.setattr(binance_http, "_ready", {"https://x/u": b"1", "https://x/gone": None})
    monkeypatch.setattr(binance_http.urllib.request, "urlopen", lambda *a, **k: calls.append(1) or (_ for _ in ()).throw(OSError("offline")))
    assert binance_http.get_bytes("https://x/u") == b"1" and binance_http.get_bytes("https://x/gone") is None and calls == []
    with pytest.raises(Exception, match="offline"):
        binance_http.get_bytes("https://x/u")


def test_a_missing_day_stays_a_gap_and_is_listed(tmp_path):
    own, _ = make(tmp_path, Positioning(missing={"2026-02-03"}))
    own.follow("XUSDT")
    finish(own)
    s = own.state("XUSDT")["oi"]
    assert s["gaps"] == 1 and s["gap_hours"] == 24 and s["gap_list"] == [{"from": "2026-02-02T23:55:00+00:00", "hours": 24}]


def test_keeps_growing_and_never_changes_an_old_value(tmp_path):
    own, clock = make(tmp_path, Positioning())
    own.follow("XUSDT")
    finish(own)
    before = own.store.read(OI, "XUSDT").frame.copy()
    own.positioning = Positioning(changed=utc("2026-03-19"))         # the source now tells another story
    clock["now"] = utc("2026-03-21 09:20").to_pydatetime()
    assert finish(own) == "idle"
    after = own.store.read(OI, "XUSDT").frame
    pd.testing.assert_frame_equal(after.loc[before.index], before)
    assert after.index[-1] == utc("2026-03-21 08:55")
    own.store.add(OI, "XUSDT", hourly(own.positioning.metrics_live("XUSDT", utc("2026-03-20"), utc("2026-03-20 06:00"))), None)
    assert own.state("XUSDT")["oi"]["changed"] == 6


def test_tests_on_hourly_candles_get_the_same_numbers_as_from_the_five_minute_files(tmp_path):
    p = Positioning()
    own, clock = make(tmp_path, p)
    spec = load_contracts()["BTC"]
    alt = AltDataService(tmp_path / "alt", positioning=p, clock=lambda: clock["now"], history=own)
    bars = pd.DataFrame({"close": 1.0}, index=pd.date_range("2026-02-01", "2026-03-20 11:00", freq="h", tz="UTC").rename("ts"))
    start, end = bars.index[0].to_pydatetime(), (bars.index[-1] + HOUR).to_pydatetime()
    files, _ = alt.frames(spec, start, end, ("oi",), "1h")
    assert "metrics" in files                                       # not kept yet: from the files
    own.follow(spec.binance_symbol)
    finish(own)
    kept, _ = alt.frames(spec, start, end, ("oi",), "1h")
    assert list(kept) == ["oi"]
    a, b = attach(bars, "1h", files)["alt_oi"], attach(bars, "1h", kept)["alt_oi"]
    assert a.notna().all()
    pd.testing.assert_series_equal(a, b)
    assert list(alt.frames(spec, start, end, ("oi",), "5m")[0]) == ["metrics"]          # shorter bars need the files
    with pytest.raises(DataLimitExceeded, match="HIST"):
        alt.frames(spec, datetime(2021, 1, 1, tzinfo=timezone.utc), end, ("oi",), "5m")


def test_api(tmp_path):
    own, clock = make(tmp_path, Positioning())
    app = create_app(public_access=False, record_gamma=False)
    app.state.local_history = own
    c = TestClient(app)
    assert c.get("/api/history").json() == {"coins": []}
    assert c.post("/api/history/step", json={"symbol": "BTC"}).status_code == 400
    assert c.post("/api/history/follow", json={"symbol": "BTC"}).json()["coins"][0]["symbol"] == "BTC"
    while not (r := c.post("/api/history/step", json={"symbol": "BTC"}).json())["coin"]["complete"]:
        assert r["status"] == "ok"
    daily = c.get("/api/history/daily", params={"symbol": "BTC"}).json()
    assert len(daily["oi"]) == 70 and daily["funding"][1]["value"] == pytest.approx(0.0003 * 365 * 100)
    text = c.get("/api/history/csv", params={"symbol": "BTC", "kind": "oi"}).text.splitlines()
    assert text[0] == "known_at_utc,open_interest_coins,open_interest_usd" and text[1].startswith("2026-01-10T00:55:00Z,")
    assert c.post("/api/history/unfollow", json={"symbol": "BTC"}).json() == {"coins": []}
    assert len(own.store.read(FUNDING, "BTCUSDT").frame) > 0          # shared with the backtests
