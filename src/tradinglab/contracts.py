"""Typed access to config/contracts.toml, holidays.toml and observed_rolls.toml."""
from __future__ import annotations

import tomllib
from dataclasses import dataclass, field
from datetime import date, datetime, time
from pathlib import Path
from zoneinfo import ZoneInfo

from .data.errors import UnknownSymbol
from .settings import CONFIG_DIR, CONFIG_FILE


def _parse_time(text: str) -> time:
    hour, minute = text.split(":")
    return time(int(hour), int(minute))


@dataclass(frozen=True)
class Holiday:
    """One exchange holiday. ``close`` None means the trading day does not exist."""
    day: date
    close: time | None
    trade_date: date | None
    sources: tuple[str, ...]


@dataclass(frozen=True)
class SessionSpec:
    name: str
    timezone: str
    open: time
    close: time
    rth_open: time
    rth_close: time
    holidays: dict[date, Holiday] = field(default_factory=dict, hash=False, compare=False)
    calendar_from: date | None = None
    calendar_to: date | None = None

    @property
    def tz(self) -> ZoneInfo:
        return ZoneInfo(self.timezone)

    def calendar_covers(self, day: date) -> bool:
        return (self.calendar_from is not None and self.calendar_to is not None
                and self.calendar_from <= day <= self.calendar_to)


@dataclass(frozen=True)
class RollRule:
    name: str
    months: tuple[str, ...]
    days_before_third_friday: int


@dataclass(frozen=True)
class ContractSpec:
    symbol: str
    name: str
    exchange: str
    tick_size: float
    tick_value: float
    yfinance_symbol: str
    yahoo_contract_suffix: str
    session: SessionSpec
    roll: RollRule

    @property
    def point_value(self) -> float:
        """Dollars per full point, derived so it cannot disagree with tick_value."""
        return self.tick_value / self.tick_size


@dataclass(frozen=True)
class ObservedRoll:
    """A contract switch found inside a provider's own continuous series."""
    provider_symbol: str
    first_bar_utc: datetime
    from_contract: str
    to_contract: str
    approx_gap_points: float
    evidence: str

    def to_dict(self) -> dict:
        return {"provider_symbol": self.provider_symbol, "first_bar_utc": self.first_bar_utc.isoformat(),
                "from_contract": self.from_contract, "to_contract": self.to_contract,
                "approx_gap_points": self.approx_gap_points, "evidence": self.evidence}


def _load_holidays(path: Path) -> dict[str, dict]:
    if not path.exists():
        return {}
    with path.open("rb") as handle:
        raw = tomllib.load(handle)
    calendars = {}
    for name, cfg in raw.get("calendar", {}).items():
        days = {}
        for row in cfg.get("day", []):
            day = date.fromisoformat(row["date"])
            close = None if row["close"] == "closed" else _parse_time(row["close"])
            trade_date = date.fromisoformat(row["trade_date"]) if "trade_date" in row else None
            days[day] = Holiday(day, close, trade_date, tuple(row.get("sources", [])))
        calendars[name] = {
            "holidays": days,
            "calendar_from": date.fromisoformat(cfg["covers_from"]),
            "calendar_to": date.fromisoformat(cfg["covers_to"]),
        }
    return calendars


def load_contracts(path: Path = CONFIG_FILE, holidays_path: Path | None = None) -> dict[str, ContractSpec]:
    with path.open("rb") as handle:
        raw = tomllib.load(handle)
    calendars = _load_holidays(holidays_path or path.parent / "holidays.toml")

    sessions = {
        name: SessionSpec(
            name=name,
            timezone=cfg["timezone"],
            open=_parse_time(cfg["open"]),
            close=_parse_time(cfg["close"]),
            rth_open=_parse_time(cfg["rth_open"]),
            rth_close=_parse_time(cfg["rth_close"]),
            **calendars.get(name, {}),
        )
        for name, cfg in raw["session"].items()
    }
    rolls = {
        name: RollRule(name, tuple(cfg["months"]), int(cfg["days_before_third_friday"]))
        for name, cfg in raw["roll"].items()
    }
    return {
        symbol: ContractSpec(
            symbol=symbol,
            name=cfg["name"],
            exchange=cfg["exchange"],
            tick_size=float(cfg["tick_size"]),
            tick_value=float(cfg["tick_value"]),
            yfinance_symbol=cfg["yfinance_symbol"],
            yahoo_contract_suffix=cfg["yahoo_contract_suffix"],
            session=sessions[cfg["session"]],
            roll=rolls[cfg["roll"]],
        )
        for symbol, cfg in raw["contract"].items()
    }


def load_observed_rolls(path: Path = CONFIG_DIR / "observed_rolls.toml") -> list[ObservedRoll]:
    if not path.exists():
        return []
    with path.open("rb") as handle:
        raw = tomllib.load(handle)
    return [
        ObservedRoll(row["provider_symbol"], datetime.fromisoformat(row["first_bar_utc"].replace("Z", "+00:00")),
                     row["from_contract"], row["to_contract"], float(row["approx_gap_points"]), row["evidence"])
        for row in raw.get("roll", [])
    ]


def get_contract(contracts: dict[str, ContractSpec], symbol: str) -> ContractSpec:
    try:
        return contracts[symbol]
    except KeyError:
        raise UnknownSymbol(
            f"Unknown symbol '{symbol}'. Configured symbols: {', '.join(sorted(contracts))}. "
            "Add new ones in config/contracts.toml."
        ) from None
