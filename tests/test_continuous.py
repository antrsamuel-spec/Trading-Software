"""Back-adjustment. The core property: no artificial gap at a roll boundary."""
from datetime import date, timedelta

import numpy as np
import pandas as pd
import pytest

from conftest import utc
from tradinglab.data.continuous import back_adjust
from tradinglab.data.errors import RollError
from tradinglab.data.rolls import Contract, Segment

TICK = 0.25
OLD = Contract(2026, 9, "ES", "U")
MID = Contract(2026, 12, "ES", "Z")
NEW = Contract(2027, 3, "ES", "H")
T0 = utc(2026, 9, 11, 12, 0)
SWITCH_1 = T0 + timedelta(minutes=60)
SWITCH_2 = T0 + timedelta(minutes=120)


def bars_from_closes(start, closes) -> pd.DataFrame:
    index = pd.date_range(start, periods=len(closes), freq="5min", tz="UTC", name="ts").as_unit("ns")
    closes = np.asarray(closes, dtype="float64")
    return pd.DataFrame({"open": closes, "high": closes + 1, "low": closes - 1, "close": closes,
                         "volume": np.full(len(closes), 7, dtype="int64")}, index=index)


def wandering(seed: int, count: int, base: float) -> np.ndarray:
    steps = np.random.default_rng(seed).integers(-8, 9, count) * TICK
    return base + np.cumsum(steps)


def segment(contract, start, end, rolled=date(2026, 9, 14)):
    return Segment(contract, start, end, rolled)


def two_contract_case(premium=20.0):
    count = 24
    old_prices = wandering(1, count, 5000.0)
    # The new contract moves differently, and carries a premium to the old one.
    new_prices = old_prices + premium + wandering(2, count, 0.0)
    old = bars_from_closes(T0, old_prices)
    new = bars_from_closes(T0, new_prices)
    pieces = [(segment(OLD, T0, SWITCH_1), old),
              (segment(MID, SWITCH_1, T0 + timedelta(hours=2)), new)]
    return pieces, old, new


def test_no_artificial_gap_at_roll_boundary():
    pieces, old, new = two_contract_case()
    series, _ = back_adjust(pieces, TICK)

    last_old = series.index[series.index < pd.Timestamp(SWITCH_1)][-1]
    first_new = series.index[series.index >= pd.Timestamp(SWITCH_1)][0]
    move_in_series = series.at[first_new, "close"] - series.at[last_old, "close"]
    move_new_contract_really_made = new.at[first_new, "close"] - new.at[last_old, "close"]
    assert move_in_series == pytest.approx(move_new_contract_really_made)


def test_negative_control_unadjusted_stitching_does_show_a_gap():
    """Proves the test above can fail: raw stitching leaves the contract premium in."""
    pieces, old, new = two_contract_case(premium=20.0)
    last_old = old.index[old.index < pd.Timestamp(SWITCH_1)][-1]
    first_new = new.index[new.index >= pd.Timestamp(SWITCH_1)][0]
    raw_jump = new.at[first_new, "close"] - old.at[last_old, "close"]
    real_move = new.at[first_new, "close"] - new.at[last_old, "close"]
    assert abs(raw_jump - real_move) > 10.0


def test_every_bar_to_bar_move_is_preserved_within_segments():
    pieces, old, new = two_contract_case()
    series, _ = back_adjust(pieces, TICK)
    before = series[series.index < pd.Timestamp(SWITCH_1)]["close"].diff().dropna()
    original = old[old.index < pd.Timestamp(SWITCH_1)]["close"].diff().dropna()
    pd.testing.assert_series_equal(before, original, check_names=False)


def test_newest_contract_keeps_true_prices():
    pieces, _, new = two_contract_case()
    series, _ = back_adjust(pieces, TICK)
    tail = series[series.index >= pd.Timestamp(SWITCH_1)]
    pd.testing.assert_frame_equal(tail, new.loc[tail.index], check_freq=False)


def test_volume_is_not_adjusted():
    pieces, old, _ = two_contract_case()
    series, _ = back_adjust(pieces, TICK)
    assert (series["volume"] == 7).all()


