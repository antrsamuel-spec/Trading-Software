"""Phase 4: gamma estimates. Formulas checked against hand calculations; no network."""
import math

import numpy as np
import pandas as pd
import pytest
from fastapi.testclient import TestClient

from conftest import FakeClock, utc
from tradinglab.api.app import create_app
from tradinglab.contracts import load_contracts
from tradinglab.data.cache import BarCache
from tradinglab.data.service import MarketDataService
from tradinglab.options.deribit import DeribitOptions
from tradinglab.options.gamma import bs_gamma, gamma_levels, gex


def test_black_scholes_gamma_by_hand():
    # S=100, K=100, vol 20%, T=1 year: d1 = 0.5*0.04/0.2 = 0.1; gamma = pdf(0.1) / (100*0.2).
    expected = math.exp(-0.5 * 0.01) / math.sqrt(2 * math.pi) / 20.0
    assert bs_gamma(100.0, 100.0, 0.2, 1.0) == pytest.approx(expected)
    assert expected == pytest.approx(0.019848, rel=1e-4)


def test_expired_or_zero_vol_options_have_no_gamma():
    assert bs_gamma(100.0, 100.0, 0.2, 0.0) == 0.0
    assert bs_gamma(100.0, 100.0, 0.0, 1.0) == 0.0


def chain(rows):
    """rows: (strike, type, iv, years, open_interest)."""
    frame = pd.DataFrame(rows, columns=["strike", "type", "iv", "years", "open_interest"])
    frame["contract_size"] = 1.0
    frame["expiry"] = "2026-12-25"
    return frame


def test_gex_units_and_sign_by_hand():
    c = chain([(100.0, "call", 0.2, 1.0, 10.0), (100.0, "put", 0.2, 1.0, 4.0)])
    gamma = bs_gamma(100.0, 100.0, 0.2, 1.0)
    # gamma x OI x size x S^2 x 1%: calls +, puts -.
    assert gex(c, 100.0).tolist() == pytest.approx([gamma * 10 * 100 * 100 * 0.01, -gamma * 4 * 100 * 100 * 0.01])


def test_levels_walls_and_zero_gamma():
    # Big put open interest below the price, big call open interest above it.
    c = chain([(90.0, "put", 0.3, 0.1, 500.0), (95.0, "put", 0.3, 0.1, 100.0),
               (105.0, "call", 0.3, 0.1, 100.0), (110.0, "call", 0.3, 0.1, 400.0)])
    levels = gamma_levels(c, 100.0)
    assert levels.put_wall == 90.0 and levels.call_wall == 110.0
    assert levels.zero_gamma is not None and 90.0 < levels.zero_gamma < 110.0
    # At the zero-gamma price, total GEX is (close to) zero.
    assert abs(gex(c, levels.zero_gamma).sum()) < 0.02 * np.abs(gex(c, levels.zero_gamma)).sum()
    assert levels.options_used == 4 and levels.expiries == ["2026-12-25"]


def test_no_crossing_means_no_zero_gamma():
    levels = gamma_levels(chain([(100.0, "call", 0.3, 0.1, 50.0)]), 100.0)
    assert levels.zero_gamma is None and levels.total_gex > 0 and levels.put_wall is None


def test_empty_open_interest_is_ignored():
    levels = gamma_levels(chain([(100.0, "call", 0.3, 0.1, 0.0)]), 100.0)
    assert levels.options_used == 0 and levels.total_gex == 0.0


