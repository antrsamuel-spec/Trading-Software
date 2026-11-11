"""Audit (2026-11-11): the same setup must behave identically in every tab and in the command line."""
import importlib.util
from pathlib import Path
from types import SimpleNamespace

from backtest_helpers import wave_bars
from conftest import utc
from test_backtest_api import client_for
from test_orderflow_strategies import client as orderflow_client
from tradinglab.builder.spec import empty_definition

ROOT = Path(__file__).resolve().parents[1]


def stopped_rsi():
    d = empty_definition("Stopped RSI")
    d["long_entry"]["rules"] = [{"left": {"kind": "indicator", "id": "rsi", "params": {"period": 14}}, "op": "lt",
                                 "right": {"kind": "value", "value": 40}}]
    d["risk"].update({"stop_mode": "points", "stop_value": 1.0})
    return d


def es(**extra):
    return {"symbol": "ES", "interval": "5m", "days": 3, "params": {}, **extra}


def test_builder_risk_applies_the_same_way_in_every_tab(tmp_path):
    c = client_for(tmp_path, wave_bars(600, start=utc(2026, 1, 14, 15)))
    defn = stopped_rsi()
    c.put("/api/builder/strategies", json={"definition": defn})
    name = "builder:stopped-rsi"
    listed = next(s for s in c.get("/api/strategies").json()["strategies"] if s["name"] == name)
    assert listed["risk"]["stop_mode"] == "points"  # the UI can show the strategy's own risk settings

    plain = c.post("/api/backtest", json=es(strategy=name)).json()             # picked straight from the list
    explicit = c.post("/api/backtest", json=es(strategy=name, risk=defn["risk"])).json()
    assert plain["risk"]["stop_mode"] == "points" and plain["fingerprint"] == explicit["fingerprint"]
    assert any(t["exit_reason"] == "protective stop" for t in plain["trades"])  # the 1-point stop really trades

    robust = c.post("/api/robustness", json=es(strategy=name, runs=100)).json()
    assert robust["fingerprint"] == plain["fingerprint"] and robust["risk"]["stop_mode"] == "points"
    optimized = c.post("/api/optimize", json=es(strategy=name, grid={"le1.right": [35, 40]})).json()
    assert optimized["risk"]["stop_mode"] == "points"
    portfolio = c.post("/api/portfolio", json={"legs": [es(strategy=name)], "robustness": False}).json()
    assert portfolio["legs"][0]["fingerprint"] == plain["fingerprint"]

    # A request can still override the strategy's own risk settings.
    no_stop = c.post("/api/backtest", json=es(strategy=name, risk={**defn["risk"], "stop_mode": "none"})).json()
    assert no_stop["risk"]["stop_mode"] == "none" and no_stop["fingerprint"] != plain["fingerprint"]


def load_cli():
    spec = importlib.util.spec_from_file_location("run_backtest_cli", ROOT / "scripts" / "run_backtest.py")
    module = importlib.util.module_from_spec(spec)
    spec.loader.exec_module(module)
    return module


def test_command_line_reproduces_the_app_exactly(tmp_path):
    c = client_for(tmp_path, wave_bars(600, start=utc(2026, 1, 14, 15)))
    app_result = c.post("/api/backtest", json=es(strategy="sma_crossover", params={"fast": 5, "slow": 20})).json()
    window = app_result["data_window"]
    args = SimpleNamespace(symbol="ES", interval="5m", source=None, days=None, start=window["start"], end=window["end"],
                           strategy="sma_crossover", param=["fast=5", "slow=20"], risk=[], commission=None,
                           commission_rate=None, slippage_ticks=None)
    *_, result = load_cli().run(args, c.app.state)
    assert result.fingerprint == app_result["fingerprint"]


def test_builder_strategy_with_order_flow_runs_through_the_api(tmp_path):
    c = orderflow_client(tmp_path)
    d = empty_definition("Delta push")
    d["long_entry"]["rules"] = [{"left": {"kind": "indicator", "id": "of_delta_share", "params": {"period": 4}}, "op": "gt",
                                 "right": {"kind": "value", "value": 0.05}}]
    d["short_entry"]["rules"] = [{"left": {"kind": "indicator", "id": "of_delta_share", "params": {"period": 4}}, "op": "lt",
                                  "right": {"kind": "value", "value": -0.05}}]
    c.put("/api/builder/strategies", json={"definition": d})
    listed = next(s for s in c.get("/api/strategies").json()["strategies"] if s["name"] == "builder:delta-push")
    assert listed["needs_orderflow"] is True
    data = c.post("/api/backtest", json={"symbol": "BTC", "interval": "15m", "source": "binance", "days": 2,
                                         "strategy": "builder:delta-push", "params": {}}).json()
    assert data["orderflow"] is True and data["lookahead_check"]["passed"] is True
    assert data["warnings"][0].startswith("Order-flow data: exact Binance trade files")
