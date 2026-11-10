"""Session boundaries in US/Central, including both 2026 daylight-saving changes.

CST is UTC-6, CDT is UTC-5. DST began 2026-03-08 and ended 2026-11-01.
"""
from datetime import date

import pandas as pd
import pytest

from conftest import utc
from tradinglab.sessions import (classify_bars, is_market_open, last_market_moment,
                                 session_open_utc, trading_day)


@pytest.fixture
def session(es):
    return es.session


# Wed 2026-01-14, CST: 17:00 CT = 23:00 UTC, 16:00 CT = 22:00 UTC.
def test_evening_belongs_to_next_trading_day(session):
    assert trading_day(utc(2026, 1, 14, 23, 0), session) == date(2026, 1, 15)


def test_minute_before_close_belongs_to_same_day(session):
    assert trading_day(utc(2026, 1, 14, 21, 59), session) == date(2026, 1, 14)


def test_maintenance_halt_is_closed(session):
    halt = utc(2026, 1, 14, 22, 30)
    assert not is_market_open(halt, session)
    assert trading_day(halt, session) is None


def test_exact_close_is_closed_and_exact_open_is_open(session):
    assert not is_market_open(utc(2026, 1, 14, 22, 0), session)
    assert is_market_open(utc(2026, 1, 14, 23, 0), session)


def test_summer_boundaries_shift_with_dst(session):
    # Wed 2026-07-15, CDT: 16:00 CT = 21:00 UTC, 17:00 CT = 22:00 UTC.
    assert is_market_open(utc(2026, 7, 15, 20, 59), session)
    assert not is_market_open(utc(2026, 7, 15, 21, 0), session)
    assert is_market_open(utc(2026, 7, 15, 22, 0), session)
    # 21:30 UTC is halted in summer but trading in winter.
    assert not is_market_open(utc(2026, 7, 15, 21, 30), session)
    assert is_market_open(utc(2026, 1, 14, 21, 30), session)


def test_sunday_open_starts_monday_trading_day(session):
    assert not is_market_open(utc(2026, 1, 11, 22, 59), session)
    assert trading_day(utc(2026, 1, 11, 23, 0), session) == date(2026, 1, 12)


def test_friday_close_ends_week(session):
    assert is_market_open(utc(2026, 1, 16, 21, 59), session)
    assert not is_market_open(utc(2026, 1, 16, 22, 0), session)
    # Friday evening and all of Saturday stay closed.
    assert not is_market_open(utc(2026, 1, 16, 23, 30), session)
    assert not is_market_open(utc(2026, 1, 17, 15, 0), session)


def test_dst_transition_sunday_opens(session):
    # The Sunday DST starts, 17:00 is already CDT (22:00 UTC).
    assert is_market_open(utc(2026, 3, 8, 22, 0), session)
    assert not is_market_open(utc(2026, 3, 8, 21, 59), session)
    # The Sunday DST ends, 17:00 is CST (23:00 UTC).
    assert is_market_open(utc(2026, 11, 1, 23, 0), session)
    assert not is_market_open(utc(2026, 11, 1, 22, 59), session)


def test_session_open_utc_for_monday_falls_on_sunday(session):
    assert session_open_utc(date(2026, 1, 12), session) == utc(2026, 1, 11, 23, 0)
    assert session_open_utc(date(2026, 7, 13), session) == utc(2026, 7, 12, 22, 0)


def test_last_market_moment_when_open_is_now(session):
    now = utc(2026, 1, 14, 15, 0)
    assert last_market_moment(now, session) == now


def test_last_market_moment_during_halt(session):
    assert last_market_moment(utc(2026, 1, 14, 22, 30), session) == utc(2026, 1, 14, 22, 0)


@pytest.mark.parametrize("now", [
    utc(2026, 1, 16, 22, 1),   # Friday just after close
    utc(2026, 1, 17, 12, 0),   # Saturday
    utc(2026, 1, 18, 22, 59),  # Sunday before open
])
def test_last_market_moment_over_weekend_is_friday_close(session, now):
    assert last_market_moment(now, session) == utc(2026, 1, 16, 22, 0)


def _classify(session, *stamps):
    index = pd.DatetimeIndex(stamps).as_unit("ns")
    return classify_bars(index, session)


def test_classify_rth_boundaries(session):
    # 08:30 CT = 14:30 UTC and 15:00 CT = 21:00 UTC in January.
    out = _classify(session, utc(2026, 1, 14, 14, 29), utc(2026, 1, 14, 14, 30),
                    utc(2026, 1, 14, 20, 59), utc(2026, 1, 14, 21, 0))
    assert out["session"].tolist() == ["eth", "rth", "rth", "eth"]


def test_classify_rth_boundaries_in_summer(session):
    # 08:30 CT = 13:30 UTC in July.
    out = _classify(session, utc(2026, 7, 15, 13, 29), utc(2026, 7, 15, 13, 30))
    assert out["session"].tolist() == ["eth", "rth"]


def test_classify_closed_bars_and_trading_days(session):
    out = _classify(session, utc(2026, 1, 14, 22, 30), utc(2026, 1, 14, 23, 0), utc(2026, 1, 15, 1, 0))
    assert out["session"].tolist() == ["closed", "eth", "eth"]
    assert pd.isna(out["trading_day"].iloc[0])
    assert out["trading_day"].iloc[1] == pd.Timestamp("2026-01-15")
    assert out["trading_day"].iloc[2] == pd.Timestamp("2026-01-15")


def test_vector_and_scalar_agree_across_a_week(session):
    index = pd.date_range("2026-03-06", "2026-03-11", freq="15min", tz="UTC").as_unit("ns")
    out = classify_bars(index, session)
    for ts, session_name, day in zip(index, out["session"], out["trading_day"]):
        scalar_day = trading_day(ts.to_pydatetime(), session)
        assert (session_name != "closed") == is_market_open(ts.to_pydatetime(), session)
        if scalar_day is None:
            assert pd.isna(day)
        else:
            assert day.date() == scalar_day
