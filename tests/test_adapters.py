"""Adapters against stand-ins for the provider clients. Nothing here uses the network."""
from datetime import timedelta
from types import SimpleNamespace

import pandas as pd
import pytest

from conftest import FakeClock, make_bars, utc
from tradinglab.data.adapters.databento_adapter import API_KEY_ENV, DATASET, DatabentoAdapter
from tradinglab.data.adapters.yfinance_adapter import YFinanceAdapter
from tradinglab.data.errors import (CostLimitExceeded, DataLimitExceeded, MissingApiKey,
                                    ProviderError, UnsupportedInterval)

NOW = utc(2026, 11, 9, 20, 0)


def yahoo_frame(bars: pd.DataFrame, multi_index=True) -> pd.DataFrame:
    """The shape yfinance 1.8.0 produced in the live probe."""
    frame = pd.DataFrame({
        "Adj Close": bars["close"], "Close": bars["close"], "High": bars["high"],
        "Low": bars["low"], "Open": bars["open"], "Volume": bars["volume"],
    })
    frame.index = bars.index.tz_convert("America/New_York").as_unit("us")
    frame.index.name = "Datetime"
    if multi_index:
        frame.columns = pd.MultiIndex.from_product([frame.columns, ["ES=F"]], names=["Price", "Ticker"])
    return frame


class FakeYahoo:
    def __init__(self, bars=None, multi_index=False, raises=None):
        self.bars = bars
        self.multi_index = multi_index
        self.raises = raises
        self.calls = []

    def __call__(self, **kwargs):
        self.calls.append(kwargs)
        if self.raises:
            raise self.raises
        if self.bars is None:
            return pd.DataFrame()
        window = self.bars[(self.bars.index >= pd.Timestamp(kwargs["start"]))
                           & (self.bars.index < pd.Timestamp(kwargs["end"]))]
        return yahoo_frame(window, self.multi_index) if not window.empty else pd.DataFrame()


def yf_adapter(fake) -> YFinanceAdapter:
    return YFinanceAdapter(downloader=fake, clock=FakeClock(NOW))


@pytest.mark.parametrize("multi_index", [True, False])
def test_yfinance_normalizes_to_canonical_utc(multi_index):
    start = NOW - timedelta(days=2)
    bars = make_bars(start, 12)
    out = yf_adapter(FakeYahoo(bars, multi_index)).fetch_bars("ES=F", "5m", start, NOW)
    assert list(out.columns) == ["open", "high", "low", "close", "volume"]
    assert str(out.index.tz) == "UTC"
    assert out.index[0] == pd.Timestamp(start)
    assert out["close"].tolist() == bars["close"].tolist()


def test_yfinance_requests_unadjusted_prices():
    fake = FakeYahoo(make_bars(NOW - timedelta(days=1), 3))
    yf_adapter(fake).fetch_bars("ES=F", "5m", NOW - timedelta(days=1), NOW)
    assert fake.calls[0]["auto_adjust"] is False


@pytest.mark.parametrize("interval,days", [("1m", 30), ("5m", 60), ("15m", 60), ("1h", 730)])
def test_yfinance_refuses_requests_past_history_limit(interval, days):
    fake = FakeYahoo(make_bars(NOW - timedelta(days=days), 3))
    with pytest.raises(DataLimitExceeded, match=f"{interval} bars only for the last"):
        yf_adapter(fake).fetch_bars("ES=F", interval, NOW - timedelta(days=days), NOW)
    assert not fake.calls


@pytest.mark.parametrize("interval,days", [("1m", 29), ("5m", 59), ("15m", 59), ("1h", 729)])
def test_yfinance_allows_requests_at_history_limit(interval, days):
    start = NOW - timedelta(days=days)
    minutes = {"1m": 1, "5m": 5, "15m": 15, "1h": 60}[interval]
    frames = [make_bars(start + timedelta(days=n), 3, minutes=minutes) for n in range(days)]
    fake = FakeYahoo(pd.concat(frames))
    assert not yf_adapter(fake).fetch_bars("ES=F", interval, start, NOW).empty


def test_yfinance_1m_is_split_into_requests_of_at_most_seven_days():
    start = NOW - timedelta(days=20)
    frames = [make_bars(start + timedelta(days=n), 5, minutes=1) for n in range(20)]
    fake = FakeYahoo(pd.concat(frames))
    out = yf_adapter(fake).fetch_bars("ES=F", "1m", start, NOW)
    assert len(fake.calls) == 3
    assert all(call["end"] - call["start"] <= timedelta(days=7) for call in fake.calls)
    assert len(out) == 100
    assert out.index.is_unique


def test_yfinance_full_week_chunk_empty_is_an_error_not_a_gap():
    with pytest.raises(ProviderError, match="no 1m bars"):
        yf_adapter(FakeYahoo(None)).fetch_bars("ES=F", "1m", NOW - timedelta(days=7), NOW)


def test_yfinance_short_empty_range_is_just_empty():
    out = yf_adapter(FakeYahoo(None)).fetch_bars("ES=F", "5m", NOW - timedelta(days=1), NOW)
    assert out.empty


