"""Phase 8: portfolio backtesting. Hand-checked combination maths; API through the fake data source."""
import math

import pandas as pd
import pytest

from backtest_helpers import wave_bars
from conftest import utc
from test_backtest_api import client_for
from tradinglab.backtest.portfolio import align, combine, daily_pnl, max_drawdown, weights_for


@pytest.fixture(autouse=True)
def portfolios_dir(tmp_path, monkeypatch):
    monkeypatch.setenv("TRADING_PORTFOLIOS_DIR", str(tmp_path / "portfolios"))


def day(d):
    return pd.Timestamp(f"2026-11-{d:02d}", tz="UTC")


def series(values):
    return pd.Series(list(values.values()), index=[day(d) for d in values])


def test_daily_pnl_takes_the_last_equity_of_each_utc_day():
    idx = pd.DatetimeIndex([utc(2026, 11, 2, 10), utc(2026, 11, 2, 23), utc(2026, 11, 3, 1)])
    out = daily_pnl(pd.Series([1010.0, 1030.0, 990.0], index=idx), 1000.0)
    assert out.tolist() == [30.0, -10.0] and list(out.index) == [day(2), day(3)]


def test_align_carries_forward_and_starts_at_zero():
    a = series({1: 100.0, 2: 300.0})
    b = series({2: 50.0, 3: 80.0})
    frame, active = align([a, b])
    assert frame[0].tolist() == [100.0, 300.0, 300.0]   # A has no bar on day 3: carried forward
    assert frame[1].tolist() == [0.0, 50.0, 80.0]       # B has not started on day 1: zero
    assert active.tolist() == [True, True, True]


def test_weights_by_hand():
    frame, _ = align([series({1: 0.0, 2: 200.0, 3: 200.0}), series({1: 0.0, 2: 50.0, 3: 80.0})])
    assert weights_for("equal", frame, None).tolist() == [0.5, 0.5]
    assert weights_for("custom", frame, [3, 1]).tolist() == [0.75, 0.25]
    # Daily changes: A 200, 0 (sd 141.42); B 50, 30 (sd 14.14). Inverse vol 1 : 10.
    assert weights_for("inverse_vol", frame, None).tolist() == pytest.approx([1 / 11, 10 / 11])
    with pytest.raises(ValueError, match="2 weights"):
        weights_for("custom", frame, [1])
    with pytest.raises(ValueError, match="zero or positive"):
        weights_for("custom", frame, [1, -1])


def test_drawdown_by_hand():
    dd, pct = max_drawdown([100.0, -50.0], 1000.0)  # 1000 -> 1100 -> 950
    assert dd == -150.0 and pct == pytest.approx(-150 / 1100 * 100)


def test_combine_equal_weights_by_hand():
    out = combine([series({1: 100.0, 2: 300.0}), series({1: -50.0, 2: 50.0})], 1000.0)
    assert out["metrics"]["net_pnl"] == 175.0                 # 0.5 * 300 + 0.5 * 50
    assert out["contributions"] == [150.0, 25.0]
    assert [p["value"] for p in out["equity"]] == [1025.0, 1175.0]


def test_offsetting_legs_diversify_away_the_drawdown():
    up_down = series({1: 100.0, 2: -100.0, 3: 100.0, 4: -100.0})
    down_up = series({1: -100.0, 2: 100.0, 3: -100.0, 4: 100.0})
    out = combine([up_down, down_up], 10_000.0)
    assert out["metrics"]["max_drawdown"] == 0.0
    assert out["diversification"]["drawdown_reduction_pct"] == pytest.approx(100.0)
    assert out["correlation"][0][1] == pytest.approx(-1.0)


def test_weekends_without_bars_are_dropped_for_cme_portfolios():
    # Friday 6th and Monday 9th only: no weekend days in the returns.
    out = combine([series({6: 100.0, 9: 200.0})], 1000.0, all_cme=True)
    assert out["days"] == 2 and out["periods_per_year"] == 252


# ---- API ------------------------------------------------------------------------------------
def leg(strategy, **params):
    return {"symbol": "ES", "interval": "5m", "days": 3, "strategy": strategy, "params": params}


