from datetime import timedelta, timezone

import numpy as np
import pandas as pd
import pytest

from conftest import make_bars, utc
from tradinglab.contracts import get_contract
from tradinglab.data.errors import UnknownSymbol, UnsupportedInterval
from tradinglab.data.schema import COLUMNS, empty_bars, interval_delta, normalize_bars


def test_es_spec_values(es):
    assert es.tick_size == 0.25
    assert es.tick_value == 12.50
    assert es.point_value == 50.0  # 12.50 per tick / 0.25 per tick


@pytest.mark.parametrize("symbol,point", [("NQ", 20.0), ("YM", 5.0), ("RTY", 50.0)])
def test_other_point_values(contracts, symbol, point):
    assert contracts[symbol].point_value == pytest.approx(point)


def test_unknown_symbol_message_lists_valid_symbols(contracts):
    with pytest.raises(UnknownSymbol, match="ES"):
        get_contract(contracts, "XX")


def test_unsupported_interval_message():
    with pytest.raises(UnsupportedInterval, match="1m"):
        interval_delta("7m")


def test_normalize_converts_any_timezone_to_utc():
    bars = make_bars(utc(2026, 1, 5, 15), 3)
    new_york = bars.tz_convert("America/New_York")
    out = normalize_bars(new_york)
    assert str(out.index.tz) == "UTC"
    assert out.index[0] == pd.Timestamp("2026-01-05 15:00", tz="UTC")


def test_normalize_rejects_naive_timestamps():
    bars = make_bars(utc(2026, 1, 5), 2).tz_localize(None)
    with pytest.raises(ValueError, match="timezone-aware"):
        normalize_bars(bars)


def test_normalize_sorts_and_keeps_last_duplicate():
    bars = make_bars(utc(2026, 1, 5), 3)
    shuffled = pd.concat([bars.iloc[[2, 0, 1]], bars.iloc[[0]].assign(volume=99)])
    out = normalize_bars(shuffled)
    assert out.index.is_monotonic_increasing and out.index.is_unique
    assert out["volume"].iloc[0] == 99


def test_normalize_drops_impossible_bars_without_repairing_others():
    bars = make_bars(utc(2026, 1, 5), 3)
    bars.iloc[1, bars.columns.get_loc("high")] = bars["low"].iloc[1] - 5
    out = normalize_bars(bars)
    assert len(out) == 2
    assert out["close"].tolist() == [bars["close"].iloc[0], bars["close"].iloc[2]]


def test_normalize_drops_nan_prices_and_zero_fills_volume():
    bars = make_bars(utc(2026, 1, 5), 3).astype({"volume": "float64"})
    bars.iloc[0, bars.columns.get_loc("close")] = np.nan
    bars.iloc[1, bars.columns.get_loc("volume")] = np.nan
    out = normalize_bars(bars)
    assert len(out) == 2
    assert out["volume"].iloc[0] == 0
    assert out["volume"].dtype == "float64"  # crypto volume is fractional


def test_empty_bars_has_canonical_shape():
    frame = empty_bars()
    assert list(frame.columns) == COLUMNS
    assert str(frame.index.tz) == "UTC"
