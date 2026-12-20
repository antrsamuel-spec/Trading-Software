"""Phase 6: robustness lab. Formulas checked by hand; no network."""
import math

import numpy as np
import pytest

from backtest_helpers import config, wave_bars
from conftest import utc
from test_backtest_api import body, client_for
from tradinglab.backtest.engine import run_backtest
from tradinglab.backtest.robustness import (expected_max_sharpe, max_drawdown_of_path, moments,
                                            probabilistic_sharpe, reshuffle, robustness_report,
                                            sharpe_tests, stressed_config, trade_bootstrap)
from tradinglab.backtest.strategies import SmaCrossover
from tradinglab.contracts import load_contracts

CONTRACTS = load_contracts()
ES, BTC = CONTRACTS["ES"], CONTRACTS["BTC"]


def phi(x):
    return 0.5 * (1 + math.erf(x / math.sqrt(2)))


def test_drawdown_of_a_trade_path_by_hand():
    # Equity 1000, 1100, 1050, 970, 1010: peak 1100, trough 970.
    assert max_drawdown_of_path(np.array([100.0, -50.0, -80.0, 40.0]), 1000.0) == -130.0


def test_reshuffle_stays_between_best_and_worst_order():
    # Losses together: -20. Losses split by the win: -10. Every order lies in between.
    out = reshuffle(np.array([-10.0, -10.0, 20.0]), 1000.0, 500, seed=1)
    assert all(-20.0 <= v <= -10.0 for v in out["max_drawdown"].values())
    assert out["max_drawdown"]["p5"] == -20.0 and out["max_drawdown"]["p95"] == -10.0


def test_bootstrap_is_seeded_and_constant_trades_never_lose():
    a = trade_bootstrap(np.array([5.0, -3.0, 8.0, -1.0]), 300, seed=4)
    b = trade_bootstrap(np.array([5.0, -3.0, 8.0, -1.0]), 300, seed=4)
    assert a == b
    flat = trade_bootstrap(np.array([5.0, 5.0, 5.0]), 200, seed=4)
    assert flat["net_pnl"]["p5"] == flat["net_pnl"]["p95"] == 15.0 and flat["loss_probability_pct"] == 0.0


def test_probabilistic_sharpe_by_hand():
    # SR 0.1 per day, 101 days, normal returns: z = 0.1 * 10 / sqrt(1 + 0.5 * 0.01).
    expected = phi(0.1 * 10 / math.sqrt(1.005))
    assert probabilistic_sharpe(0.1, 101, 0.0, 3.0) == pytest.approx(expected)
    assert expected == pytest.approx(0.8407, abs=1e-3)


def test_expected_max_sharpe_matches_the_paper():
    # Bailey & Lopez de Prado: about 2.53 standard deviations after 100 independent trials.
    assert expected_max_sharpe(100, 1.0) == pytest.approx(2.5306, abs=2e-3)
    assert expected_max_sharpe(1, 1.0) == 0.0


def test_moments_of_a_known_sample():
    sr, skew, kurt = moments(np.array([1.0, 2.0, 3.0, 4.0, 5.0]))
    assert sr == pytest.approx(3.0 / math.sqrt(2.5))
    assert skew == pytest.approx(0.0) and kurt == pytest.approx(1.7)  # (2*16 + 2*1)/5 / 2^2


def test_deflated_sharpe_is_lower_after_many_trials():
    rng = np.random.default_rng(0)
    returns = rng.normal(0.001, 0.01, 250)
    one = sharpe_tests(returns, 252, trials=1)
    many = sharpe_tests(returns, 252, trials=200)
    assert one["dsr"] == pytest.approx(one["psr"])
    assert many["dsr"] < one["psr"] and many["luck_benchmark_annual"] > 0
    supplied = sharpe_tests(returns, 252, trials=1, trial_sharpes=[0.5, 1.0, 1.5, 2.0])
    assert supplied["trials"] == 4 and supplied["variance_source"].startswith("spread")
    # The research log may know of more tries than the optimizer's own (D-134): the larger number counts.
    more = sharpe_tests(returns, 252, trials=50, trial_sharpes=[0.5, 1.0, 1.5, 2.0])
    assert more["trials"] == 50 and more["dsr"] < supplied["dsr"]


def test_stress_multiplies_costs():
    base = config(commission_per_contract_per_side=3.5, slippage_ticks=1)
    x2 = stressed_config(base, ES, 2.0, 2.0)
    assert (x2.commission_per_contract_per_side, x2.slippage_ticks) == (7.0, 2.0)
    crypto = stressed_config(base, BTC, 3.0, 1.0)
    assert crypto.commission_rate_per_side == pytest.approx(3 * BTC.commission_rate_per_side)
    zero = stressed_config(config(slippage_ticks=0), ES, 1.0, 2.0)
    assert zero.slippage_ticks == 1.0  # zero slippage stressed to one tick


def test_report_on_a_real_backtest():
    bars = wave_bars(600)
    make = lambda: SmaCrossover(fast=5, slow=20)  # noqa: E731
    cfg = config(close_at_end=True)
    result = run_backtest(bars, make(), ES, cfg)
    report = robustness_report(result, bars, make, ES, cfg, runs=200)
    stress = report["stress"]
    assert stress[0]["net_pnl"] == pytest.approx(result.metrics.net_pnl)
    assert stress[3]["net_pnl"] < stress[0]["net_pnl"]  # double costs cost money
    assert report["reshuffle"]["actual_max_drawdown"] <= 0 and report["warnings"]
    assert robustness_report(result, bars, make, ES, cfg, runs=200) == report  # seeded: repeatable


def test_robustness_endpoint(tmp_path):
    c = client_for(tmp_path, wave_bars(600, start=utc(2026, 1, 14, 15)))
    data = c.post("/api/robustness", json={**body(), "runs": 300, "trials": 12}).json()
    assert data["trades"] > 0 and len(data["stress"]) == 5
    # About 2 trading days of 5-minute bars: too short for Sharpe tests, and the report says so.
    assert data["sharpe_tests"] is None and any("trading days" in w for w in data["warnings"])
    assert data["fingerprint"] and data["data_window"]["bars"] > 0
    bad = c.post("/api/robustness", json={**body(), "runs": 5})
    assert bad.status_code == 422
