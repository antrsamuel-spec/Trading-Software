"""Your own long history of open interest and funding (D-137): which coins are kept, loading, and reading them."""
from __future__ import annotations

import anyio.to_thread
from fastapi import APIRouter, Request
from fastapi.responses import PlainTextResponse
from pydantic import BaseModel

from ..altdata.archive import LocalHistory
from ..contracts import get_contract
from ..data.errors import InvalidRequest


class Coin(BaseModel):
    symbol: str


def build_history_router() -> APIRouter:
    router = APIRouter()

    def names(request: Request) -> dict[str, str]:
        return {c.binance_symbol: s for s, c in request.app.state.service.contracts.items() if c.binance_symbol}

    def market(request: Request, symbol: str) -> str:
        spec = get_contract(request.app.state.service.contracts, symbol)
        if not spec.binance_symbol:
            raise InvalidRequest(f"{symbol} has no perpetual on Binance.")
        return spec.binance_symbol

    def listing(request: Request) -> dict:
        own: LocalHistory = request.app.state.local_history
        known = names(request)
        return {"coins": [{**own.state(b), "symbol": known.get(b, b.removesuffix("USDT"))} for b in own.followed()]}

    @router.get("/api/history")
    def kept(request: Request) -> dict:
        return listing(request)

    @router.post("/api/history/follow")
    def follow(body: Coin, request: Request) -> dict:
        request.app.state.local_history.follow(market(request, body.symbol))
        return listing(request)

    @router.post("/api/history/unfollow")
    def unfollow(body: Coin, request: Request) -> dict:
        request.app.state.local_history.unfollow(market(request, body.symbol))
        return listing(request)

    @router.post("/api/history/step")
    async def step(body: Coin, request: Request) -> dict:
        """A short piece of loading for one coin while its page is open."""
        own: LocalHistory = request.app.state.local_history
        b = market(request, body.symbol)
        if b not in own.followed():
            raise InvalidRequest(f"{body.symbol} is not kept yet.")
        await own.prefetch([b])
        status = await anyio.to_thread.run_sync(lambda: own.step([b]))
        return {"status": status, "coin": {**own.state(b), "symbol": body.symbol}}

    @router.get("/api/history/daily")
    def daily(symbol: str, request: Request) -> dict:
        return request.app.state.local_history.daily(market(request, symbol))

    @router.get("/api/history/csv")
    def csv(symbol: str, kind: str, request: Request) -> PlainTextResponse:
        if kind not in ("oi", "funding"):
            raise InvalidRequest("kind must be oi or funding")
        return PlainTextResponse(request.app.state.local_history.csv(market(request, symbol), kind), media_type="text/csv")

    return router
