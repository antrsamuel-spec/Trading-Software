"""Older candles on request, and the downloaded data's size limit and clearing (brief item 24)."""
import os

import pytest
from fastapi.testclient import TestClient

from conftest import FakeAdapter, FakeClock, make_bars, utc
from tradinglab.api.app import create_app
from tradinglab.contracts import load_contracts
from tradinglab.data import keeper
from tradinglab.data.cache import BarCache
from tradinglab.data.service import MarketDataService

NOW = utc(2026, 11, 20, 12)


def client(tmp_path, browser=True):
    adapter = FakeAdapter({"BTCUSDT": make_bars(utc(2026, 11, 1), 24 * 19, minutes=60, step=0.01)})
    adapter.name, adapter.symbol_attribute = "binance", "binance_symbol"
    clock = FakeClock(NOW)
    svc = MarketDataService(load_contracts(), {"binance": adapter}, BarCache(tmp_path / "cache", clock=clock), clock=clock)
    return TestClient(create_app(svc, web_dir=tmp_path / "none", browser=browser))


def ask(c, **more):
    return c.get("/api/bars", params={"symbol": "BTC", "interval": "1h", "source": "binance", **more})


def test_bars_that_end_before_a_given_time(tmp_path):
    end = int(utc(2026, 11, 10).timestamp())
    body = ask(client(tmp_path), days=2, end=end, provisional="true").json()
    times = [b["time"] for b in body["bars"]]
    assert times[0] == end - 2 * 86400 and times[-1] == end - 3600
    assert not any(b["provisional"] for b in body["bars"])


def test_before_the_first_candle_there_is_an_empty_answer_not_an_error(tmp_path):
    response = ask(client(tmp_path), days=5, end=int(utc(2026, 10, 1).timestamp()))
    assert response.status_code == 200 and response.json()["bars"] == []


def put(root, name, size, age):
    path = root / name
    path.parent.mkdir(parents=True, exist_ok=True)
    path.write_bytes(b"x" * size)
    os.utime(path, (1_000_000 - age, 1_000_000 - age))
    return path


def test_the_oldest_files_go_first_and_what_cannot_be_downloaded_again_stays(tmp_path):
    old = put(tmp_path, "source=binance/symbol=BTC/interval=1h/date=2026-01-01.parquet", 600, age=100)
    new = put(tmp_path, "trades/source=binance/a.parquet", 600, age=1)
    recorded = put(tmp_path, "gamma_snapshots/a.json", 5000, age=999)
    assert keeper.used(tmp_path) == 1200
    keeper.trim(tmp_path, 1000)
    assert not old.exists() and new.exists() and recorded.exists()
    keeper.clear(tmp_path)
    assert not new.exists() and recorded.exists() and keeper.used(tmp_path) == 0


def test_the_page_can_see_limit_and_clear_the_downloaded_data(tmp_path):
    c = client(tmp_path)
    ask(c, days=2)
    seen = c.get("/api/cache").json()
    assert seen["bytes"] > 0 and seen["limit_mb"] == keeper.DEFAULT_MB
    assert c.post("/api/cache", json={"limit_mb": 100}).json()["limit_mb"] == 100
    assert c.post("/api/cache", json={"limit_mb": 3}).status_code == 422
    assert c.post("/api/cache", json={"clear": True}).json() == {"bytes": 0, "limit_mb": 100}


def test_only_the_engine_in_the_browser_offers_it(tmp_path):
    assert client(tmp_path, browser=False).get("/api/cache").status_code == 404
