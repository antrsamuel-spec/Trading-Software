"""Phase 9: signal research lab. Statistics by hand; a known-good and a known-useless signal."""
import math

import numpy as np
import pandas as pd
import pytest
from fastapi.testclient import TestClient

from backtest_helpers import config, wave_bars
from conftest import FakeClock, utc
from test_altdata import FakePositioning, FakeVolatility
from test_backtest_api import client_for
from tradinglab.altdata.service import AltDataService
from tradinglab.api.app import create_app
from tradinglab.builder import indicators as I
from tradinglab.contracts import load_contracts
from tradinglab.data.cache import BarCache
from tradinglab.data.service import MarketDataService
from tradinglab.research.signal import (analyse, assign, bucket_edges, forward_returns, ic_t, required_t,
                                        round_trip_cost_bps, spearman)

CONTRACTS = load_contracts()
ES, BTC = CONTRACTS["ES"], CONTRACTS["BTC"]


def test_forward_return_is_next_open_to_open():
    r = forward_returns(np.array([100.0, 101.0, 102.0, 103.0, 104.0]), 1)
    # Decide at bar 0's close; buy bar 1's open (101), sell bar 2's open (102).
    assert r[0] == pytest.approx((102 / 101 - 1) * 1e4) and np.isnan(r[-2:]).all()
    r2 = forward_returns(np.array([100.0, 101.0, 102.0, 103.0, 104.0]), 2)
    assert r2[0] == pytest.approx((103 / 101 - 1) * 1e4) and np.isnan(r2[2])


def test_spearman_and_t_by_hand():
    x = np.array([1.0, 2.0, 3.0, 4.0, 5.0])
    assert spearman(x, x ** 3) == pytest.approx(1.0) and spearman(x, -x) == pytest.approx(-1.0)
    assert ic_t(0.5, 27) == pytest.approx(0.5 * math.sqrt(25 / 0.75))
    assert required_t(1) == pytest.approx(1.959964, abs=1e-5)
    assert required_t(10) == pytest.approx(2.807034, abs=1e-5)  # Bonferroni: 0.025 / 10 per tail


def test_buckets_use_in_sample_edges():
    edges = bucket_edges(np.array([1.0, 2.0, 3.0, 4.0]), 2)  # median 2.5
    assert edges.tolist() == [2.5]
    assert assign(np.array([0.0, 2.5, 99.0, np.nan]), edges)[:3].tolist() == [0, 1, 1]  # OOS outliers land in the end buckets


def test_round_trip_cost_by_hand():
    cfg = config(commission_per_contract_per_side=3.5, slippage_ticks=1)
    # ES at 5000: commission 2 x 3.5 / (5000 x 50) = 0.28 bp; slippage 2 x 0.25 / 5000 = 1 bp.
    assert round_trip_cost_bps(ES, cfg, 5000.0) == pytest.approx(1.28)
    # BTC at 100,000: 2 x 0.05% = 10 bp; slippage 2 x 0.1 / 100,000 = 0.02 bp.
    assert round_trip_cost_bps(BTC, cfg, 100_000.0) == pytest.approx(10.02)


def random_walk(n=3000, seed=11):
    rng = np.random.default_rng(seed)
    close = 5000 * np.exp(np.cumsum(rng.normal(0, 0.002, n)))
    idx = pd.date_range(utc(2026, 1, 5), periods=n, freq="1h", tz="UTC").as_unit("ns")
    open_ = np.concatenate([[close[0]], close[:-1]])
    return pd.DataFrame({"open": open_, "high": np.maximum(open_, close) * 1.001, "low": np.minimum(open_, close) * 0.999,
                         "close": close, "volume": 100.0}, index=idx)


def test_a_signal_that_knows_the_future_is_found(monkeypatch):
    """Positive control: a 'feature' equal to the next return must be rated promising (on any cost)."""
    def oracle(d):
        nxt = np.full(len(d.open), np.nan)
        nxt[:-2] = d.open[2:] / d.open[1:-1] - 1
        return {"value": nxt}
    monkeypatch.setitem(I.CATALOGUE, "oracle", I.Indicator("oracle", "Oracle (test only)", "Test", (), ("value",), "unbounded", oracle))
    out = analyse(random_walk(), {"kind": "indicator", "id": "oracle"}, ES, config(), horizons=[1, 6])
    h1 = out["horizons"][0]
    assert h1["in_sample"]["ic"] > 0.99 and h1["out_of_sample"]["ic"] > 0.99
    assert h1["verdict"]["level"] == "promising" and out["best_horizon"] == 1
    assert out["horizons"][1]["in_sample"]["ic"] < h1["in_sample"]["ic"]  # the edge decays with the horizon


def test_a_useless_signal_is_called_noise():
    """Negative control: RSI on a pure random walk must not pass after a realistic number of tries."""
    out = analyse(random_walk(seed=3), {"kind": "indicator", "id": "rsi", "params": {"period": 14}}, ES, config(),
                  horizons=[1, 3, 6], trials=20)
    assert all(h["verdict"]["level"] in ("noise", "unstable") for h in out["horizons"])
    assert out["required_t"] == pytest.approx(required_t(20))


def test_non_overlapping_samples_for_long_horizons():
    out = analyse(random_walk(1000), {"kind": "indicator", "id": "rsi"}, ES, config(), horizons=[1, 10])
    one, ten = out["horizons"]
    assert ten["all"]["n_independent"] == pytest.approx(one["all"]["n_independent"] / 10, rel=0.05)


