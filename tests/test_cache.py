from datetime import timedelta

import pandas as pd
import pyarrow.parquet as pq
import pytest

from conftest import FakeAdapter, FakeClock, make_bars, utc
from tradinglab.data.cache import FINALITY_MARGIN, BarCache
from tradinglab.data.errors import DataLimitExceeded, ProviderError

SYMBOL = "ES=F"
# A Tuesday through Thursday well inside normal market hours.
DAY1 = utc(2026, 1, 13)
DAY2 = utc(2026, 1, 14)
DAY3 = utc(2026, 1, 15)


def full_days(*starts):
    return pd.concat([make_bars(s, 288) for s in starts])


@pytest.fixture
def clock():
    return FakeClock(DAY3 + FINALITY_MARGIN + timedelta(days=1))


@pytest.fixture
def cache(tmp_path, clock):
    return BarCache(tmp_path, clock=clock)


def test_partition_layout_is_by_symbol_and_date(cache, tmp_path):
    adapter = FakeAdapter({SYMBOL: full_days(DAY1)})
    cache.get_bars(adapter, SYMBOL, "5m", DAY1, DAY1 + timedelta(days=1))
    expected = tmp_path / "source=fake" / "symbol=ES_F" / "interval=5m" / "date=2026-01-13.parquet"
    assert expected.exists()


def test_timestamps_stored_in_utc(cache, tmp_path):
    adapter = FakeAdapter({SYMBOL: full_days(DAY1)})
    cache.get_bars(adapter, SYMBOL, "5m", DAY1, DAY1 + timedelta(days=1))
    file = next(tmp_path.rglob("*.parquet"))
    assert str(pq.read_schema(file).field("ts").type) == "timestamp[ns, tz=UTC]"


def test_rerequest_hits_cache_with_zero_provider_calls(cache):
    adapter = FakeAdapter({SYMBOL: full_days(DAY1, DAY2)})
    first = cache.get_bars(adapter, SYMBOL, "5m", DAY1, DAY3)
    assert len(adapter.calls) == 1
    second = cache.get_bars(adapter, SYMBOL, "5m", DAY1, DAY3)
    assert len(adapter.calls) == 1
    assert second.stats.provider_calls == 0
    assert second.stats.days_from_cache == 2
    pd.testing.assert_frame_equal(first.bars, second.bars, check_freq=False)


def test_cache_survives_a_new_process(tmp_path, clock):
    adapter = FakeAdapter({SYMBOL: full_days(DAY1)})
    BarCache(tmp_path, clock=clock).get_bars(adapter, SYMBOL, "5m", DAY1, DAY2)
    BarCache(tmp_path, clock=clock).get_bars(adapter, SYMBOL, "5m", DAY1, DAY2)
    assert len(adapter.calls) == 1


def test_roundtrip_preserves_values_exactly(cache):
    source = full_days(DAY1)
    adapter = FakeAdapter({SYMBOL: source})
    cache.get_bars(adapter, SYMBOL, "5m", DAY1, DAY2)
    out = cache.get_bars(adapter, SYMBOL, "5m", DAY1, DAY2).bars
    # Volume is stored as a decimal (crypto trades in fractions of a coin); values must be unchanged.
    pd.testing.assert_frame_equal(out, source.astype({"volume": "float64"}), check_freq=False)


def test_only_missing_days_are_fetched(cache):
    adapter = FakeAdapter({SYMBOL: full_days(DAY1, DAY2)})
    cache.get_bars(adapter, SYMBOL, "5m", DAY1, DAY2)
    cache.get_bars(adapter, SYMBOL, "5m", DAY1, DAY3)
    assert len(adapter.calls) == 2
    _, _, start, end = adapter.calls[1]
    assert (start, end) == (DAY2, DAY3)


def test_partial_day_request_still_stores_whole_day(cache):
    adapter = FakeAdapter({SYMBOL: full_days(DAY1)})
    middle = DAY1 + timedelta(hours=10)
    out = cache.get_bars(adapter, SYMBOL, "5m", middle, middle + timedelta(hours=1))
    assert len(out.bars) == 12
    assert adapter.calls[0][2:] == (DAY1, DAY2)


def test_in_progress_bar_is_never_stored(tmp_path):
    clock = FakeClock(DAY1 + timedelta(hours=1, minutes=2))
    adapter = FakeAdapter({SYMBOL: full_days(DAY1)})
    out = BarCache(tmp_path, clock=clock).get_bars(adapter, SYMBOL, "5m", DAY1, DAY2)
    assert out.bars.index[-1] == pd.Timestamp(DAY1 + timedelta(minutes=55))


