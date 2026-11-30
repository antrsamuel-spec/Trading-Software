"""HTTP contract and the end-to-end path through service, cache and continuous build."""
from datetime import timedelta

import numpy as np
import pandas as pd
import pytest
from fastapi.testclient import TestClient

from conftest import FakeAdapter, FakeClock, make_bars, utc
from tradinglab.api.app import create_app
from tradinglab.contracts import load_contracts
from tradinglab.data.adapters.databento_adapter import API_KEY_ENV, DatabentoAdapter
from tradinglab.data.cache import BarCache
from tradinglab.data.service import MarketDataService

NOW = utc(2026, 1, 14, 18, 0)  # Wednesday, market open


def build(tmp_path, adapters, now=NOW, web_dir=None):
    clock = FakeClock(now)
    service = MarketDataService(load_contracts(), adapters, BarCache(tmp_path, clock=clock), clock=clock)
    return TestClient(create_app(service, web_dir=web_dir or tmp_path / "no-dist")), clock


@pytest.fixture
def yahoo():
    adapter = FakeAdapter({"ES=F": make_bars(NOW - timedelta(days=3), 3 * 288 - 2)})
    adapter.name = "yfinance"
    return adapter


def test_bars_response_shape(tmp_path, yahoo):
    client, _ = build(tmp_path, {"yfinance": yahoo})
    body = client.get("/api/bars", params={"symbol": "ES", "interval": "5m", "days": 3}).json()
    bar = body["bars"][0]
    assert set(bar) == {"time", "open", "high", "low", "close", "volume", "session", "provisional"}
    assert bar["provisional"] is False
    assert {"expected", "missing", "present_pct"} <= set(body["quality"])
    assert isinstance(bar["time"], int)
    assert body["back_adjusted"] is False
    assert "NOT back-adjusted" in body["continuity"]
    assert body["freshness"]["status"] == "fresh"


def test_bars_are_strictly_ascending_for_the_chart(tmp_path, yahoo):
    client, _ = build(tmp_path, {"yfinance": yahoo})
    times = [b["time"] for b in client.get("/api/bars", params={"days": 3}).json()["bars"]]
    assert all(a < b for a, b in zip(times, times[1:]))


def test_second_request_is_served_from_cache(tmp_path, yahoo):
    client, _ = build(tmp_path, {"yfinance": yahoo})
    client.get("/api/bars", params={"days": 3})
    calls = len(yahoo.calls)
    body = client.get("/api/bars", params={"days": 3}).json()
    assert len(yahoo.calls) == calls
    assert body["cache"]["provider_calls"] == 0


def test_stale_data_is_flagged_in_response(tmp_path):
    old = make_bars(NOW - timedelta(days=3), 288)  # ends two days ago
    adapter = FakeAdapter({"ES=F": old})
    adapter.name = "yfinance"
    client, _ = build(tmp_path, {"yfinance": adapter})
    freshness = client.get("/api/bars", params={"days": 5}).json()["freshness"]
    assert freshness["status"] == "stale"
    assert "STALE" in freshness["message"]


def test_freshness_endpoint_tracks_clock_without_provider_call(tmp_path, yahoo):
    client, clock = build(tmp_path, {"yfinance": yahoo})
    as_of = (NOW - timedelta(minutes=30)).isoformat()
    assert client.get("/api/freshness", params={"as_of": as_of}).json()["status"] == "fresh"
    clock.advance(minutes=45)
    assert client.get("/api/freshness", params={"as_of": as_of}).json()["status"] == "stale"
    assert not yahoo.calls


def test_sessions_labelled_in_response(tmp_path, yahoo):
    client, _ = build(tmp_path, {"yfinance": yahoo})
    bars = client.get("/api/bars", params={"days": 3}).json()["bars"]
    assert {"rth", "eth"} <= {b["session"] for b in bars}