def test_portfolio_endpoint_and_saving(tmp_path):
    c = client_for(tmp_path, wave_bars(600, start=utc(2026, 1, 14, 15)))
    body = {"name": "Two ES legs", "legs": [leg("sma_crossover", fast=5, slow=20), leg("breakout_atr", lookback=20)],
            "weighting": "custom", "weights": [3, 1], "runs": 200}
    data = c.post("/api/portfolio", json=body).json()
    assert data["weights"] == [0.75, 0.25] and len(data["legs"]) == 2
    assert data["metrics"]["net_pnl"] == pytest.approx(sum(data["contributions"]))
    assert data["metrics"]["net_pnl"] == pytest.approx(0.75 * data["legs"][0]["metrics"]["net_pnl"]
                                                       + 0.25 * data["legs"][1]["metrics"]["net_pnl"])
    assert len(data["robustness"]["stress"]) == 5 and data["warnings"][0].startswith("Weights scale")
    assert data["robustness"]["stress"][3]["net_pnl"] < data["robustness"]["stress"][0]["net_pnl"]

    saved = c.put("/api/portfolios", json=body).json()
    assert saved["slug"] == "two-es-legs"
    assert c.get("/api/portfolios").json()["portfolios"][0]["legs"] == 2
    assert c.get("/api/portfolios/two-es-legs").json()["portfolio"]["weights"] == [3, 1]
    assert c.delete("/api/portfolios/two-es-legs").status_code == 200


def test_portfolio_errors_name_the_leg(tmp_path):
    c = client_for(tmp_path, wave_bars(600, start=utc(2026, 1, 14, 15)))
    bad = c.post("/api/portfolio", json={"legs": [leg("sma_crossover", fast=30, slow=10)]})
    assert bad.status_code == 400 and bad.json()["message"].startswith("1. sma_crossover on ES 5m")
    wrong = c.post("/api/portfolio", json={"legs": [leg("sma_crossover")], "weighting": "custom", "weights": [1, 2]})
    assert wrong.status_code == 400 and "1 weights" in wrong.json()["message"]


def test_builder_leg_brings_its_own_risk_settings(tmp_path, monkeypatch):
    monkeypatch.setenv("TRADING_STRATEGIES_DIR", str(tmp_path / "strategies"))
    from tradinglab.builder.spec import empty_definition
    c = client_for(tmp_path, wave_bars(600, start=utc(2026, 1, 14, 15)))
    d = empty_definition("Stopped RSI")
    d["long_entry"]["rules"] = [{"left": {"kind": "indicator", "id": "rsi", "params": {"period": 14}}, "op": "lt", "right": {"kind": "value", "value": 40}}]
    d["risk"]["stop_mode"], d["risk"]["stop_value"] = "points", 1.0
    c.put("/api/builder/strategies", json={"definition": d})
    alone = c.post("/api/backtest", json={**leg("builder:stopped-rsi"), "risk": d["risk"]}).json()
    port = c.post("/api/portfolio", json={"legs": [leg("builder:stopped-rsi")], "robustness": False}).json()
    assert port["legs"][0]["fingerprint"] == alone["fingerprint"]  # same strategy, same stop, same result


def test_drawdown_sees_losses_that_recover_within_the_day():
    """A-03: a dip inside a day must count, even if the day closes flat."""
    idx = pd.DatetimeIndex([utc(2026, 11, 2, 10), utc(2026, 11, 2, 12), utc(2026, 11, 2, 23)])
    bars = pd.Series([0.0, -500.0, 0.0], index=idx)
    daily_only = combine([daily_pnl(bars + 1000, 1000)], 1000.0)
    with_bars = combine([daily_pnl(bars + 1000, 1000)], 1000.0, leg_bars=[bars])
    assert daily_only["metrics"]["max_drawdown"] == 0.0
    assert with_bars["metrics"]["max_drawdown"] == 500.0 and with_bars["drawdown_resolution"] == "every bar"
    assert [p["value"] for p in with_bars["drawdown"]] == [-500.0]  # the day's worst point


def test_one_leg_portfolio_has_the_backtests_drawdown(tmp_path):
    c = client_for(tmp_path, wave_bars(600, start=utc(2026, 1, 14, 15)))
    single = c.post("/api/backtest", json=leg("sma_crossover", fast=5, slow=20)).json()
    port = c.post("/api/portfolio", json={"legs": [leg("sma_crossover", fast=5, slow=20)], "robustness": False}).json()
    assert port["metrics"]["max_drawdown"] == pytest.approx(single["metrics"]["max_drawdown"])
