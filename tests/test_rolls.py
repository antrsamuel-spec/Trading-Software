from datetime import date

import pytest

from conftest import utc
from tradinglab.data.rolls import (Contract, front_month_segments, parse_contract_code,
                                   roll_date, third_friday)


@pytest.mark.parametrize("year,month,expected", [
    (2026, 3, date(2026, 3, 20)),
    (2026, 6, date(2026, 6, 19)),
    (2026, 9, date(2026, 9, 18)),
    (2026, 12, date(2026, 12, 18)),
    (2024, 3, date(2024, 3, 15)),
    (2027, 1, date(2027, 1, 15)),
])
def test_third_friday(year, month, expected):
    assert third_friday(year, month) == expected
    assert expected.weekday() == 4


# Published 2026 dates: FuturesHive (2026-10-05) and investingLive (2026-06-15).
@pytest.mark.parametrize("month,expected", [
    (3, date(2026, 3, 16)),
    (6, date(2026, 6, 15)),
    (9, date(2026, 9, 14)),
    (12, date(2026, 12, 14)),
])
def test_roll_dates_match_published_2026_calendar(es, month, expected):
    assert roll_date(2026, month, es.roll) == expected
    assert expected.weekday() == 0


def test_contract_naming():
    contract = Contract(2026, 12, "ES", "Z")
    assert contract.code == "ESZ26"
    assert contract.databento_symbol == "ESZ6"


def test_parse_contract_code_round_trip():
    assert parse_contract_code("RTYH27") == Contract(2027, 3, "RTY", "H")


def test_parse_contract_code_rejects_garbage():
    with pytest.raises(ValueError):
        parse_contract_code("ES=F")


def test_segments_are_contiguous_and_in_order(es):
    segments = front_month_segments(es, utc(2026, 1, 1), utc(2027, 1, 1))
    codes = [s.contract.code for s in segments]
    assert codes == ["ESH26", "ESM26", "ESU26", "ESZ26", "ESH27"]
    for earlier, later in zip(segments, segments[1:]):
        assert earlier.end == later.start


def test_switch_happens_at_sunday_evening_open(es):
    # September 2026 roll: Monday the 14th, opening Sunday 17:00 CDT = 22:00 UTC.
    segments = front_month_segments(es, utc(2026, 9, 1), utc(2026, 10, 1))
    september = next(s for s in segments if s.contract.code == "ESU26")
    assert september.end == utc(2026, 9, 13, 22, 0)
    assert september.roll_date == date(2026, 9, 14)


def test_front_contract_at_a_given_moment(es):
    just_before = front_month_segments(es, utc(2026, 9, 13, 21, 59), utc(2026, 9, 13, 21, 59, 30))
    just_after = front_month_segments(es, utc(2026, 9, 13, 22, 0), utc(2026, 9, 13, 22, 0, 30))
    assert [s.contract.code for s in just_before] == ["ESU26"]
    assert [s.contract.code for s in just_after] == ["ESZ26"]
