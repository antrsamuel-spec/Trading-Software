"""Back-adjusted continuous contracts.

At each roll, every OLDER price is shifted by (new close - old close) measured
on the last bar both contracts traded. The most recent contract keeps its true
prices, and the only price changes that remain in the series are ones a holder
of the contract really experienced. See DECISIONS.md D-007.

Prices are shifted on an integer tick grid so that repeated additions cannot
accumulate floating-point error, and the result is exactly reproducible.
"""
from __future__ import annotations

from dataclasses import asdict, dataclass
from datetime import timedelta

import numpy as np
import pandas as pd

from .errors import RollError
from .rolls import Segment
from .schema import COLUMNS, PRICE_COLUMNS, empty_bars

REFERENCE_LOOKBACK = timedelta(days=7)


@dataclass(frozen=True)
class RollRecord:
    from_contract: str
    to_contract: str
    roll_date: str
    switch_at_utc: str
    reference_bar_utc: str
    old_close: float
    new_close: float
    adjustment_points: float

    def to_dict(self) -> dict:
        return asdict(self)


def _reference_bar(old: pd.DataFrame, new: pd.DataFrame, switch: pd.Timestamp, label: str) -> pd.Timestamp:
    """The last bar before the switch at which both contracts have a price."""
    common = old.index.intersection(new.index)
    common = common[(common < switch) & (common >= switch - REFERENCE_LOOKBACK)]
    if len(common) == 0:
        raise RollError(
            f"Cannot compute the roll adjustment for {label}: the two contracts share no "
            f"bar in the {REFERENCE_LOOKBACK.days} days before {switch.isoformat()}. "
            "Request a longer history, or check the data for gaps."
        )
    return common[-1]


def back_adjust(
    pieces: list[tuple[Segment, pd.DataFrame]],
    tick_size: float,
) -> tuple[pd.DataFrame, list[RollRecord]]:
    """Stitch raw contract bars into one back-adjusted series.

    ``pieces`` is ordered oldest to newest. Each contract's frame must contain
    its bars from before its segment start too, so the overlap needed to measure
    the roll exists. Returns the series and one RollRecord per roll, oldest first.
    """
    if not pieces:
        return empty_bars(), []

    adjustments_in_ticks: list[int] = [0] * len(pieces)
    records: list[RollRecord] = []
    for i in range(len(pieces) - 2, -1, -1):
        segment, old = pieces[i]
        next_segment, new = pieces[i + 1]
        switch = pd.Timestamp(segment.end)
        label = f"{segment.contract.code} to {next_segment.contract.code}"
        reference = _reference_bar(old, new, switch, label)
        old_close = float(old.at[reference, "close"])
        new_close = float(new.at[reference, "close"])
        ticks = int(round((new_close - old_close) / tick_size))
        adjustments_in_ticks[i] = adjustments_in_ticks[i + 1] + ticks
        records.append(RollRecord(
            from_contract=segment.contract.code,
            to_contract=next_segment.contract.code,
            roll_date=segment.roll_date.isoformat(),
            switch_at_utc=switch.isoformat(),
            reference_bar_utc=reference.isoformat(),
            old_close=old_close,
            new_close=new_close,
            adjustment_points=ticks * tick_size,
        ))
    records.reverse()

    frames = []
    for (segment, raw), ticks in zip(pieces, adjustments_in_ticks):
        window = raw[(raw.index >= pd.Timestamp(segment.start)) & (raw.index < pd.Timestamp(segment.end))]
        if window.empty:
            continue
        adjusted = window[COLUMNS].copy()
        for column in PRICE_COLUMNS:
            on_grid = np.rint(adjusted[column].to_numpy() / tick_size)
            adjusted[column] = (on_grid + ticks) * tick_size
        frames.append(adjusted)

    if not frames:
        return empty_bars(), records
    return pd.concat(frames).sort_index(), records
