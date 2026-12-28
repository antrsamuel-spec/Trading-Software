"""F-074: background loading works in short slices, and HTTP errors are never read as data."""
import asyncio
import json
import io
import urllib.error
import urllib.request
from datetime import datetime, timedelta, timezone
from types import SimpleNamespace

import pandas as pd
import pytest

from conftest import FakeClock, utc
from tradinglab import browser
from tradinglab.contracts import load_contracts
from tradinglab.data import binance_http
from tradinglab.data.errors import ProviderError
from tradinglab.orderflow import trades as tr
from tradinglab.orderflow.footprint import build_footprint
from tradinglab.orderflow.trades import BinanceTradeAdapter, TradeService

BTC = load_contracts()["BTC"]
NOW = utc(2026, 11, 12, 9, 30)
HOUR = utc(2026, 11, 12, 7)


class Feed:
    """Binance's aggTrades endpoint with one trade per second."""

    def __init__(self, fail_at=None):
        self.calls, self.fail_at = 0, fail_at

    def __call__(self, url, params):
        self.calls += 1
        if self.calls == self.fail_at:
            return {"code": -1003, "msg": "Too many requests"}, {}
        base = int(utc(2026, 11, 12, 0).timestamp())
        if "fromId" in params:
            first = params["fromId"]
        else:
            first = params["startTime"] // 1000 - base
        return [{"a": i, "T": (base + i) * 1000, "p": "100.0", "q": "0.5", "f": i, "l": i, "m": i % 2 == 0}
                for i in range(first, first + params["limit"])], {}


def service(tmp_path, feed):
    adapter = BinanceTradeAdapter(json_getter=feed, bytes_getter=lambda url: None)
    return TradeService({"binance": adapter}, tmp_path, clock=FakeClock(NOW)), adapter


def pending(svc, *hours):
    svc.history._pending["BTC"] = (BTC, set(hours))
    svc.history._last_request["BTC"] = NOW


def test_an_hour_loads_in_short_slices_and_is_stored_only_when_complete(tmp_path):
    feed = Feed()
    svc, adapter = service(tmp_path, feed)
    pending(svc, HOUR)
    assert svc.history.slice_step() == "more" and feed.calls == tr.SLICE_PAGES
    assert svc.store.read("binance", "BTCUSDT", HOUR) is None
    assert svc.history.pending("BTC") == 1 and svc.history.has_pending()
    assert svc.history.slice_step() == "ok"
    part = svc.store.read("binance", "BTCUSDT", HOUR)
    assert len(part.trades) == 3600 and part.final and part.covered_from is None
    whole = adapter.fetch_live("BTCUSDT", HOUR, HOUR + timedelta(hours=1))
    pd.testing.assert_frame_equal(part.trades.reset_index(drop=True), whole, check_dtype=False)
    assert svc.history.slice_step() == "done" and not svc.history.has_pending()


def test_an_error_from_binance_is_reported_and_loading_goes_on(tmp_path):
    svc, _ = service(tmp_path, Feed(fail_at=1))
    pending(svc, HOUR, HOUR - timedelta(hours=1))
    assert svc.history.slice_step() == "error"
    assert "Too many requests" in svc.history.last_error["BTC"]
    assert svc.store.read("binance", "BTCUSDT", HOUR) is None
    assert [svc.history.slice_step() for _ in range(2)] == ["more", "ok"]


def test_fetch_live_refuses_an_error_answer(tmp_path):
    _, adapter = service(tmp_path, Feed(fail_at=2))
    with pytest.raises(ProviderError, match="Too many requests"):
        adapter.fetch_live("BTCUSDT", HOUR, HOUR + timedelta(hours=1))


class Answer(io.BytesIO):
    def __init__(self, status, body=b"{}", headers=None):
        super().__init__(body)
        self.status, self.reason, self.headers = status, "x", headers or {}


def test_http_errors_are_raised_in_the_browser():
    assert browser.checked_urlopen(lambda url, **k: Answer(200))("u").status == 200
    with pytest.raises(urllib.error.HTTPError) as err:
        browser.checked_urlopen(lambda url, **k: Answer(429))(urllib.request.Request("https://x/y"))
    assert err.value.code == 429

    def broken(url, **k):
        raise RuntimeError("NetworkError")
    with pytest.raises(urllib.error.URLError, match="NetworkError"):
        browser.checked_urlopen(broken)("u")


