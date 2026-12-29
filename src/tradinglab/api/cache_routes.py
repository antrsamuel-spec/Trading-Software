"""The downloaded data of the engine in the browser (brief item 24). Not offered by the server: it would let a
visitor delete the owner's files."""
from __future__ import annotations

from pathlib import Path

from fastapi import APIRouter, Request
from pydantic import BaseModel, Field

from ..data import keeper


class CacheChange(BaseModel):
    limit_mb: int | None = Field(default=None, ge=50, le=5000)
    clear: bool = False


def build_cache_router() -> APIRouter:
    router = APIRouter()

    def root(request: Request) -> Path:
        return request.app.state.service.cache.store.root

    def seen(where: Path) -> dict:
        return {"bytes": keeper.used(where), "limit_mb": keeper.limit_mb(where)}

    @router.get("/api/cache")
    def look(request: Request) -> dict:
        keeper.keep_within_limit(root(request))
        return seen(root(request))

    @router.post("/api/cache")
    def change(body: CacheChange, request: Request) -> dict:
        where = root(request)
        if body.limit_mb is not None:
            keeper.set_limit_mb(where, body.limit_mb)
        if body.clear:
            keeper.clear(where)
        else:
            keeper.keep_within_limit(where)
        return seen(where)

    return router