def fake_deribit():
    instruments = {"result": [
        {"instrument_name": "BTC-X-90000-P", "strike": 90000.0, "option_type": "put", "expiration_timestamp": 1_800_000_000_000, "contract_size": 1.0},
        {"instrument_name": "BTC-X-110000-C", "strike": 110000.0, "option_type": "call", "expiration_timestamp": 1_800_000_000_000, "contract_size": 1.0},
    ]}
    summary = {"result": [
        {"instrument_name": "BTC-X-90000-P", "open_interest": 1000.0, "mark_iv": 55.0, "underlying_price": 100000.0, "creation_timestamp": 1_794_000_000_000},
        {"instrument_name": "BTC-X-110000-C", "open_interest": 800.0, "mark_iv": 50.0, "underlying_price": 100000.0, "creation_timestamp": 1_794_000_000_000},
    ]}
    calls = []

    def getter(url):
        calls.append(url)
        return instruments if "get_instruments" in url else summary

    return DeribitOptions(getter=getter, clock=lambda: 0.0), calls


def test_deribit_snapshot_is_parsed_and_cached():
    source, calls = fake_deribit()
    snap = source.snapshot("BTC")
    assert snap.spot == 100000.0 and len(snap.chain) == 2
    assert snap.chain["iv"].tolist() == [0.55, 0.50]
    assert snap.chain["years"].iloc[0] == pytest.approx(6_000_000 / (365 * 24 * 3600))
    source.snapshot("BTC")
    assert len(calls) == 2  # second call served from the one-minute cache


def client(tmp_path, now=utc(2026, 11, 5, 21)):
    clock = FakeClock(now)
    svc = MarketDataService(load_contracts(), {}, BarCache(tmp_path, clock=clock), clock=clock)
    source, _ = fake_deribit()
    return TestClient(create_app(svc, web_dir=tmp_path / "none", options_source=source))


def test_gamma_endpoint_labels_everything_an_estimate(tmp_path):
    data = client(tmp_path).get("/api/gamma", params={"symbol": "BTC"}).json()
    assert data["estimate"] is True and data["label"] == "ESTIMATE"
    assert data["assumptions"][0].startswith("ESTIMATE")
    assert data["put_wall"] == 90000.0 and data["call_wall"] == 110000.0
    assert data["freshness"]["status"] in {"fresh", "stale"}


def test_gamma_for_es_says_options_data_not_configured(tmp_path):
    response = client(tmp_path).get("/api/gamma", params={"symbol": "ES"})
    assert response.status_code == 503 and response.json()["error"] == "options_data_not_configured"


def test_perpetual_continuity_label_does_not_mention_yahoo(tmp_path):
    from tradinglab.data.service import CONTINUITY_PERPETUAL
    assert "Yahoo" not in CONTINUITY_PERPETUAL and "no rolls" in CONTINUITY_PERPETUAL


# ---- hourly snapshot recorder (D-061) -------------------------------------------------
def test_recorder_saves_one_file_per_hour_and_never_rewrites(tmp_path):
    from tradinglab.options.recorder import load_snapshots, record_once, summary
    source, calls = fake_deribit()
    first = record_once(source, tmp_path, utc(2026, 11, 11, 14, 5), currencies=("BTC",))
    assert [p.name for p in first] == ["14.parquet"] and first[0].parent.name == "date=2026-11-11"
    assert record_once(source, tmp_path, utc(2026, 11, 11, 14, 59), currencies=("BTC",)) == []
    record_once(source, tmp_path, utc(2026, 11, 11, 15, 0), currencies=("BTC",))
    s = summary(tmp_path, "BTC")
    assert (s.snapshots, s.first, s.last) == (2, "2026-11-11T14:00Z", "2026-11-11T15:00Z")
    frame = load_snapshots(tmp_path, "BTC")
    assert len(frame) == 4 and frame["open_interest"].tolist() == [1000.0, 800.0, 1000.0, 800.0]
    assert frame["spot"].iloc[0] == 100000.0 and frame["hour"].iloc[-1] == pd.Timestamp("2026-11-11T15:00Z")
    assert not list(tmp_path.rglob("*.tmp"))


def test_tests_never_start_the_recorder_and_endpoint_reports_it(tmp_path):
    data = client(tmp_path).get("/api/gamma", params={"symbol": "BTC"}).json()
    assert data["recording"]["active"] is False and data["recording"]["snapshots"] >= 0
