"""Provisional bars, gap report, Yahoo per-contract source, observed rolls, lookback options."""
from datetime import timedelta

import numpy as np
import pandas as pd
import pytest
from fastapi.testclient import TestClient

from conftest import FakeAdapter, FakeClock, make_bars, utc
from tradinglab.api.app import LOOKBACK_OPTIONS, create_app
from tradinglab.contracts import load_contracts, load_observed_rolls
from tradinglab.data.adapters.yfinance_adapter import YFinanceAdapter, YFinanceContractAdapter
from tradinglab.data.cache import BarCache
from tradinglab.data.service import MarketDataService, build_provisional
from tradinglab.quality import gap_report

NOW = utc(2026, 1, 14, 18, 50)  # Wednesday, 12:50 CT


def service_with(tmp_path, data, now=NOW, continuous=True, name="yfinance", observed=None):
    adapter = FakeAdapter(data, continuous=continuous)
    adapter.name = name
    clock = FakeClock(now)
    svc = MarketDataService(load_contracts(), {name: adapter}, BarCache(tmp_path, clock=clock),
                            clock=clock, observed_rolls=observed)
    return svc, adapter


# ---- provisional bars ----------------------------------------------------------
def test_build_provisional_matches_hand_calculation():
    fine = make_bars(utc(2026, 1, 14, 18, 0), 6, minutes=5, price=100.0, step=1.0)
    out = build_provisional(fine, "1h", pd.Timestamp(utc(2026, 1, 14, 18, 0)))
    assert len(out) == 1
    assert out.index[0] == pd.Timestamp(utc(2026, 1, 14, 18, 0))
    assert out["open"].iloc[0] == fine["open"].iloc[0]
    assert out["high"].iloc[0] == fine["high"].max()
    assert out["low"].iloc[0] == fine["low"].min()
    assert out["close"].iloc[0] == fine["close"].iloc[-1]
    assert out["volume"].iloc[0] == 60


def test_build_provisional_ignores_bars_before_the_cutoff():
    fine = make_bars(utc(2026, 1, 14, 17, 30), 12, minutes=5, price=100.0, step=1.0)
    cutoff = pd.Timestamp(utc(2026, 1, 14, 18, 0))
    out = build_provisional(fine, "1h", cutoff)
    assert out.index.tolist() == [cutoff]
    assert out["open"].iloc[0] == fine.loc[cutoff, "open"]
    assert out["volume"].iloc[0] == 60  # six 5m bars of volume 10, not twelve


def test_provisional_bar_only_when_requested_and_never_in_main_bars(tmp_path):
    hourly = make_bars(utc(2026, 1, 13), 42, minutes=60)        # through 17:00-18:00 on the 14th
    five = make_bars(utc(2026, 1, 14, 12), 82, minutes=5)       # through 18:45-18:50
    svc, _ = service_with(tmp_path, {"ES=F": hourly})
    # The fake serves one frame per symbol, so route 5m requests to the 5m frame.
    original = svc.adapters["yfinance"].fetch_bars
    svc.adapters["yfinance"].fetch_bars = lambda s, i, a, b: (
        five[(five.index >= pd.Timestamp(a)) & (five.index < pd.Timestamp(b))] if i == "5m" else original(s, i, a, b))

    plain = svc.get_bars("ES", "1h", "yfinance", utc(2026, 1, 13), NOW)
    assert plain.provisional is None
    assert plain.as_of == utc(2026, 1, 14, 18, 0)

    with_partial = svc.get_bars("ES", "1h", "yfinance", utc(2026, 1, 13), NOW, include_provisional=True)
    assert with_partial.bars.index[-1] == pd.Timestamp(utc(2026, 1, 14, 17))  # unchanged
    assert with_partial.provisional.index.tolist() == [pd.Timestamp(utc(2026, 1, 14, 18))]
    assert with_partial.as_of == utc(2026, 1, 14, 18, 50)  # end of newest 5m bar


def test_api_marks_provisional_bars(tmp_path):
    hourly = make_bars(utc(2026, 1, 13), 42, minutes=60)
    five = make_bars(utc(2026, 1, 14, 12), 82, minutes=5)
    svc, adapter = service_with(tmp_path, {"ES=F": hourly})
    original = adapter.fetch_bars
    adapter.fetch_bars = lambda s, i, a, b: (
        five[(five.index >= pd.Timestamp(a)) & (five.index < pd.Timestamp(b))] if i == "5m" else original(s, i, a, b))
    client = TestClient(create_app(svc))
    bars = client.get("/api/bars", params={"interval": "1h", "days": 2, "provisional": "true"}).json()["bars"]
    assert [b["provisional"] for b in bars[-2:]] == [False, True]
    plain = client.get("/api/bars", params={"interval": "1h", "days": 2}).json()["bars"]
    assert not any(b["provisional"] for b in plain)