def test_adjustment_value_and_roll_record():
    pieces, old, new = two_contract_case()
    _, rolls = back_adjust(pieces, TICK)
    assert len(rolls) == 1
    roll = rolls[0]
    reference = pd.Timestamp(SWITCH_1) - pd.Timedelta(minutes=5)
    assert roll.reference_bar_utc == reference.isoformat()
    assert roll.old_close == old.at[reference, "close"]
    assert roll.new_close == new.at[reference, "close"]
    assert roll.adjustment_points == pytest.approx(roll.new_close - roll.old_close)
    assert (roll.from_contract, roll.to_contract) == ("ESU26", "ESZ26")


def test_oldest_bars_carry_the_sum_of_all_later_adjustments():
    count = 40
    a = bars_from_closes(T0, np.full(count, 5000.0))
    b = bars_from_closes(T0, np.full(count, 5020.0))
    c = bars_from_closes(T0, np.full(count, 5035.5))
    pieces = [(segment(OLD, T0, SWITCH_1), a),
              (segment(MID, SWITCH_1, SWITCH_2), b),
              (segment(NEW, SWITCH_2, T0 + timedelta(hours=3)), c)]
    series, rolls = back_adjust(pieces, TICK)
    assert [r.adjustment_points for r in rolls] == [20.0, 15.5]
    assert series.at[pd.Timestamp(T0), "close"] == 5035.5  # 5000 + 20 + 15.5
    assert series.at[pd.Timestamp(SWITCH_1), "close"] == 5035.5  # 5020 + 15.5
    assert series.at[pd.Timestamp(SWITCH_2), "close"] == 5035.5  # true price
    assert series["close"].nunique() == 1  # flat market stays perfectly flat


def test_series_has_no_duplicates_and_no_holes_at_the_boundary():
    pieces, *_ = two_contract_case()
    series, _ = back_adjust(pieces, TICK)
    assert series.index.is_unique and series.index.is_monotonic_increasing
    assert (series.index.to_series().diff().dropna() == pd.Timedelta(minutes=5)).all()


def test_reference_uses_last_common_bar_when_new_contract_missed_a_bar():
    pieces, old, new = two_contract_case()
    gap = pd.Timestamp(SWITCH_1) - pd.Timedelta(minutes=5)
    thinned = new.drop(index=gap)
    pieces[1] = (pieces[1][0], thinned)
    _, rolls = back_adjust(pieces, TICK)
    expected = gap - pd.Timedelta(minutes=5)
    assert rolls[0].reference_bar_utc == expected.isoformat()
    assert rolls[0].new_close == new.at[expected, "close"]


def test_no_overlap_raises_clear_error():
    old = bars_from_closes(T0, np.full(12, 5000.0))
    new = bars_from_closes(SWITCH_1, np.full(12, 5020.0))
    pieces = [(segment(OLD, T0, SWITCH_1), old), (segment(MID, SWITCH_1, T0 + timedelta(hours=2)), new)]
    with pytest.raises(RollError, match="ESU26 to ESZ26"):
        back_adjust(pieces, TICK)


def test_prices_stay_on_the_tick_grid():
    # RTY's 0.10 tick is not exactly representable in binary floating point.
    tick = 0.10
    old = bars_from_closes(T0, np.full(24, 2000.1))
    new = bars_from_closes(T0, np.full(24, 2012.7))
    pieces = [(segment(OLD, T0, SWITCH_1), old), (segment(MID, SWITCH_1, T0 + timedelta(hours=2)), new)]
    series, rolls = back_adjust(pieces, tick)
    assert rolls[0].adjustment_points == pytest.approx(12.6)
    assert series.at[pd.Timestamp(T0), "close"] == pytest.approx(2012.7, abs=1e-9)


def test_deterministic():
    first, _ = back_adjust(two_contract_case()[0], TICK)
    second, _ = back_adjust(two_contract_case()[0], TICK)
    pd.testing.assert_frame_equal(first, second)


def test_empty_input():
    series, rolls = back_adjust([], TICK)
    assert series.empty and rolls == []
