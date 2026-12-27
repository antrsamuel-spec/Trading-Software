"""Research endpoints: one measure (Phase 9), one condition and many ideas at once (Phase 60)."""
from __future__ import annotations

from typing import Literal

from fastapi import APIRouter, Request
from pydantic import Field

from ..builder.indicators import CATALOGUE
from ..builder.spec import _check_operand, empty_definition, uses_alt, uses_markets, uses_orderflow
from ..data.errors import DataError, InvalidRequest
from ..data.schema import interval_delta
from ..research.events import MAX_HOLD, MAX_MARKETS, Loaded, check_section, study
from ..research.ideas import GROUPS, IDEAS
from ..research.scan import scan
from ..research.signal import DEFAULT_HORIZONS, analyse
from .backtest_routes import BacktestRequest, _config, _load, _load_orderflow, _warnings, with_alt, with_markets, with_payments


class SignalRequest(BacktestRequest):
    feature: dict
    horizons: list[int] = Field(default_factory=lambda: list(DEFAULT_HORIZONS), max_length=12)
    buckets: int = Field(default=5, ge=2, le=10)
    oos_fraction: float = Field(default=0.3, ge=0.1, le=0.5)
    trials: int = Field(default=1, ge=1, le=100_000)


class StudyRequest(BacktestRequest):
    symbols: list[str] = Field(default_factory=list, max_length=MAX_MARKETS - 1)   # further markets, tested together with `symbol`
    compare: Literal["any", "hour"] = "any"
    count: Literal["every", "first"] = "every"
    oos_fraction: float = Field(default=0.3, ge=0.1, le=0.5)


class EventsRequest(StudyRequest):
    section: dict
    hold: int = Field(default=12, ge=1, le=MAX_HOLD)
    direction: Literal["auto", "up", "down"] = "auto"
    trials: int = Field(default=1, ge=1, le=100_000)


class ScanRequest(StudyRequest):
    holds: list[int] = Field(default_factory=lambda: [12], min_length=1, max_length=3)
    groups: list[str] = Field(default_factory=list, max_length=len(GROUPS))
    positioning: bool = False


def load_markets(state, body: StudyRequest, default_days: dict[str, int], orderflow: bool, alt, others=()) -> tuple[list[Loaded], list[str]]:
    """The candles of every market with its payments. A further market that cannot be loaded is left out and named."""
    names = list(dict.fromkeys([body.symbol, *body.symbols]))
    loaded, notes = [], []
    for name in names:
        one = body.model_copy(update={"symbol": name})
        try:
            spec, data, bars = _load_orderflow(state, one) if orderflow else _load(state.service, one, default_days[body.interval])
            if alt:
                data, bars = with_alt(state, spec, data, bars, body.interval, alt)
            data, bars = with_markets(state, data, bars, one, others, default_days)
            data, bars = with_payments(state, spec, data, bars, body.interval, body.source)
        except DataError as exc:
            if name == body.symbol:
                raise
            notes.append(f"{name} is left out: {exc}")
            continue
        if bars.empty:
            if name == body.symbol:
                raise InvalidRequest(f"There are no candles of {name} in this period.")
            notes.append(f"{name} is left out: no candles in this period.")
            continue
        loaded.append(Loaded(name, bars, spec, _config(state.execution_config, one)))
        said = [w for w in _warnings(data, bars, spec, body.interval) if "commission" not in w]
        notes += said if len(names) == 1 else [f"{name}: {w}" for w in said]
    return loaded, list(dict.fromkeys(notes))


def build_research_router(default_days: dict[str, int]) -> APIRouter:
    router = APIRouter()

    @router.post("/api/signal")
    def signal(body: SignalRequest, request: Request) -> dict:
        try:
            _check_operand(body.feature, "Signal")
        except ValueError as exc:
            raise InvalidRequest(str(exc)) from None
        if body.feature.get("kind") != "indicator":
            raise InvalidRequest("Choose an indicator to test (a fixed number cannot predict anything).")
        ind = CATALOGUE[body.feature["id"]]
        state = request.app.state
        if ind.orderflow:
            spec, data, bars = _load_orderflow(state, body)
        else:
            spec, data, bars = _load(state.service, body, default_days[body.interval])
        if ind.alt:
            data, bars = with_alt(state, spec, data, bars, body.interval, ind.alt)
        if ind.other:
            data, bars = with_markets(state, data, bars, body, {str(body.feature.get("params", {}).get("market", "BTC"))}, default_days)
        config = _config(state.execution_config, body)
        try:
            out = analyse(bars, body.feature, spec, config, body.horizons, body.buckets, body.oos_fraction, body.trials)
        except ValueError as exc:
            raise InvalidRequest(str(exc)) from None
        out.update({"symbol": body.symbol, "interval": body.interval, "feature": body.feature,
                    "feature_label": ind.label, "warnings": [w for w in _warnings(data, bars, spec, body.interval)
                                                             if "commission" not in w]})
        return out

    @router.post("/api/events")
    def events(body: EventsRequest, request: Request) -> dict:
        """What followed after a condition came true, in one market or several together (D-147)."""
        try:
            section = check_section(body.section)
        except ValueError as exc:
            raise InvalidRequest(str(exc)) from None
        needs = {**empty_definition(), "long_entry": section}
        loaded, notes = load_markets(request.app.state, body, default_days, uses_orderflow(needs), uses_alt(needs), uses_markets(needs))
        try:
            out = study(loaded, section, body.hold, direction=body.direction, compare=body.compare, count=body.count, oos_fraction=body.oos_fraction, trials=body.trials)
        except ValueError as exc:
            raise InvalidRequest(str(exc)) from None
        return {**out, "symbol": body.symbol, "interval": body.interval, "warnings": notes}

    @router.get("/api/scan/ideas")
    def ideas() -> dict:
        return {"groups": list(GROUPS), "ideas": [{"id": i.id, "group": i.group, "name": i.name, "needs": i.needs, "section": i.section} for i in IDEAS]}

    @router.post("/api/study/load")
    def load_one(body: BacktestRequest, request: Request) -> dict:
        """Loads one market into this browser's store, so that a test over many can show how far it is."""
        loaded, _ = load_markets(request.app.state, StudyRequest(**body.model_dump()), default_days, False, ())
        return {"symbol": body.symbol, "bars": len(loaded[0].bars)}

    @router.post("/api/scan")
    def scan_all(body: ScanRequest, request: Request) -> dict:
        """Many ideas at once, and what luck alone would have shown (D-148)."""
        unknown = [g for g in body.groups if g not in GROUPS]
        if unknown:
            raise InvalidRequest(f"Unknown group: {', '.join(unknown)}")
        loaded, notes = load_markets(request.app.state, body, default_days, False, ("metrics", "funding", "dvol") if body.positioning else ())
        minutes = interval_delta(body.interval).total_seconds() / 60
        try:
            out = scan(loaded, body.holds, groups=body.groups, compare=body.compare, count=body.count, oos_fraction=body.oos_fraction, minutes=minutes, positioning=body.positioning)
        except ValueError as exc:
            raise InvalidRequest(str(exc)) from None
        return {**out, "symbol": body.symbol, "interval": body.interval, "warnings": notes}

    return router