@pytest.mark.parametrize("params,status,code", [
    ({"symbol": "XX"}, 404, "unknown_symbol"),
    ({"interval": "7m"}, 400, "unsupported_interval"),
    ({"source": "nope"}, 400, "unknown_source"),
])
def test_bad_requests_return_clear_errors(tmp_path, yahoo, params, status, code):
    client, _ = build(tmp_path, {"yfinance": yahoo})
    response = client.get("/api/bars", params=params)
    assert response.status_code == status
    assert response.json()["error"] == code
    assert response.json()["message"]


def test_databento_without_key_reports_how_to_fix(tmp_path, yahoo, monkeypatch):
    monkeypatch.delenv(API_KEY_ENV, raising=False)
    client, _ = build(tmp_path, {"yfinance": yahoo, "databento": DatabentoAdapter()})
    response = client.get("/api/bars", params={"source": "databento"})
    assert response.status_code == 503
    assert API_KEY_ENV in response.json()["message"]


def test_meta_shows_databento_unavailable_but_app_runs(tmp_path, yahoo, monkeypatch):
    monkeypatch.delenv(API_KEY_ENV, raising=False)
    client, _ = build(tmp_path, {"yfinance": yahoo, "databento": DatabentoAdapter()})
    sources = {s["name"]: s for s in client.get("/api/meta").json()["sources"]}
    assert sources["yfinance"]["available"]
    assert not sources["databento"]["available"]
    assert API_KEY_ENV in sources["databento"]["problem"]


def test_no_data_returns_404_with_message(tmp_path):
    adapter = FakeAdapter({})
    adapter.name = "yfinance"
    client, _ = build(tmp_path, {"yfinance": adapter})
    response = client.get("/api/bars")
    assert response.status_code == 404
    assert response.json()["error"] == "no_data"


def test_contract_adapter_end_to_end_is_back_adjusted(tmp_path):
    """A per-contract source flows through cache, roll calendar and back-adjustment."""
    now = utc(2026, 9, 18, 18, 0)
    # ESU26 trades flat at 5000 and ESZ26 at 5050, so a correct stitch is flat at 5050.
    start = utc(2026, 9, 7)
    index = pd.date_range(start, now, freq="1h", tz="UTC", inclusive="left", name="ts").as_unit("ns")
    def flat(price):
        return pd.DataFrame({"open": price, "high": price, "low": price, "close": price,
                             "volume": np.full(len(index), 5, dtype="int64")}, index=index)

    adapter = FakeAdapter({"ESU26": flat(5000.0), "ESZ26": flat(5050.0)}, continuous=False)
    adapter.name = "databento"
    client, _ = build(tmp_path, {"databento": adapter}, now=now)

    body = client.get("/api/bars", params={"source": "databento", "interval": "1h", "days": 9}).json()
    assert body["back_adjusted"] is True
    assert {b["close"] for b in body["bars"]} == {5050.0}
    assert len(body["rolls"]) == 1
    roll = body["rolls"][0]
    assert (roll["from_contract"], roll["to_contract"]) == ("ESU26", "ESZ26")
    assert roll["adjustment_points"] == 50.0
    assert roll["roll_date"] == "2026-09-14"


def test_web_ui_is_served(tmp_path, yahoo):
    dist = tmp_path / "dist"
    dist.mkdir()
    (dist / "index.html").write_text('<div id="root"></div>', encoding="utf-8")
    client, _ = build(tmp_path, {"yfinance": yahoo}, web_dir=dist)
    response = client.get("/")
    assert response.status_code == 200
    assert 'id="root"' in response.text
    assert client.get("/api/health").json()["status"] == "ok"  # API routes still win over static files


def test_default_source_is_one_the_service_has(tmp_path):
    """The browser version has only Binance (D-093): the page must not start on Yahoo."""
    binance = FakeAdapter({})
    binance.name = "binance"
    client, _ = build(tmp_path, {"binance": binance})
    assert client.get("/api/meta").json()["default_source"] == "binance"
