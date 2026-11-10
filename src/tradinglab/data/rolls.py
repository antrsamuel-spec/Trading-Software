"""Quarterly roll calendar: which contract is the front month at any instant.

Rule (config/contracts.toml): roll at the session open of the Monday before the
expiry month's third Friday. Dates are published in Notes/Reference/Roll Dates.md
by `python scripts/roll_dates.py`.
"""
from __future__ import annotations

import calendar
import re
from dataclasses import dataclass
from datetime import date, datetime, timedelta

from ..contracts import ContractSpec, RollRule
from ..sessions import session_open_utc

MONTH_CODES = {"F": 1, "G": 2, "H": 3, "J": 4, "K": 5, "M": 6,
               "N": 7, "Q": 8, "U": 9, "V": 10, "X": 11, "Z": 12}
_CODE_PATTERN = re.compile(r"^([A-Z0-9]+)([FGHJKMNQUVXZ])(\d{2})$")


@dataclass(frozen=True, order=True)
class Contract:
    year: int
    month: int
    root: str
    month_code: str

    @property
    def code(self) -> str:
        """Unambiguous project name, e.g. ESZ26. Also the cache key."""
        return f"{self.root}{self.month_code}{self.year % 100:02d}"

    @property
    def databento_symbol(self) -> str:
        """Databento raw symbols use a single year digit, e.g. ESZ6."""
        return f"{self.root}{self.month_code}{self.year % 10}"


def parse_contract_code(code: str) -> Contract:
    match = _CODE_PATTERN.match(code)
    if not match:
        raise ValueError(f"Not a contract code like ESZ26: '{code}'")
    root, month_code, year = match.groups()
    return Contract(2000 + int(year), MONTH_CODES[month_code], root, month_code)


def third_friday(year: int, month: int) -> date:
    first_weekday, _ = calendar.monthrange(year, month)
    first_friday = 1 + (calendar.FRIDAY - first_weekday) % 7
    return date(year, month, first_friday + 14)


def roll_date(year: int, month: int, rule: RollRule) -> date:
    return third_friday(year, month) - timedelta(days=rule.days_before_third_friday)


@dataclass(frozen=True)
class Segment:
    """Contract is the front month during [start, end)."""
    contract: Contract
    start: datetime
    end: datetime
    roll_date: date  # trading day on which this contract stops being front


def contracts_between(spec: ContractSpec, first_year: int, last_year: int) -> list[Contract]:
    code_to_month = {code: MONTH_CODES[code] for code in spec.roll.months}
    return [
        Contract(year, month, spec.symbol, code)
        for year in range(first_year, last_year + 1)
        for code, month in sorted(code_to_month.items(), key=lambda item: item[1])
    ]


def front_month_segments(spec: ContractSpec, start: datetime, end: datetime) -> list[Segment]:
    """Every front-month segment overlapping [start, end), each at its full length."""
    contracts = contracts_between(spec, start.year - 1, end.year + 1)
    segments: list[Segment] = []
    previous_switch: datetime | None = None
    for contract in contracts:
        rolled_on = roll_date(contract.year, contract.month, spec.roll)
        switch = session_open_utc(rolled_on, spec.session)
        if previous_switch is not None and switch > start and previous_switch < end:
            segments.append(Segment(contract, previous_switch, switch, rolled_on))
        previous_switch = switch
    return segments
