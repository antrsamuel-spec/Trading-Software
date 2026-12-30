"""Typed access to config/contracts.toml, holidays.toml and observed_rolls.toml."""
from __future__ import annotations

import tomllib
from dataclasses import dataclass, field
from datetime import date, datetime, time
from pathlib import Path
from zoneinfo import ZoneInfo

from .data.errors import UnknownSymbol
from .home_hours import HomeMarket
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
    open: time = time(0, 0)
    close: time = time(0, 0)
    rth_open: time = time(0, 0)
    rth_close: time = time(0, 0)
    holidays: dict[date, Holiday] = field(default_factory=dict, hash=False, compare=False)
    calendar_from: date | None = None
    calendar_to: date | None = None
    always_open: bool = False      # 24/7 markets such as crypto
    annualization_days: int = 252  # periods per year for the Sharpe ratio
    home: HomeMarket | None = field(default=None, hash=False, compare=False)  # 24/7 contract on a market that closes (D-145)

    @property
    def tz(self) -> ZoneInfo:
        return ZoneInfo(self.timezone)

    def calendar_covers(self, day: date) -> bool:
        if self.always_open:
            return True  # nothing to model: the market never closes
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
    session: SessionSpec
    sources: tuple[str, ...]
    roll: RollRule | None = None                 # None: perpetual, never rolls
    yfinance_symbol: str | None = None
    yahoo_contract_suffix: str | None = None
    binance_symbol: str | None = None
    quantity_step: float = 1.0                   # smallest tradable quantity
    commission_model: str = "per_contract"       # or "percent" of the fill's value
    commission_rate_per_side: float = 0.0        # used by the "percent" model
    trade_source: str | None = None              # None: footprints not configured
    footprint_row_size: float | None = None      # price step of one footprint row
    options_source: str | None = None            # None: gamma levels not configured
    options_currency: str | None = None
    positioning_source: str | None = None          # None: no positioning data (Phase 9)
    base_asset: str | None = None                  # crypto: the coin, e.g. "SOL" (D-093)
    tags: tuple[str, ...] = ()                     # crypto: Binance's categories, e.g. ("Layer-1",) (D-093)
    underlying: str | None = None                  # Binance: what it follows, e.g. "COIN", "EQUITY", "COMMODITY" (D-145)
    listed: date | None = None                     # Binance: first day of trading (D-145)
    expires: date | None = None                    # a dated future: the day it ends (D-196)

    @property
    def point_value(self) -> float:
        """Dollars per full point, derived so it cannot disagree with tick_value."""
        return self.tick_value / self.tick_size

    @property
    def default_source(self) -> str:
        return self.sources[0]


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

    sessions = {}
    for name, cfg in raw["session"].items():
        times = {key: _parse_time(cfg[key]) for key in ("open", "close", "rth_open", "rth_close") if key in cfg}
        sessions[name] = SessionSpec(
            name=name,
            timezone=cfg["timezone"],
            always_open=bool(cfg.get("always_open", False)),
            annualization_days=int(cfg.get("annualization_days", 252)),
            **times,
            **calendars.get(name, {}),
        )
    rolls = {
        name: RollRule(name, tuple(cfg["months"]), int(cfg["days_before_third_friday"]))
        for name, cfg in raw["roll"].items()
    }
    contracts = {}
    for symbol, cfg in raw["contract"].items():
        model = cfg.get("commission_model", "per_contract")
        if model not in ("per_contract", "percent"):
            raise ValueError(f"{symbol}: commission_model must be per_contract or percent, got {model!r}")
        contracts[symbol] = ContractSpec(
            symbol=symbol,
            name=cfg["name"],
            exchange=cfg["exchange"],
            tick_size=float(cfg["tick_size"]),
            tick_value=float(cfg["tick_value"]),
            session=sessions[cfg["session"]],
            sources=tuple(cfg["sources"]),
            roll=rolls[cfg["roll"]] if "roll" in cfg else None,
            yfinance_symbol=cfg.get("yfinance_symbol"),
            yahoo_contract_suffix=cfg.get("yahoo_contract_suffix"),
            binance_symbol=cfg.get("binance_symbol"),
            quantity_step=float(cfg.get("quantity_step", 1.0)),
            commission_model=model,
            commission_rate_per_side=float(cfg.get("commission_rate_per_side", 0.0)),
            trade_source=cfg.get("trade_source"),
            footprint_row_size=float(cfg["footprint_row_size"]) if "footprint_row_size" in cfg else None,
            options_source=cfg.get("options_source"),
            options_currency=cfg.get("options_currency"),
            positioning_source=cfg.get("positioning_source"),
        )
    return contracts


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
