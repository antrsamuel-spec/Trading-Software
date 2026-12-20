"""Ranking backtest endpoints (D-135): load the data in short steps, then run."""
from __future__ import annotations

from typing import Literal

from fastapi import APIRouter, Request
from pydantic import BaseModel, Field

from ..backtest.ranking import RankingRules, report, run_ranking
from ..backtest.ranking_data import RankingData
from ..data.errors import InvalidRequest

MAX_DAYS = 2500


class RankingRequest(BaseModel):
    score: Literal["return", "funding", "volatility"] = "return"
    lookback: int = 21
    skip: int = 0
    hold: int = 7
    universe: int = 30
    picks: int = 6
    reverse: bool = False
    side: Literal["long_short", "long", "short"] = "long_short"
    weighting: Literal["equal", "inverse_vol"] = "equal"
    days: int = Field(default=365, ge=30, le=MAX_DAYS)
    capital: float = Field(default=100_000.0, gt=0, le=1e9)
    cost: float = Field(default=0.0007, ge=0, le=0.05)   # share of the traded value per trade: fee and slippage together


def _rules(body: RankingRequest) -> RankingRules:
    try:
        return RankingRules(**body.model_dump(exclude={"days", "capital", "cost"}))
    except ValueError as exc:
        raise InvalidRequest(str(exc)[:1].upper() + str(exc)[1:] + ".") from None


def build_ranking_router() -> APIRouter:
    router = APIRouter()

    @router.post("/api/ranking/step")
    def step(body: RankingRequest, request: Request) -> dict:
        """Downloads for a moment and says what is left; the page calls it until `ready`."""
        data: RankingData = request.app.state.ranking_data
        return data.step(_rules(body), body.days)

    @router.post("/api/ranking")
    def ranking(body: RankingRequest, request: Request) -> dict:
        data: RankingData = request.app.state.ranking_data
        rules = _rules(body)
        opens, close, dollars, funding, start, end = data.load(rules, body.days)
        try:
            result = run_ranking(rules, opens, close, dollars, funding, start, end, body.capital, body.cost)
        except ValueError as exc:
            raise InvalidRequest(str(exc)) from None
        out = report(rules, result, body.capital, body.cost)
        out["coins_loaded"], out["days"] = opens.shape[1], body.days
        if data.universe["as_of"] < str(end.date()):
            out["warnings"].append(f"The list of delisted coins ends on {data.universe['as_of']}. A coin that grew large and was "
                                   "delisted after that day can be missing, which flatters the result slightly.")
        return out

    return router