def test_provisional_last_row_dropped_even_after_its_bar_time_passed(tmp_path):
    """Yahoo's newest row keeps changing though the clock says the bar ended."""
    clock = FakeClock(DAY1 + timedelta(hours=1, minutes=8))
    frame = make_bars(DAY1, 12)  # newest bar 00:55-01:00, ended 8 minutes ago
    adapter = FakeAdapter({SYMBOL: frame}, grace=timedelta(minutes=20))
    out = BarCache(tmp_path, clock=clock).get_bars(adapter, SYMBOL, "5m", DAY1, DAY2)
    assert out.bars.index[-1] == pd.Timestamp(DAY1 + timedelta(minutes=50))


def test_grace_removes_only_one_row(tmp_path):
    clock = FakeClock(DAY1 + timedelta(hours=1))
    adapter = FakeAdapter({SYMBOL: make_bars(DAY1, 12)}, grace=timedelta(minutes=20))
    out = BarCache(tmp_path, clock=clock).get_bars(adapter, SYMBOL, "5m", DAY1, DAY2)
    assert len(out.bars) == 11


def test_current_day_respects_ttl_then_refreshes(tmp_path):
    clock = FakeClock(DAY1 + timedelta(hours=1))
    adapter = FakeAdapter({SYMBOL: full_days(DAY1)})
    cache = BarCache(tmp_path, clock=clock, ttl=timedelta(seconds=60))

    cache.get_bars(adapter, SYMBOL, "5m", DAY1, DAY2)
    clock.advance(seconds=30)
    cache.get_bars(adapter, SYMBOL, "5m", DAY1, DAY2)
    assert len(adapter.calls) == 1

    clock.advance(seconds=31)
    out = cache.get_bars(adapter, SYMBOL, "5m", DAY1, DAY2)
    assert len(adapter.calls) == 2
    # 61 seconds cannot complete a new 5-minute bar, so nothing new is shown yet.
    assert out.bars.index[-1] == pd.Timestamp(DAY1 + timedelta(minutes=55))

    clock.advance(minutes=5)
    out = cache.get_bars(adapter, SYMBOL, "5m", DAY1, DAY2)
    assert out.bars.index[-1] == pd.Timestamp(DAY1 + timedelta(minutes=60))


def test_day_becomes_final_only_after_margin(tmp_path):
    clock = FakeClock(DAY2 + FINALITY_MARGIN - timedelta(minutes=1))
    adapter = FakeAdapter({SYMBOL: full_days(DAY1)})
    cache = BarCache(tmp_path, clock=clock)
    cache.get_bars(adapter, SYMBOL, "5m", DAY1, DAY2)

    clock.advance(minutes=2)
    cache.get_bars(adapter, SYMBOL, "5m", DAY1, DAY2)  # refetched, now past the margin
    assert len(adapter.calls) == 2

    clock.advance(days=30)
    cache.get_bars(adapter, SYMBOL, "5m", DAY1, DAY2)
    assert len(adapter.calls) == 2


def test_weekend_gap_inside_response_is_recorded_and_not_refetched(tmp_path):
    friday, sunday, monday = utc(2026, 1, 16), utc(2026, 1, 18), utc(2026, 1, 19)
    frame = pd.concat([make_bars(friday, 288), make_bars(sunday + timedelta(hours=23), 12),
                       make_bars(monday, 288)])
    clock = FakeClock(utc(2026, 1, 21))
    adapter = FakeAdapter({SYMBOL: frame})
    cache = BarCache(tmp_path, clock=clock)
    cache.get_bars(adapter, SYMBOL, "5m", friday, monday + timedelta(days=1))
    assert len(adapter.calls) == 1
    cache.get_bars(adapter, SYMBOL, "5m", friday, monday + timedelta(days=1))
    assert len(adapter.calls) == 1


def test_empty_response_never_poisons_the_cache(cache, tmp_path):
    adapter = FakeAdapter({})
    out = cache.get_bars(adapter, SYMBOL, "5m", DAY1, DAY3)
    assert out.bars.empty
    assert not list(tmp_path.rglob("*.parquet"))
    adapter.data[SYMBOL] = full_days(DAY1, DAY2)
    assert len(cache.get_bars(adapter, SYMBOL, "5m", DAY1, DAY3).bars) == 576