# ---- API --------------------------------------------------------------------------------------
def test_signal_endpoint_on_es(tmp_path):
    c = client_for(tmp_path, wave_bars(1500, start=utc(2026, 1, 5, 15)))
    data = c.post("/api/signal", json={"symbol": "ES", "interval": "5m", "days": 10,
                                       "feature": {"kind": "indicator", "id": "rsi", "params": {"period": 14}},
                                       "horizons": [1, 6], "trials": 3}).json()
    assert data["feature_label"].startswith("RSI") and len(data["horizons"]) == 2
    assert data["horizons"][0]["verdict"]["level"] in ("promising", "too_small", "unstable", "noise")
    assert data["round_trip_cost_bps"] > 0 and data["trials"] == 3
    bad = c.post("/api/signal", json={"symbol": "ES", "interval": "5m", "feature": {"kind": "value", "value": 3}})
    assert bad.status_code == 400
    no_alt = c.post("/api/signal", json={"symbol": "ES", "interval": "5m", "feature": {"kind": "indicator", "id": "alt_funding_8h"}})
    assert no_alt.status_code == 503 and no_alt.json()["error"] == "alt_data_not_configured"


def test_positioning_strategy_and_signal_through_the_api(tmp_path):
    """A builder strategy using funding and the lab on open interest, for BTC, with fake sources."""
    from conftest import FakeAdapter
    now = utc(2026, 11, 12, 9)
    clock = FakeClock(now)
    idx_start = utc(2026, 11, 9)
    bars = wave_bars(int((now - idx_start).total_seconds() // 300), start=idx_start, minutes=5)
    adapter = FakeAdapter({"BTCUSDT": bars})
    adapter.name = "binance"
    adapter.symbol_attribute = "binance_symbol"
    svc = MarketDataService(CONTRACTS, {"binance": adapter}, BarCache(tmp_path / "cache", clock=clock), clock=clock)
    days = {pd.Timestamp(d).date() for d in pd.date_range("2026-11-08", "2026-11-12")}
    alt = AltDataService(tmp_path / "alt", FakePositioning(days), FakeVolatility(), clock=clock)
    c = TestClient(create_app(svc, web_dir=tmp_path / "none", alt_service=alt))
    from tradinglab.builder.spec import empty_definition
    d = empty_definition("Funding fade")
    d["short_entry"]["rules"] = [{"left": {"kind": "indicator", "id": "alt_oi_change", "params": {"period": 12}}, "op": "gt",
                                  "right": {"kind": "value", "value": 0.01}}]
    c.put("/api/builder/strategies", json={"definition": d})
    entry = next(s for s in c.get("/api/strategies").json()["strategies"] if s["name"] == "builder:funding-fade")
    assert entry["needs_alt"] is True
    bt = c.post("/api/backtest", json={"symbol": "BTC", "interval": "5m", "source": "binance", "days": 2,
                                       "strategy": "builder:funding-fade", "params": {}}).json()
    assert bt["metrics"]["trades"] > 0 and bt["lookahead_check"]["passed"] is True
    lab = c.post("/api/signal", json={"symbol": "BTC", "interval": "5m", "source": "binance", "days": 2,
                                      "feature": {"kind": "indicator", "id": "alt_oi_change", "params": {"period": 12}},
                                      "horizons": [1, 12]}).json()
    assert lab["feature_coverage_pct"] > 90 and len(lab["horizons"]) == 2


def test_a_funding_signal_loads_only_funding(tmp_path):
    from conftest import FakeAdapter
    now = utc(2026, 11, 12, 9)
    clock = FakeClock(now)
    start = utc(2026, 9, 1)
    bars = wave_bars(int((now - start).total_seconds() // 3600), start=start, minutes=60)
    adapter = FakeAdapter({"BTCUSDT": bars}); adapter.name = "binance"; adapter.symbol_attribute = "binance_symbol"
    svc = MarketDataService(CONTRACTS, {"binance": adapter}, BarCache(tmp_path / "cache", clock=clock), clock=clock)
    positioning = FakePositioning(set())
    alt = AltDataService(tmp_path / "alt", positioning, FakeVolatility(), clock=clock)
    c = TestClient(create_app(svc, web_dir=tmp_path / "none", alt_service=alt))
    out = c.post("/api/signal", json={"symbol": "BTC", "interval": "1h", "source": "binance", "days": 60,
                                      "feature": {"kind": "indicator", "id": "alt_funding_8h"}, "horizons": [8]})
    assert out.status_code == 200, out.json()
    assert not [call for call in positioning.calls if call[0].startswith("metrics")]  # no metrics downloads
    assert any(call[0].startswith("funding") for call in positioning.calls)


def test_t_has_the_sign_of_the_ic():
    out = analyse(random_walk(2000, seed=8), {"kind": "indicator", "id": "rsi"}, ES, config(), horizons=[1, 24, 72])
    for h in out["horizons"]:
        for part in ("in_sample", "out_of_sample", "all"):
            ic, t = h[part]["ic"], h[part]["t_stat"]
            if ic and t:
                assert (ic > 0) == (t > 0), (h["horizon"], part, ic, t)  # F-052


def test_perpetuals_get_no_roll_warning(tmp_path):
    from tradinglab.api.backtest_routes import _warnings
    from types import SimpleNamespace
    bars = random_walk(100)
    data = SimpleNamespace(warnings=[], observed_rolls=[], back_adjusted=False)
    assert not any("roll" in w for w in _warnings(data, bars, BTC, "1h"))  # F-051
    assert any("roll" in w for w in _warnings(data, bars, ES, "1h"))
