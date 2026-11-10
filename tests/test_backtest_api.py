"""Backtest endpoints, CSV export and reproducibility through the API."""
from datetime import timedelta

import pandas as pd
import pytest
from fastapi.testclient import TestClient

from backtest_helpers import wave_bars
from conftest import FakeAdapter, FakeClock, utc
from tradinglab.api.app import create_app
from tradinglab.contracts import load_contracts, load_observed_rolls
from tradinglab.data.cache import BarCache
from tradinglab.data.service import MarketDataService

NOW = utc(2026, 1, 16, 21, 0)


def client_for(tmp_path, bars, now=NOW, observed=None, web_dir=None):
    adapter = FakeAdapter({"ES=F": bars})
    adapter.name = "yfinance"
    clock = FakeClock(now)
    svc = MarketDataService(load_contracts(), {"yfinance": adapter}, BarCache(tmp_path / "cache", clock=clock),
                            clock=clock, observed_rolls=observed)
    return TestClient(create_app(svc, web_dir=web_dir or tmp_path / "no-dist"))


@pytest.fixture
def client(tmp_path):
    return client_for(tmp_path, wave_bars(600, start=utc(2026, 1, 14, 15)))


def body(**overrides):
    base = {"symbol": "ES", "interval": "5m", "days": 3, "strategy": "sma_crossover",
            "params": {"fast": 5, "slow": 20}}
    base.update(overrides)
    return base


def test_strategies_endpoint(client):
    data = client.get("/api/strategies").json()
    names = {s["name"] for s in data["strategies"]}
    assert names == {"sma_crossover", "breakout_atr", "stacked_imbalance", "delta_divergence", "delta_momentum"}
    assert data["commission_is_placeholder"] is True
    assert data["execution_defaults"]["slippage_ticks"] == 1


@pytest.mark.parametrize("strategy,params", [("sma_crossover", {"fast": 5, "slow": 20}),
                                             ("breakout_atr", {"lookback": 10, "atr_period": 7})])
def test_both_strategies_run_end_to_end(client, strategy, params):
    response = client.post("/api/backtest", json=body(strategy=strategy, params=params))
    assert response.status_code == 200, response.text
    data = response.json()
    assert data["metrics"]["trades"] > 0
    assert len(data["equity"]) == data["data_window"]["bars"]
    assert len(data["drawdown"]) == len(data["equity"])
    assert data["assumptions"] and data["fingerprint"]
    assert any("high estimate" in w for w in data["warnings"])


def test_same_window_twice_gives_identical_results(client):
    first = client.post("/api/backtest", json=body()).json()
    window = first["data_window"]
    second = client.post("/api/backtest", json=body(days=None, start=window["start"], end=window["end"])).json()
    third = client.post("/api/backtest", json=body(days=None, start=window["start"], end=window["end"])).json()
    assert first["fingerprint"] == second["fingerprint"] == third["fingerprint"]
    assert first["metrics"] == second["metrics"] == third["metrics"]
    assert first["trades"] == third["trades"]


def test_csv_export(client):
    data = client.post("/api/backtest", json=body()).json()
    response = client.get(f"/api/backtest/{data['fingerprint']}/trades.csv")
    assert response.status_code == 200
    assert response.headers["content-type"].startswith("text/csv")
    lines = response.text.strip().splitlines()
    assert lines[0].startswith("direction,quantity,entry_time,entry_price")
    assert len(lines) == data["metrics"]["trades"] + 1


def test_unknown_csv_is_404_with_message(client):
    response = client.get("/api/backtest/abc/trades.csv")
    assert response.status_code == 404 and "Run it again" in response.json()["message"]


def test_bad_parameters_return_400_with_reason(client):
    response = client.post("/api/backtest", json=body(params={"fast": 30, "slow": 20}))
    assert response.status_code == 400
    assert "fast must be smaller" in response.json()["message"]


def test_cost_overrides_change_results(client):
    cheap = client.post("/api/backtest", json=body(commission=0, slippage_ticks=0)).json()
    costly = client.post("/api/backtest", json=body(commission=5, slippage_ticks=2)).json()
    assert cheap["metrics"]["net_pnl"] > costly["metrics"]["net_pnl"]
    assert costly["config"]["commission_per_contract_per_side"] == 5


def test_yahoo_roll_inside_window_is_warned(tmp_path):
    bars = wave_bars(24 * 6, start=utc(2026, 9, 11), minutes=60)
    client = client_for(tmp_path, bars, now=utc(2026, 9, 17), observed=load_observed_rolls())
    data = client.post("/api/backtest", json=body(interval="1h", days=6)).json()
    assert any("NOT a real move" in w for w in data["warnings"])


def test_optimize_split_reports_in_and_out_of_sample(client):
    data = client.post("/api/optimize", json=body(mode="split", grid={"fast": [3, 5], "slow": [20, 30]},
                                                  train_fraction=0.6)).json()
    assert "overfits" in data["warning"]
    assert len(data["rows"]) == 4
    assert {"in_sample", "out_of_sample"} <= set(data["rows"][0])
    assert data["train_window"]["end"] < data["test_window"]["start"]


def test_optimize_walk_forward(client):
    data = client.post("/api/optimize", json=body(mode="walk_forward", grid={"fast": [3, 5], "slow": [20]},
                                                  folds=2)).json()
    assert len(data["folds"]) == 2
    assert "net_pnl" in data["combined_out_of_sample"]


def test_optimize_rejects_huge_grid(client):
    response = client.post("/api/optimize", json=body(grid={"fast": list(range(2, 12)), "slow": list(range(20, 30))}))
    assert response.status_code == 400 and "limit" in response.json()["message"]


def test_missing_frontend_shows_instructions(client):
    response = client.get("/")
    assert response.status_code == 200 and "Node.js" in response.text


def test_built_frontend_is_served(tmp_path):
    dist = tmp_path / "dist"
    dist.mkdir()
    (dist / "index.html").write_text("<div id='root'></div>", encoding="utf-8")
    client = client_for(tmp_path, wave_bars(100), web_dir=dist)
    assert "root" in client.get("/").text


def test_javascript_served_with_a_javascript_content_type(tmp_path):
    """Browsers refuse module scripts sent as text/plain, leaving a blank page (F-017)."""
    dist = tmp_path / "dist"
    (dist / "assets").mkdir(parents=True)
    (dist / "index.html").write_text("<div id='root'></div>", encoding="utf-8")
    (dist / "assets" / "app.js").write_text("export const x = 1;", encoding="utf-8")
    client = client_for(tmp_path, wave_bars(100), web_dir=dist)
    response = client.get("/assets/app.js")
    assert response.headers["content-type"].startswith("text/javascript")