def test_a_missing_file_is_none_in_the_browser(monkeypatch):
    monkeypatch.setattr(urllib.request, "urlopen", browser.checked_urlopen(lambda url, **k: Answer(404, b"<Error/>")))
    assert binance_http.get_bytes("https://x/y.zip") is None


@pytest.fixture
def in_browser(monkeypatch):
    monkeypatch.setattr(binance_http, "IN_BROWSER", True)
    monkeypatch.setattr(binance_http, "_paused_until", 0.0)
    monkeypatch.setattr(binance_http, "_refused_until", 0.0)
    monkeypatch.setattr(binance_http.time, "sleep", lambda s: pytest.fail("the engine must not wait in the browser"))
    return monkeypatch


def test_near_the_limit_only_background_work_rests(in_browser):
    in_browser.setattr(urllib.request, "urlopen", lambda r, **k: Answer(200, b"[]", {"x-mbx-used-weight-1m": "2000"}))
    assert binance_http.get_json("https://x", {})[0] == []
    assert binance_http.paused()
    app = SimpleNamespace(state=SimpleNamespace(trade_service=SimpleNamespace(history=SimpleNamespace(has_pending=lambda: True))))
    assert asyncio.run(browser.background_step(app)) == "error"


def test_over_the_limit_fails_at_once_with_an_explanation(in_browser):
    in_browser.setattr(urllib.request, "urlopen", browser.checked_urlopen(lambda r, **k: Answer(429, b"{}", {"Retry-After": "60"})))
    with pytest.raises(ProviderError, match="asks for a pause of about 1 minute"):
        binance_http.get_json("https://x", {})
    assert binance_http.paused()


def test_during_a_ban_nothing_is_asked(in_browser):
    """F-117: a page cannot read Retry-After, the end stands in the answer, and asking on would make the ban longer."""
    until, asked = int((binance_http.time.time() + 600) * 1000), []
    def answer(r, **k):
        asked.append(r)
        return Answer(418, json.dumps({"code": -1003, "msg": f"banned until {until}. Please use the websocket"}).encode())
    in_browser.setattr(urllib.request, "urlopen", browser.checked_urlopen(answer))
    for _ in range(3):
        with pytest.raises(ProviderError, match="pause of about 10 minutes"):
            binance_http.get_json("https://x", {})
    assert len(asked) == 1 and binance_http.paused()
    assert 580 < binance_http._refused_until - binance_http.time.monotonic() <= 600


def test_the_unfinished_hour_loads_in_slices_too(tmp_path):
    svc, _ = service(tmp_path, Feed())
    now_hour = utc(2026, 11, 12, 9)
    pending(svc, now_hour)
    while svc.history.slice_step() == "more":
        pass
    part = svc.store.read("binance", "BTCUSDT", now_hour)
    assert part.covered_from is None and not part.final and part.fetched_at == NOW


def test_candles_after_the_full_hour_count_as_complete(tmp_path):
    """A window that starts in the middle of the hour before must not hold back the new hour's candles (F-092)."""
    hour = datetime(2026, 12, 20, 13, tzinfo=timezone.utc)
    first = hour - timedelta(minutes=40)
    rows = [{"a": k + 1, "p": "100000", "q": "1", "f": k + 1, "l": k + 1, "m": False,
             "T": int((first + timedelta(seconds=k)).timestamp() * 1000)} for k in range(3600)]
    clock = {"now": hour + timedelta(minutes=5, seconds=40)}

    def get(url, params):
        now = int(clock["now"].timestamp() * 1000)
        if "fromId" in params:
            found = [r for r in rows if r["a"] >= params["fromId"] and r["T"] <= now]
        else:
            found = [r for r in rows if params["startTime"] <= r["T"] <= min(now, params["endTime"])]
        return found[:1000], {}
    service = TradeService({"binance": BinanceTradeAdapter(json_getter=get)}, tmp_path, clock=lambda: clock["now"])
    spec = load_contracts()["BTC"]
    for _ in range(2):      # the second time from the local copy
        result = service.get_trades(spec, clock["now"] - timedelta(minutes=30), clock["now"], defer=True)
        assert result.covered_until == clock["now"]
        clock["now"] += timedelta(seconds=40)
    bars = build_footprint(result.trades, spec, "1m", 10, pd.Timestamp(result.covered_until), None)
    assert [b.complete for b in bars] == [True] * (len(bars) - 1) + [False]
