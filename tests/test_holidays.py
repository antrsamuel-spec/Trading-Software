"""Holiday handling, using the real config/holidays.toml rows for late 2026.

Thanksgiving 2026: Thu Nov 26 halts 12:00 CT (18:00 UTC), reopens 17:00 CT
(23:00 UTC) for Friday, which closes early at 12:15 CT (18:15 UTC).
Christmas 2026: Thu Dec 24 closes 12:15 CT; Fri Dec 25 closed; reopen Sun 17:00 CT.
"""
from datetime import date, timedelta

import pandas as pd
import pytest

from conftest import utc
from tradinglab.freshness import assess
from tradinglab.sessions import classify_bars, is_market_open, last_market_moment, trading_day


@pytest.fixture
def session(es):
    return es.session


def test_calendar_loaded_with_sources(session):
    thanksgiving = session.holidays[date(2026, 11, 26)]
    assert thanksgiving.close.hour == 12
    assert thanksgiving.trade_date == date(2026, 11, 27)
    assert len(thanksgiving.sources) >= 2
    assert all(h.sources for h in session.holidays.values())


def test_thanksgiving_halt_and_evening_reopen(session):
    assert is_market_open(utc(2026, 11, 26, 17, 59), session)
    assert not is_market_open(utc(2026, 11, 26, 18, 0), session)
    assert not is_market_open(utc(2026, 11, 26, 22, 30), session)
    assert is_market_open(utc(2026, 11, 26, 23, 0), session)


def test_thanksgiving_morning_trades_belong_to_friday(session):
    assert trading_day(utc(2026, 11, 26, 15, 0), session) == date(2026, 11, 27)


def test_day_after_thanksgiving_closes_at_12_15(session):
    assert is_market_open(utc(2026, 11, 27, 18, 14), session)
    assert not is_market_open(utc(2026, 11, 27, 18, 15), session)


def test_christmas_closed_including_evening_before(session):
    assert is_market_open(utc(2026, 12, 24, 18, 14), session)
    assert not is_market_open(utc(2026, 12, 24, 18, 15), session)
    assert not is_market_open(utc(2026, 12, 24, 23, 30), session)  # no Thursday evening session
    assert not is_market_open(utc(2026, 12, 25, 16, 0), session)
    assert is_market_open(utc(2026, 12, 27, 23, 0), session)        # Sunday reopen


def test_last_market_moment_on_holidays(session):
    assert last_market_moment(utc(2026, 11, 26, 20, 0), session) == utc(2026, 11, 26, 18, 0)
    assert last_market_moment(utc(2026, 12, 25, 16, 0), session) == utc(2026, 12, 24, 18, 15)
    assert last_market_moment(utc(2027, 1, 1, 16, 0), session) == utc(2026, 12, 31, 22, 0)


def test_holiday_close_counts_as_fresh(es):
    halt = utc(2026, 11, 26, 18, 0)
    assert assess(halt, utc(2026, 11, 26, 21, 0), es.session).status == "fresh"


def test_same_situation_on_a_normal_thursday_is_stale(es):
    noon = utc(2026, 11, 19, 18, 0)
    assert assess(noon, utc(2026, 11, 19, 21, 0), es.session).status == "stale"


def test_stale_message_mentions_calendar_only_outside_coverage(es):
    inside = assess(utc(2026, 11, 19, 10), utc(2026, 11, 19, 18), es.session)
    outside = assess(utc(2028, 3, 1, 10), utc(2028, 3, 1, 18), es.session)
    assert "holiday calendar" not in inside.message
    assert "holiday calendar does not cover" in outside.message


def test_classify_applies_early_close_and_trade_date(session):
    index = pd.DatetimeIndex([utc(2026, 11, 26, 17, 55), utc(2026, 11, 26, 18, 5),
                              utc(2026, 11, 26, 23, 0)]).as_unit("ns")
    out = classify_bars(index, session)
    assert out["session"].tolist() == ["rth", "closed", "eth"]
    assert out["trading_day"].iloc[0] == pd.Timestamp("2026-11-27")
    assert out["trading_day"].iloc[2] == pd.Timestamp("2026-11-27")


def test_classify_christmas_is_closed(session):
    index = pd.date_range(utc(2026, 12, 24, 19), utc(2026, 12, 27, 22, 59), freq="1h", tz="UTC").as_unit("ns")
    assert set(classify_bars(index, session)["session"]) == {"closed"}


def test_vector_and_scalar_agree_through_holiday_weeks(session):
    index = pd.date_range("2026-11-24", "2026-11-30", freq="15min", tz="UTC").append(
        pd.date_range("2026-12-22", "2027-01-05", freq="15min", tz="UTC")).as_unit("ns")
    out = classify_bars(index, session)
    for ts, name, day in zip(index, out["session"], out["trading_day"]):
        moment = ts.to_pydatetime()
        assert (name != "closed") == is_market_open(moment, session), ts
        scalar = trading_day(moment, session)
        assert (pd.isna(day) and scalar is None) or day.date() == scalar, ts
