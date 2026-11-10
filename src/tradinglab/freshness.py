"""The freshness rule (project constraint 1).

Staleness = (the latest moment the market was open) - (end of the newest bar).
It is measured against the market rather than the wall clock, so Friday's close
is still current on Sunday morning. Older than the threshold means "stale".
"""
from __future__ import annotations

from dataclasses import asdict, dataclass
from datetime import datetime, timezone

from .contracts import SessionSpec
from .sessions import is_market_open, last_market_moment
from .settings import MAX_STALENESS_MINUTES


@dataclass(frozen=True)
class Freshness:
    status: str  # "fresh", "stale" or "no_data"
    data_as_of: str | None
    checked_at: str
    market_reference: str
    market_open: bool
    staleness_minutes: float | None
    threshold_minutes: int
    message: str

    def to_dict(self) -> dict:
        return asdict(self)


def assess(
    as_of: datetime | None,
    now: datetime,
    spec: SessionSpec,
    threshold_minutes: int = MAX_STALENESS_MINUTES,
) -> Freshness:
    now = now.astimezone(timezone.utc)
    reference = last_market_moment(now, spec)
    market_open = is_market_open(now, spec)

    if as_of is None:
        return Freshness("no_data", None, now.isoformat(), reference.isoformat(), market_open,
                         None, threshold_minutes, "No data available for this selection.")

    as_of = min(as_of.astimezone(timezone.utc), now)
    staleness = max((reference - as_of).total_seconds() / 60.0, 0.0)
    staleness = round(staleness, 1)

    if staleness > threshold_minutes:
        status = "stale"
        message = (
            f"STALE: data is {staleness:.0f} minutes behind the market "
            f"(limit {threshold_minutes}). Do not treat it as current."
        )
        local_day = now.astimezone(spec.tz).date()
        if not spec.calendar_covers(local_day):
            message += (" The holiday calendar does not cover today, so on an exchange "
                        "holiday this warning can be wrong.")
    elif market_open:
        status = "fresh"
        message = f"Within the {threshold_minutes}-minute limit."
    else:
        status = "fresh"
        message = "Market closed: data is current as of the last session close."

    return Freshness(status, as_of.isoformat(), now.isoformat(), reference.isoformat(),
                     market_open, staleness, threshold_minutes, message)