# ---- gap report ------------------------------------------------------------------
def test_gap_report_counts_missing_bars(es):
    # Wednesday 14:30-15:30 UTC is RTH: twelve 5-minute bars expected.
    full = make_bars(utc(2026, 1, 14, 14, 30), 12)
    holed = full.drop(index=full.index[[3, 4, 5]])
    report = gap_report(holed, "5m", es.session)
    assert report.expected == 12
    assert report.missing == 3
    assert report.largest_gap_bars == 3
    assert report.largest_gap_start == full.index[3].isoformat()
    assert report.present_pct == 75.0


def test_gap_report_ignores_closed_time(es):
    # Thursday 2026-01-15 21:00 to 23:30 UTC spans the 16:00-17:00 CT halt (22:00-23:00 UTC).
    index = pd.date_range(utc(2026, 1, 15, 21), utc(2026, 1, 15, 23, 30), freq="5min", tz="UTC").as_unit("ns")
    open_only = index[(index < pd.Timestamp(utc(2026, 1, 15, 22))) | (index >= pd.Timestamp(utc(2026, 1, 15, 23)))]
    bars = pd.DataFrame({"open": 1.0, "high": 1.0, "low": 1.0, "close": 1.0, "volume": 1}, index=open_only)
    report = gap_report(bars, "5m", es.session)
    assert report.missing == 0 and report.unexpected == 0


def test_gap_report_flags_bars_in_closed_time(es):
    bars = make_bars(utc(2026, 1, 15, 21, 50), 4)  # 21:50 .. 22:05, last two in the halt
    assert gap_report(bars, "5m", es.session).unexpected == 2


# ---- Yahoo per-contract source ---------------------------------------------------
def test_contract_adapter_maps_codes_to_yahoo_tickers():
    calls = []

    def fake(**kwargs):
        calls.append(kwargs["tickers"])
        return pd.DataFrame()

    adapter = YFinanceContractAdapter({"ES": ".CME", "YM": ".CBT"}, downloader=fake, clock=FakeClock(NOW))
    adapter.fetch_bars("ESZ26", "1h", NOW - timedelta(days=2), NOW)
    adapter.fetch_bars("YMH27", "1h", NOW - timedelta(days=2), NOW)
    assert calls == ["ESZ26.CME", "YMH27.CBT"]
    assert adapter.provides_continuous is False


def test_contract_adapter_treats_expired_contract_as_empty_not_error():
    adapter = YFinanceContractAdapter({"ES": ".CME"}, downloader=lambda **_: pd.DataFrame(), clock=FakeClock(NOW))
    assert adapter.fetch_bars("ESU26", "1m", NOW - timedelta(days=7), NOW).empty


def test_continuous_series_starts_at_first_contract_with_data(tmp_path):
    now = utc(2026, 11, 9, 18)
    index = pd.date_range(utc(2026, 9, 1), now, freq="1h", tz="UTC", inclusive="left", name="ts").as_unit("ns")
    z26 = pd.DataFrame({"open": 7000.0, "high": 7000.0, "low": 7000.0, "close": 7000.0,
                        "volume": np.full(len(index), 3, dtype="int64")}, index=index)
    svc, _ = service_with(tmp_path, {"ESZ26": z26}, now=now, continuous=False, name="yfinance-contracts")
    result = svc.get_bars("ES", "1h", "yfinance-contracts", utc(2026, 8, 1), now)
    assert result.bars.index[0] >= pd.Timestamp(utc(2026, 9, 13, 22))
    assert "ESU26" in result.warnings[0]
    assert result.back_adjusted


# ---- observed Yahoo rolls ---------------------------------------------------------
def test_observed_rolls_config_loads():
    rolls = load_observed_rolls()
    es = [r for r in rolls if r.provider_symbol == "ES=F"]
    assert es and es[0].first_bar_utc == utc(2026, 9, 14, 15)
    assert es[0].evidence


def test_observed_roll_returned_only_when_in_range(tmp_path):
    data = {"ES=F": make_bars(utc(2026, 9, 10), 24 * 8, minutes=60)}
    svc, _ = service_with(tmp_path, data, now=utc(2026, 9, 18), observed=load_observed_rolls())
    inside = svc.get_bars("ES", "1h", "yfinance", utc(2026, 9, 10), utc(2026, 9, 18))
    outside = svc.get_bars("ES", "1h", "yfinance", utc(2026, 9, 15), utc(2026, 9, 18))
    assert len(inside.observed_rolls) == 1
    assert outside.observed_rolls == []


# ---- lookback options -------------------------------------------------------------
@pytest.mark.parametrize("interval", list(LOOKBACK_OPTIONS))
def test_lookback_options_respect_yahoo_limits(interval):
    from tradinglab.data.resample import DERIVED
    base = DERIVED.get(interval, interval)
    lead = 2 if interval == "1d" else (1 if interval in DERIVED else 0)  # derived bars need history before the window
    assert max(LOOKBACK_OPTIONS[interval]) + lead <= YFinanceAdapter.MAX_AGE[base].days
