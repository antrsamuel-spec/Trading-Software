"""Risk management layer: stops, risk-to-reward targets, sizing, time exit, daily loss limit."""
import pytest
from fastapi.testclient import TestClient

from backtest_helpers import Scripted, config, flat_rows, ohlc_bars, wave_bars
from tradinglab.backtest.engine import run_backtest
from tradinglab.backtest.evaluation import build_strategy, parameter_sweep
from tradinglab.backtest.lookahead import lookahead_violations
from tradinglab.backtest.orders import BUY, SELL, market
from tradinglab.backtest.risk import RiskConfig, RiskManaged
from tradinglab.backtest.strategies import BreakoutAtrStop, SmaCrossover
from tradinglab.contracts import load_contracts

ES = load_contracts()["ES"]


def managed(plan, **risk):
    return RiskManaged(Scripted(plan), RiskConfig(**risk), ES)


def run(rows, strategy, **cfg):
    return run_backtest(ohlc_bars(rows), strategy, ES, config(**cfg))


def test_fixed_point_stop_by_hand():
    rows = flat_rows(1) + [(100.0, 100.5, 98.0, 99.0)] + flat_rows(1, 99.0)
    result = run(rows, managed({0: [market(BUY, 1)]}, stop_mode="points", stop_value=2.0))
    # Entry 100.25 (open + 1 tick); stop 98.25; the low of 98.00 hits it; fill 98.25 - 0.25.
    assert [f.price for f in result.fills] == [100.25, 98.0]
    assert result.trades[0].exit_reason == "protective stop"


def test_risk_to_reward_target_by_hand():
    rows = flat_rows(1) + [(100.0, 100.75, 99.75, 100.5)] + [(100.5, 104.5, 100.25, 104.0)] + flat_rows(1, 104.0)
    result = run(rows, managed({0: [market(BUY, 1)]}, stop_mode="points", stop_value=2.0,
                               target_mode="r_multiple", target_value=2.0))
    # Risk 2 points x 2R = 4 points above the 100.25 entry: a limit at 104.25, traded through by 104.5.
    assert result.fills[-1].price == 104.25 and result.fills[-1].kind == "limit"
    assert result.trades[0].exit_reason == "take profit"
    assert result.trades[0].gross_pnl == pytest.approx(4.0 * 50)


def test_target_needs_price_to_trade_through():
    rows = (flat_rows(1) + [(100.0, 100.75, 99.75, 100.5)] + [(100.5, 104.25, 100.25, 104.0)]
            + [(103.0, 103.5, 102.5, 103.0)])
    result = run(rows, managed({0: [market(BUY, 1)]}, stop_mode="points", stop_value=2.0,
                               target_mode="r_multiple", target_value=2.0))
    assert len(result.fills) == 1  # touching 104.25 is not enough


def test_size_from_risk_percent_by_hand():
    result = run(flat_rows(4), managed({0: [market(BUY, 1)]}, stop_mode="points", stop_value=2.0,
                                       sizing_mode="risk_percent", risk_percent=1.0))
    # 1% of $100,000 = $1,000 at risk; 2 points x $50 = $100 per contract -> 10 contracts.
    assert result.fills[0].quantity == 10


def test_entry_skipped_when_one_contract_risks_too_much():
    strategy = managed({0: [market(BUY, 1)]}, stop_mode="points", stop_value=30.0,
                       sizing_mode="risk_percent", risk_percent=1.0)
    result = run(flat_rows(4), strategy)
    assert result.fills == [] and strategy.skipped_entries == 1  # 30 x $50 = $1,500 > $1,000


def test_time_exit_after_max_bars():
    result = run(flat_rows(8), managed({0: [market(BUY, 1)]}, max_bars_in_trade=3))
    entry, exit_ = result.fills
    assert exit_.bar_index - entry.bar_index == 4  # decided after 3 bars held, filled at the next open
    assert result.trades[0].exit_reason == "time exit"


def test_daily_loss_limit_flattens_and_blocks_new_entries():
    rows = flat_rows(1) + [(100.0, 100.5, 99.5, 100.0), (100.0, 100.5, 95.0, 95.0)] + flat_rows(4, 95.0)
    plan = {0: [market(BUY, 1)], 3: [market(BUY, 1)], 4: [market(BUY, 1)]}
    result = run(rows, managed(plan, daily_loss_limit=200.0))
    # Down $262.50 at bar 2's close (5.25 points x $50 + $2.50): flattened next bar, then no new trades.
    assert [f.side for f in result.fills] == [BUY, SELL]
    assert result.trades[0].exit_reason == "daily loss limit"