def test_yfinance_wraps_provider_exceptions():
    with pytest.raises(ProviderError, match="connection reset"):
        yf_adapter(FakeYahoo(raises=RuntimeError("connection reset"))).fetch_bars(
            "ES=F", "5m", NOW - timedelta(days=1), NOW)


def test_yfinance_rejects_unknown_interval():
    with pytest.raises(UnsupportedInterval):
        yf_adapter(FakeYahoo()).fetch_bars("ES=F", "2m", NOW - timedelta(days=1), NOW)


class FakeDatabento:
    """Same call shape as databento 0.90.0 (signatures read from the installed package)."""

    def __init__(self, frame=None, cost=0.01, available_end=None):
        self.frame = frame
        self.cost = cost
        self.available_end = available_end or NOW
        self.requests = []
        self.metadata = SimpleNamespace(get_cost=self._get_cost, get_dataset_range=self._get_range)
        self.timeseries = SimpleNamespace(get_range=self._get_range_data)

    def _get_cost(self, **kwargs):
        return self.cost

    def _get_range(self, dataset):
        assert dataset == DATASET
        return {"start": "2010-06-06", "end": self.available_end.isoformat(), "schema": {}}

    def _get_range_data(self, **kwargs):
        self.requests.append(kwargs)
        frame = self.frame
        window = frame[(frame.index >= kwargs["start"]) & (frame.index < kwargs["end"])]
        out = window.assign(rtype=33, publisher_id=1, instrument_id=9, symbol=kwargs["symbols"][0])
        out.index.name = "ts_event"
        return SimpleNamespace(to_df=lambda: out)


def test_databento_missing_key_gives_actionable_message(monkeypatch):
    monkeypatch.delenv(API_KEY_ENV, raising=False)
    adapter = DatabentoAdapter()
    with pytest.raises(MissingApiKey, match=API_KEY_ENV):
        adapter.fetch_bars("ESZ26", "1m", NOW - timedelta(days=1), NOW)
    assert API_KEY_ENV in adapter.availability_problem()


def test_databento_uses_contract_raw_symbol_and_schema():
    start = NOW - timedelta(hours=2)
    client = FakeDatabento(make_bars(start, 60, minutes=1))
    out = DatabentoAdapter(client=client).fetch_bars("ESZ26", "1m", start, NOW)
    request = client.requests[0]
    assert request["symbols"] == ["ESZ6"]
    assert request["schema"] == "ohlcv-1m"
    assert request["dataset"] == "GLBX.MDP3"
    assert len(out) == 60


def test_databento_1h_uses_native_hourly_schema():
    start = NOW - timedelta(hours=6)
    client = FakeDatabento(make_bars(start, 5, minutes=60))
    DatabentoAdapter(client=client).fetch_bars("ESZ26", "1h", start, NOW)
    assert client.requests[0]["schema"] == "ohlcv-1h"


def test_databento_resample_matches_hand_calculation():
    start = utc(2026, 11, 9, 12, 0)
    bars = make_bars(start, 10, minutes=1, price=100.0, step=1.0)
    client = FakeDatabento(bars, available_end=start + timedelta(minutes=10))
    out = DatabentoAdapter(client=client).fetch_bars("ESZ26", "5m", start, start + timedelta(minutes=10))
    assert len(out) == 2
    first_five = bars.iloc[:5]
    assert out["open"].iloc[0] == first_five["open"].iloc[0]
    assert out["high"].iloc[0] == first_five["high"].max()
    assert out["low"].iloc[0] == first_five["low"].min()
    assert out["close"].iloc[0] == first_five["close"].iloc[-1]
    assert out["volume"].iloc[0] == 50


def test_databento_drops_bucket_cut_off_by_available_end():
    start = utc(2026, 11, 9, 12, 0)
    bars = make_bars(start, 8, minutes=1)
    client = FakeDatabento(bars, available_end=start + timedelta(minutes=8))
    out = DatabentoAdapter(client=client).fetch_bars("ESZ26", "5m", start, start + timedelta(hours=1))
    assert out.index.tolist() == [pd.Timestamp(start)]


def test_databento_cost_guard_blocks_download():
    start = NOW - timedelta(hours=1)
    client = FakeDatabento(make_bars(start, 10, minutes=1), cost=5.0)
    with pytest.raises(CostLimitExceeded, match=r"\$5\.00"):
        DatabentoAdapter(client=client, max_cost_usd=1.0).fetch_bars("ESZ26", "1m", start, NOW)
    assert not client.requests


def test_databento_clamps_end_to_available_range():
    start = NOW - timedelta(hours=2)
    limit = NOW - timedelta(hours=1)
    client = FakeDatabento(make_bars(start, 120, minutes=1), available_end=limit)
    DatabentoAdapter(client=client).fetch_bars("ESZ26", "1m", start, NOW)
    assert client.requests[0]["end"] == pd.Timestamp(limit)


def test_databento_wraps_client_errors():
    start = NOW - timedelta(hours=1)
    client = FakeDatabento(make_bars(start, 10, minutes=1))
    client.timeseries.get_range = lambda **_: (_ for _ in ()).throw(RuntimeError("401 auth"))
    with pytest.raises(ProviderError, match="401 auth"):
        DatabentoAdapter(client=client).fetch_bars("ESZ26", "1m", start, NOW)
