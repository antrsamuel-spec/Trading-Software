"""Signal research lab endpoint (Phase 9)."""
from __future__ import annotations

from fastapi import APIRouter, Request
from pydantic import Field

from ..builder.indicators import CATALOGUE
from ..builder.spec import _check_operand
from ..data.errors import InvalidRequest
from ..research.signal import DEFAULT_HORIZONS, analyse
from .backtest_routes import BacktestRequest, _config, _load, _load_orderflow, _warnings, with_alt


class SignalRequest(BacktestRequest):
    feature: dict
    horizons: list[int] = Field(default_factory=lambda: list(DEFAULT_HORIZONS), max_length=12)
    buckets: int = Field(default=5, ge=2, le=10)
    oos_fraction: float = Field(default=0.3, ge=0.1, le=0.5)
    trials: int = Field(default=1, ge=1, le=100_000)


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
        config = _config(state.execution_config, body)
        try:
            out = analyse(bars, body.feature, spec, config, body.horizons, body.buckets, body.oos_fraction, body.trials)
        except ValueError as exc:
            raise InvalidRequest(str(exc)) from None
        out.update({"symbol": body.symbol, "interval": body.interval, "feature": body.feature,
                    "feature_label": ind.label, "warnings": [w for w in _warnings(data, bars, spec, body.interval)
                                                             if "commission" not in w]})
        return out

    return router
