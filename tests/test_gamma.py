"""Phase 4: gamma estimates. Formulas checked against hand calculations; no network."""
import json
import math
from pathlib import Path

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
from tradinglab.options.gamma import bs_gamma, gamma_levels, gex, zero_gamma_level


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


def test_each_expiry_is_priced_on_its_own_future():
    """OBRIUM item 1: the price is the index; an option's gamma is taken at index x (its future / index)."""
    plain = chain([(100.0, "call", 0.6, 0.5, 10.0)])
    above = plain.assign(basis=1.03)
    assert gex(above, 100.0).tolist() == pytest.approx(gex(plain, 103.0).tolist())


def test_the_price_of_a_snapshot_is_deribits_index():
    def get(url):
        if "get_instruments" in url:
            return {"result": [{"instrument_name": n, "strike": 100000.0, "option_type": "call", "expiration_timestamp": 1_800_000_000_000, "contract_size": 1.0}
                               for n in ("BTC-A", "BTC-B", "BTC-C")]}
        return {"result": [{"instrument_name": n, "open_interest": 1.0, "mark_iv": 50.0, "underlying_price": f, "estimated_delivery_price": 100000.0,
                            "creation_timestamp": 1_794_000_000_000} for n, f in (("BTC-A", 100500.0), ("BTC-B", 103000.0), ("BTC-C", 103000.0))]}

    snap = DeribitOptions(getter=get).snapshot("BTC")
    assert snap.spot == 100000.0
    assert snap.chain["basis"].tolist() == pytest.approx([1.005, 1.03, 1.03])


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


def test_the_nearest_of_two_crossings_counts():
    # Puts that end within the hour dig a narrow trench around 100: the sum changes its sign on both sides of the price (F-107).
    c = chain([(100.0, "put", 0.5, 1 / 8760, 100.0), (98.0, "call", 0.5, 900 / 8760, 700.0), (103.0, "call", 0.5, 900 / 8760, 700.0)])
    c["gex"] = 0.0
    for spot in np.linspace(99.68, 100.32, 17):
        got, profile = zero_gamma_level(c, float(spot))
        zeros = [a["price"] - a["total_gex"] * (b["price"] - a["price"]) / (b["total_gex"] - a["total_gex"]) for a, b in zip(profile, profile[1:]) if a["total_gex"] * b["total_gex"] < 0]
        assert len(zeros) == 2 and zeros[0] < spot < zeros[1]
        assert got == pytest.approx(min(zeros, key=lambda z: abs(z - spot)))


def test_empty_open_interest_is_ignored():
    levels = gamma_levels(chain([(100.0, "call", 0.3, 0.1, 0.0)]), 100.0)
    assert levels.options_used == 0 and levels.total_gex == 0.0


def fake_deribit():
    instruments = {"result": [
        {"instrument_name": "BTC-X-90000-P", "strike": 90000.0, "option_type": "put", "expiration_timestamp": 1_800_000_000_000, "contract_size": 1.0},
        {"instrument_name": "BTC-X-110000-C", "strike": 110000.0, "option_type": "call", "expiration_timestamp": 1_800_000_000_000, "contract_size": 1.0},
    ]}
    summary = {"result": [
        {"instrument_name": "BTC-X-90000-P", "open_interest": 1000.0, "mark_iv": 55.0, "underlying_price": 100000.0, "estimated_delivery_price": 100000.0, "creation_timestamp": 1_794_000_000_000},
        {"instrument_name": "BTC-X-110000-C", "open_interest": 800.0, "mark_iv": 50.0, "underlying_price": 100000.0, "estimated_delivery_price": 100000.0, "creation_timestamp": 1_794_000_000_000},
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


def test_recorded_hours_are_served_for_the_options_screens(tmp_path):
    from tradinglab.options.recorder import record_once
    web, source = client(tmp_path), fake_deribit()[0]
    root = web.app.state.gamma_root = tmp_path / "record"
    record_once(source, root, utc(2026, 11, 11, 14, 5), currencies=("BTC",))
    record_once(source, root, utc(2026, 11, 12, 3, 0), currencies=("BTC",))
    assert web.get("/feeds/option-books/BTC.json").json() == {"coin": "BTC", "times": [1794405600000, 1794452400000]}
    day = web.get("/feeds/option-books/BTC/2026-11-11.json").json()
    assert [b["time"] for b in day["books"]] == [1_794_000_000_000] and day["books"][0]["price"] == 100000.0
    # strike, call or put, volatility, expiry, open interest, future / index
    assert day["books"][0]["options"] == [[90000.0, 0, 0.55, 1_800_000_000_000, 1000.0, 1.0], [110000.0, 1, 0.5, 1_800_000_000_000, 800.0, 1.0]]
    assert web.get("/feeds/option-books/BTC/2026-11-13.json").json()["books"] == []
    assert web.get("/feeds/option-books/SOL.json").status_code == 404
    assert web.get("/feeds/option-books/BTC/yesterday.json").status_code == 404


def test_the_browser_and_the_engine_share_one_definition():
    """frontend/src/options/exposure.ts is tested against the same file (D-144)."""
    golden = json.loads((Path(__file__).parents[1] / "frontend" / "src" / "options" / "gammaGolden.json").read_text(encoding="utf-8"))
    rows, expected = golden["options"], golden["expected"]
    frame = pd.DataFrame({"strike": [float(o["strike"]) for o in rows], "type": ["call" if o["call"] else "put" for o in rows], "iv": [o["iv"] for o in rows],
                          "years": [(o["expiry"] - golden["now"]) / (365 * 86400_000) for o in rows], "open_interest": [o["open"] for o in rows],
                          "basis": [o["basis"] for o in rows], "contract_size": 1.0, "expiry": [str(o["expiry"]) for o in rows]})
    got = gamma_levels(frame, golden["price"])
    assert got.total_gex == pytest.approx(expected["total"]) and got.zero_gamma == pytest.approx(expected["flip"])
    assert (got.call_wall, got.put_wall) == (expected["call_wall"], expected["put_wall"])
    assert [r["net_gex"] for r in got.by_strike] == pytest.approx([r["net"] for r in expected["by_strike"]])


def test_a_refusal_by_deribit_is_not_blamed_on_the_connection(monkeypatch):
    """F-123: Deribit switched a method off for a while and said so; the message must pass that on."""
    import io
    import urllib.error
    import urllib.request

    from tradinglab.data.errors import ProviderError
    from tradinglab.options.deribit import _get

    def refuse(body):
        def open_(request, timeout):
            raise urllib.error.HTTPError(request.full_url, 400, "Bad Request", {}, io.BytesIO(body))
        return open_

    monkeypatch.setattr(urllib.request, "urlopen", refuse(b'{"error": {"code": 13025, "message": "method_switched_off_by_admin"}}'))
    with pytest.raises(ProviderError, match=r"does not give this data.*400: method_switched_off_by_admin"):
        _get("https://www.deribit.com/api/v2/public/anything")
    monkeypatch.setattr(urllib.request, "urlopen", refuse(b"<html>"))
    with pytest.raises(ProviderError, match=r"error 400\). Try again later"):
        _get("https://www.deribit.com/api/v2/public/anything")