def test_reversal_is_split_into_exit_and_a_sized_entry():
    # The position is 2 after sizing; a strategy reversing to short 1 sends "sell 3" (like the crossover does).
    plan = {0: [market(BUY, 1)], 1: [market(SELL, 3)]}
    result = run(flat_rows(5), managed(plan, stop_mode="points", stop_value=4.0, sizing_mode="risk_percent",
                                       risk_percent=0.5))
    # About $500 at risk / (4 points x $50 = $200) = 2.5, rounded down to 2 contracts for each entry
    # (equity is a little under $100,000 after the first trade's costs).
    assert [(f.side, f.quantity) for f in result.fills] == [(BUY, 2), (SELL, 2), (SELL, 2)]


def test_strategy_stop_mode_keeps_the_strategy_s_own_stop():
    strategy = build_strategy("breakout_atr", {"lookback": 10, "atr_period": 7}, ES,
                              RiskConfig(target_mode="r_multiple", target_value=1.5))
    result = run_backtest(wave_bars(600), strategy, ES, config())
    assert any(t.exit_reason == "take profit" for t in result.trades)
    assert any(f.kind == "protective_stop" for f in result.fills)


def test_default_risk_returns_the_plain_strategy():
    assert isinstance(build_strategy("sma_crossover", {}, ES, RiskConfig()), SmaCrossover)
    assert isinstance(build_strategy("sma_crossover", {}, ES, None), SmaCrossover)


def test_invalid_combinations_are_explained():
    with pytest.raises(ValueError, match="needs a stop"):
        RiskConfig(stop_mode="none", target_mode="r_multiple", target_value=2)
    with pytest.raises(ValueError, match="sizing by risk needs a stop"):
        RiskConfig(stop_mode="none", sizing_mode="risk_percent")
    with pytest.raises(ValueError, match="above 0"):
        RiskConfig(stop_mode="atr", stop_value=0)


@pytest.mark.parametrize("make", [
    lambda: RiskManaged(SmaCrossover(fast=5, slow=20), RiskConfig(stop_mode="atr", stop_value=2.0,
                        target_mode="r_multiple", target_value=2.0, sizing_mode="risk_percent"), ES),
    lambda: RiskManaged(BreakoutAtrStop(lookback=10, atr_period=7), RiskConfig(max_bars_in_trade=12,
                        daily_loss_limit=500.0), ES),
])
def test_risk_managed_strategies_pass_the_lookahead_check(make):
    bars = wave_bars(600)
    assert run_backtest(bars, make(), ES, config()).trades
    assert lookahead_violations(make, bars, ES, config(), [60, 237, 388, 523]) == []


def test_risk_settings_change_the_fingerprint():
    bars = wave_bars(300)
    plain = run_backtest(bars, build_strategy("sma_crossover", {"fast": 5, "slow": 20}, ES), ES, config())
    risky = run_backtest(bars, build_strategy("sma_crossover", {"fast": 5, "slow": 20}, ES,
                                              RiskConfig(stop_mode="points", stop_value=3)), ES, config())
    assert plain.fingerprint != risky.fingerprint


def test_sweep_can_vary_risk_settings():
    rows, _ = parameter_sweep(wave_bars(500), "sma_crossover", {"fast": [5], "slow": [20],
                              "risk.target_value": [1.0, 3.0]}, ES, config(), 0.6,
                              risk=RiskConfig(stop_mode="points", stop_value=3.0, target_mode="r_multiple",
                                              target_value=2.0))
    assert sorted(row.params["risk.target_value"] for row in rows) == [1.0, 3.0]


# ---- through the API -----------------------------------------------------------------
@pytest.fixture
def client(tmp_path):
    from test_backtest_api import client_for
    from conftest import utc
    return client_for(tmp_path, wave_bars(600, start=utc(2026, 1, 14, 15)))


def test_api_backtest_with_risk(client):
    body = {"symbol": "ES", "interval": "5m", "days": 3, "strategy": "sma_crossover",
            "params": {"fast": 5, "slow": 20},
            "risk": {"stop_mode": "points", "stop_value": 3, "target_mode": "r_multiple", "target_value": 2}}
    data = client.post("/api/backtest", json=body).json()
    assert data["risk"]["target_mode"] == "r_multiple"
    assert any(t["exit_reason"] == "take profit" for t in data["trades"])


def test_api_rejects_bad_risk_with_reason(client):
    body = {"symbol": "ES", "days": 3, "risk": {"stop_mode": "none", "target_mode": "r_multiple", "target_value": 2}}
    response = client.post("/api/backtest", json=body)
    assert response.status_code == 400 and "needs a stop" in response.json()["message"]


def test_strategies_endpoint_lists_risk_options(client):
    data = client.get("/api/strategies").json()
    assert data["risk_defaults"]["stop_mode"] == "strategy" and "r_multiple" in data["risk_modes"]["target"]
