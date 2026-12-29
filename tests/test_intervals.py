"""Weekly, monthly and typed-in timeframes (brief item 23)."""
import pandas as pd
import pytest

from conftest import FakeAdapter, FakeClock, make_bars, utc
from tradinglab.contracts import load_contracts
from tradinglab.data.cache import BarCache
from tradinglab.data.service import MarketDataService
from tradinglab.data.errors import UnsupportedInterval
from tradinglab.data.resample import aggregate, base_of, is_derived, split_complete
from tradinglab.data.schema import interval_delta

SESSION = load_contracts()["BTC"].session


def hours(start: str, count: int) -> pd.DataFrame:
    index = pd.date_range(start, periods=count, freq="1h", tz="UTC").as_unit("ns")
    index.name = "ts"
    return pd.DataFrame({"open": 1.0, "high": 2.0, "low": 0.5, "close": 1.5, "volume": 1.0}, index=index)


def stamps(frame: pd.DataFrame) -> list[str]:
    return [t.strftime("%m-%d %H:%M") for t in frame.index]


def test_a_week_starts_on_monday():
    out = aggregate(hours("2026-09-06 00:00", 24 * 9), "1w", SESSION)   # Sunday the 6th to Monday the 14th
    assert stamps(out) == ["08-31 00:00", "09-07 00:00", "09-14 00:00"]
    assert list(out["volume"]) == [24.0, 168.0, 24.0]


def test_a_month_is_a_calendar_month_and_ends_when_the_next_begins():
    bars = hours("2026-01-31 23:00", 2 + 24 * 28)      # one hour of January, all of February, one hour of March
    out = aggregate(bars, "1M", SESSION)
    assert stamps(out) == ["01-01 00:00", "02-01 00:00", "03-01 00:00"]
    assert list(out["volume"]) == [1.0, 672.0, 1.0]
    done, forming = split_complete(out.iloc[:2], "1M", SESSION, pd.Timestamp("2026-02-28 23:00", tz="UTC"))
    assert len(done) == 1 and len(forming) == 1
    done, forming = split_complete(out.iloc[:2], "1M", SESSION, pd.Timestamp("2026-03-01 00:00", tz="UTC"))
    assert len(done) == 2 and len(forming) == 0


def test_typed_minutes_and_hours_restart_each_day_and_use_the_largest_base():
    assert interval_delta("7m") == pd.Timedelta(minutes=7) and interval_delta("8h") == pd.Timedelta(hours=8)
    assert [base_of(i) for i in ("7m", "10m", "45m", "90m", "8h")] == ["1m", "5m", "15m", "15m", "1h"]
    assert is_derived("7m") and not is_derived("5m")
    out = aggregate(hours("2026-09-07 00:00", 26), "5h", SESSION)
    assert stamps(out) == ["09-07 00:00", "09-07 05:00", "09-07 10:00", "09-07 15:00", "09-07 20:00", "09-08 00:00"]
    assert out["volume"].iloc[4] == 4.0    # the last one of a day is short


@pytest.mark.parametrize("bad", ["0m", "1440m", "24h", "2d", "2w", "7", "m", "05m", "1.5h"])
def test_anything_else_is_refused(bad):
    with pytest.raises(UnsupportedInterval):
        interval_delta(bad)


def test_the_month_still_forming_begins_on_its_first_day(tmp_path):
    """November has 30 days, not the 31 a month's length is taken to be elsewhere."""
    now = utc(2026, 12, 3, 12)
    adapter = FakeAdapter({"BTCUSDT": make_bars(utc(2026, 11, 1), 24 * 32 + 12, minutes=60, step=0.01)})
    adapter.name, adapter.symbol_attribute = "binance", "binance_symbol"
    clock = FakeClock(now)
    svc = MarketDataService(load_contracts(), {"binance": adapter}, BarCache(tmp_path, clock=clock), clock=clock)
    out = svc.get_bars("BTC", "1M", "binance", utc(2026, 11, 1), now, include_provisional=True)
    assert stamps(out.bars) == ["11-01 00:00"] and stamps(out.provisional) == ["12-01 00:00"]
    assert out.provisional["volume"].iloc[0] == (24 * 2 + 12) * 10
