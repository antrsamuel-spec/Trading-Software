"""Research endpoints: one measure (Phase 9), one condition and many ideas at once (Phase 60)."""
from __future__ import annotations

from typing import Literal

import pandas as pd
from fastapi import APIRouter, Request
from pydantic import Field

from ..altdata import cftc, money
from ..altdata.service import COT_FIELDS
from ..builder.indicators import CATALOGUE
from ..builder.spec import _check_operand, empty_definition, uses_alt, uses_cot, uses_markets, uses_money, uses_orderflow, uses_spot
from ..data.errors import DataError, InvalidRequest
from ..data.schema import interval_delta
from ..research.events import MAX_HOLD, MAX_MARKETS, Loaded, check_section, study
from ..research.ideas import GROUPS, IDEAS
from ..research.scan import scan
from ..research.signal import DEFAULT_HORIZONS, analyse
from .backtest_routes import BacktestRequest, _config, _load, _load_orderflow, _warnings, with_alt, with_cot, with_markets, with_money, with_payments, with_spot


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
    since: str | None = Field(default=None, max_length=40)     # a locked test: what came after this candle (D-156)


class ScanRequest(StudyRequest):
    holds: list[int] = Field(default_factory=lambda: [12], min_length=1, max_length=3)
    groups: list[str] = Field(default_factory=list, max_length=len(GROUPS))
    positioning: bool = False


def load_markets(state, body: StudyRequest, default_days: dict[str, int], orderflow: bool, alt, others=(), reports=(), spot=False, money=()) -> tuple[list[Loaded], list[str]]:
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
            data, bars = with_cot(state, data, bars, body.interval, reports)
            data, bars = with_money(state, data, bars, body.interval, money)
            if spot:
                data, bars = with_spot(state, spec, data, bars, body.interval, body.source)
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
        named = {str(body.feature.get("params", {}).get("market", "BTC"))}
        if ind.other:
            data, bars = with_markets(state, data, bars, body, named, default_days)
        if ind.cot:
            data, bars = with_cot(state, data, bars, body.interval, named)
        if ind.money:
            key = f"wiki:{next(iter(named))}" if ind.money == "wiki" else ind.money
            data, bars = with_money(state, data, bars, body.interval, {key})
        if ind.spot:
            data, bars = with_spot(state, spec, data, bars, body.interval, body.source)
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
        loaded, notes = load_markets(request.app.state, body, default_days, uses_orderflow(needs), uses_alt(needs), uses_markets(needs), uses_cot(needs), uses_spot(needs), uses_money(needs))
        try:
            out = study(loaded, section, body.hold, direction=body.direction, compare=body.compare, count=body.count, oos_fraction=body.oos_fraction, trials=body.trials, since=body.since)
        except ValueError as exc:
            raise InvalidRequest(str(exc)) from None
        return {**out, "symbol": body.symbol, "interval": body.interval, "warnings": notes}

    @router.get("/api/cot")
    def cot_markets() -> dict:
        return {"markets": [{"name": n, "title": r.title, "kind": r.kind} for n, r in cftc.MARKETS.items()]}

    @router.get("/api/cot/{name}")
    def cot_reports(name: str, request: Request) -> dict:
        """Every report of one market since 2023, with the moment it became public (D-151)."""
        found = cftc.market(name)
        frame = request.app.state.alt_service.cot(name)
        rows = [{"report": r.report.strftime("%Y-%m-%d"), "published": int(at.timestamp()),
                 **{k: (None if pd.isna(getattr(r, k)) else round(float(getattr(r, k)), 3)) for k in ("oi", *COT_FIELDS)}}
                for at, r in frame.iterrows()]
        return {"name": name, "title": found.title, "kind": found.kind, "rows": rows}

    def money_rows(request: Request, key: str) -> list[dict]:
        """Only what could be used by now, so that a page shows what a test would have seen (D-153)."""
        frame = request.app.state.alt_service.money(key)
        now = pd.Timestamp(request.app.state.service.clock())
        frame = frame[frame.index <= now]
        return [{"at": int(at.timestamp()), **{k: round(float(v), 3) for k, v in row.items()}} for at, row in frame.iterrows()]

    @router.get("/api/money/liquidity")
    def liquidity(request: Request) -> dict:
        return {"rows": money_rows(request, "liquidity")}

    @router.get("/api/money/fear")
    def fear_greed(request: Request) -> dict:
        return {"rows": money_rows(request, "fear")}

    @router.get("/api/money/attention/{name}")
    def attention(name: str, request: Request) -> dict:
        return {"name": name.upper(), "articles": list(money.subject(name)), "rows": money_rows(request, f"wiki:{name.upper()}")}

    @router.get("/api/money/subjects")
    def subjects() -> dict:
        return {"names": list(money.SUBJECTS)}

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