def test_limit_exceeded_with_no_cached_copy_raises_clear_error(tmp_path):
    now = utc(2026, 3, 1)
    adapter = FakeAdapter({SYMBOL: full_days(DAY1)}, earliest=now - timedelta(days=7))
    cache = BarCache(tmp_path, clock=FakeClock(now))
    with pytest.raises(DataLimitExceeded, match="history for this interval starts at"):
        cache.get_bars(adapter, SYMBOL, "5m", DAY1, DAY2)
    assert not adapter.calls


def test_cached_days_older_than_limit_are_still_served(tmp_path):
    clock = FakeClock(DAY2 + FINALITY_MARGIN)
    unlimited = FakeAdapter({SYMBOL: full_days(DAY1)})
    BarCache(tmp_path, clock=clock).get_bars(unlimited, SYMBOL, "5m", DAY1, DAY2)

    clock.advance(days=60)
    limited = FakeAdapter({}, earliest=clock.now - timedelta(days=7))
    out = BarCache(tmp_path, clock=clock).get_bars(limited, SYMBOL, "5m", DAY1, DAY2)
    assert len(out.bars) == 288
    assert not limited.calls


def test_day_cut_by_limit_is_never_final(tmp_path):
    now = DAY3 + FINALITY_MARGIN + timedelta(days=1)
    clock = FakeClock(now)
    earliest = DAY1 + timedelta(hours=6)
    adapter = FakeAdapter({SYMBOL: full_days(DAY1, DAY2)}, earliest=earliest)
    cache = BarCache(tmp_path, clock=clock)
    cache.get_bars(adapter, SYMBOL, "5m", DAY1, DAY2)
    assert adapter.calls[0][2] == earliest
    clock.advance(minutes=2)
    cache.get_bars(adapter, SYMBOL, "5m", DAY1, DAY2)
    assert len(adapter.calls) == 2


def test_merge_keeps_rows_the_provider_no_longer_returns(tmp_path):
    clock = FakeClock(DAY1 + timedelta(hours=2))
    adapter = FakeAdapter({SYMBOL: make_bars(DAY1, 24)})
    cache = BarCache(tmp_path, clock=clock)
    cache.get_bars(adapter, SYMBOL, "5m", DAY1, DAY2)
    clock.advance(minutes=5)
    adapter.data[SYMBOL] = make_bars(DAY1 + timedelta(hours=1), 13)
    out = cache.get_bars(adapter, SYMBOL, "5m", DAY1, DAY2)
    assert out.bars.index[0] == pd.Timestamp(DAY1)


def test_provider_failure_with_cached_data_warns_and_serves(tmp_path):
    clock = FakeClock(DAY1 + timedelta(hours=2))
    adapter = FakeAdapter({SYMBOL: make_bars(DAY1, 24)})
    cache = BarCache(tmp_path, clock=clock)
    cache.get_bars(adapter, SYMBOL, "5m", DAY1, DAY2)
    clock.advance(minutes=5)
    adapter.fail_with = ProviderError("rate limited")
    out = cache.get_bars(adapter, SYMBOL, "5m", DAY1, DAY2)
    assert not out.bars.empty
    assert "rate limited" in out.warnings[0]


def test_provider_failure_without_cache_propagates(cache):
    adapter = FakeAdapter({})
    adapter.fail_with = ProviderError("rate limited")
    with pytest.raises(ProviderError):
        cache.get_bars(adapter, SYMBOL, "5m", DAY1, DAY2)


def test_corrupt_file_is_refetched(cache, tmp_path):
    adapter = FakeAdapter({SYMBOL: full_days(DAY1)})
    cache.get_bars(adapter, SYMBOL, "5m", DAY1, DAY2)
    next(tmp_path.rglob("*.parquet")).write_bytes(b"not parquet")
    fresh = BarCache(tmp_path, clock=cache._clock)
    assert len(fresh.get_bars(adapter, SYMBOL, "5m", DAY1, DAY2).bars) == 288
    assert len(adapter.calls) == 2


def test_no_temporary_files_left_behind(cache, tmp_path):
    adapter = FakeAdapter({SYMBOL: full_days(DAY1)})
    cache.get_bars(adapter, SYMBOL, "5m", DAY1, DAY2)
    assert not list(tmp_path.rglob("*.tmp"))


def test_future_end_is_clamped_to_now(tmp_path):
    clock = FakeClock(DAY1 + timedelta(hours=1))
    adapter = FakeAdapter({SYMBOL: full_days(DAY1)})
    BarCache(tmp_path, clock=clock).get_bars(adapter, SYMBOL, "5m", DAY1, DAY1 + timedelta(days=5))
    assert adapter.calls[0][3] == clock.now
