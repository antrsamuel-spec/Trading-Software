"""Two-leg backtest endpoints (D-136): load the data in short steps, then run."""
from __future__ import annotations

from typing import Literal

from fastapi import APIRouter, Request
from pydantic import BaseModel, Field

from ..backtest.two_legs import TwoLegRules, report, run_two_legs
from ..backtest.two_legs_data import TwoLegData
from ..contracts import get_contract
from ..data.errors import InvalidRequest

MAX_DAYS = 2500


class TwoLegRequest(BaseModel):
    symbol: str
    mode: Literal["always", "signal"] = "always"
    lookback: int = 7
    enter: float = 0.10
    leave: float = 0.0
    leverage: float = 2.0
    refill: float = 0.5
    maintenance: float = 0.01
    days: int = Field(default=365, ge=7, le=MAX_DAYS)
    capital: float = Field(default=10_000.0, gt=0, le=1e9)
    spot_cost: float = Field(default=0.0012, ge=0, le=0.05)   # share of the traded value: fee and slippage together
    perp_cost: float = Field(default=0.0007, ge=0, le=0.05)


def _rules(body: TwoLegRequest) -> TwoLegRules:
    try:
        return TwoLegRules(**body.model_dump(exclude={"symbol", "days", "capital", "spot_cost", "perp_cost"}))
    except ValueError as exc:
        raise InvalidRequest(str(exc)[:1].upper() + str(exc)[1:] + ".") from None


def _market(request: Request, symbol: str) -> str:
    spec = get_contract(request.app.state.service.contracts, symbol)
    if not spec.binance_symbol or spec.expires:
        raise InvalidRequest(f"{symbol} has no perpetual on Binance.")
    return spec.binance_symbol


def build_two_leg_router() -> APIRouter:
    router = APIRouter()

    @router.post("/api/two-legs/step")
    def step(body: TwoLegRequest, request: Request) -> dict:
        data: TwoLegData = request.app.state.two_leg_data
        return data.step(_market(request, body.symbol), _rules(body).lookback, body.days)

    @router.post("/api/two-legs")
    def two_legs(body: TwoLegRequest, request: Request) -> dict:
        data: TwoLegData = request.app.state.two_leg_data
        rules, market = _rules(body), _market(request, body.symbol)
        spot, perp, mark, funding, start, end = data.load(market, rules.lookback, body.days)
        try:
            result = run_two_legs(rules, spot, perp, mark, funding, start, end, body.capital, body.spot_cost, body.perp_cost)
        except ValueError as exc:
            raise InvalidRequest(str(exc)) from None
        return report(rules, result, body.symbol, funding, body.capital, body.spot_cost, body.perp_cost)

    return router
