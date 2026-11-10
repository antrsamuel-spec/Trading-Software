from datetime import timedelta

from conftest import utc
from tradinglab.freshness import assess

OPEN_NOW = utc(2026, 1, 14, 15, 0)  # Wednesday, market open


def test_recent_data_is_fresh(es):
    result = assess(OPEN_NOW - timedelta(minutes=10), OPEN_NOW, es.session)
    assert result.status == "fresh"
    assert result.market_open
    assert result.staleness_minutes == 10.0


def test_exactly_sixty_minutes_is_still_fresh(es):
    assert assess(OPEN_NOW - timedelta(minutes=60), OPEN_NOW, es.session).status == "fresh"


def test_just_over_sixty_minutes_is_stale_and_says_so(es):
    result = assess(OPEN_NOW - timedelta(minutes=61), OPEN_NOW, es.session)
    assert result.status == "stale"
    assert "STALE" in result.message


def test_friday_close_is_fresh_on_sunday_morning(es):
    friday_close = utc(2026, 1, 16, 22, 0)
    result = assess(friday_close, utc(2026, 1, 18, 15, 0), es.session)
    assert result.status == "fresh"
    assert not result.market_open
    assert result.staleness_minutes == 0.0
    assert "closed" in result.message.lower()


def test_old_data_is_stale_even_while_market_is_closed(es):
    two_days_before_close = utc(2026, 1, 14, 22, 0)
    result = assess(two_days_before_close, utc(2026, 1, 18, 15, 0), es.session)
    assert result.status == "stale"
    assert result.staleness_minutes == 2880.0


def test_after_reopen_friday_data_goes_stale_after_sixty_minutes(es):
    friday_close = utc(2026, 1, 16, 22, 0)
    # Sunday open is 23:00 UTC. The hour after that is the allowance.
    assert assess(friday_close, utc(2026, 1, 18, 23, 30), es.session).status == "stale"


def test_no_data(es):
    result = assess(None, OPEN_NOW, es.session)
    assert result.status == "no_data"
    assert result.data_as_of is None
    assert result.staleness_minutes is None


def test_future_as_of_is_clamped_to_now(es):
    result = assess(OPEN_NOW + timedelta(hours=1), OPEN_NOW, es.session)
    assert result.staleness_minutes == 0.0
    assert result.data_as_of == OPEN_NOW.isoformat()
