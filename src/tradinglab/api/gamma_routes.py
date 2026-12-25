"""Gamma levels endpoint (Phase 4). Every number returned is an ESTIMATE."""
from __future__ import annotations

import re

from fastapi import APIRouter, Query, Request
from fastapi.responses import Response

from ..legal import require_data
from ..contracts import get_contract
from ..data.errors import DataError, OptionsDataNotConfigured
from ..freshness import assess
from ..options.gamma import ASSUMPTIONS, gamma_levels
from ..options.recorder import CURRENCIES, books_of_day, recorded_times, summary

STRIKE_RANGE = 0.25  # strikes within +/-25% of the price are returned for display


class NoSuchRecord(DataError):
    http_status = 404
    code = "no_such_record"


def build_gamma_router() -> APIRouter:
    router = APIRouter()

    @router.get("/api/gamma")
    def gamma(request: Request, symbol: str = "BTC", max_days: int = Query(default=90, ge=1, le=400)) -> dict:
        svc = request.app.state.service
        spec = get_contract(svc.contracts, symbol)
        if not spec.options_source:
            raise OptionsDataNotConfigured(
                f"Options data not configured for {spec.symbol}. Gamma levels need the full options chain with "
                "open interest; no free source exists for CME options. BTC and ETH use Deribit's free data.")
        require_data("deribit")  # Deribit data and anything derived from it: personal use only (D-091)
        snapshot = request.app.state.options_source.snapshot(spec.options_currency)
        chain = snapshot.chain[snapshot.chain["years"] <= max_days / 365.0]
        levels = gamma_levels(chain, snapshot.spot)
        payload = levels.to_dict()
        low, high = snapshot.spot * (1 - STRIKE_RANGE), snapshot.spot * (1 + STRIKE_RANGE)
        payload["by_strike"] = [row for row in payload["by_strike"] if low <= row["strike"] <= high]
        payload.update({
            "estimate": True,
            "label": "ESTIMATE",
            "symbol": symbol,
            "source": spec.options_source,
            "max_days": max_days,
            "as_of": snapshot.as_of.isoformat(),
            "freshness": assess(snapshot.as_of, svc.clock(), spec.session).to_dict(),
            "assumptions": ASSUMPTIONS,
            "recording": {"active": request.app.state.gamma_recording,
                          **summary(request.app.state.gamma_root, spec.options_currency).to_dict()},
        })
        return payload

    # The hourly record of this computer for the options screens (D-144). The website has no server and no such file.
    @router.get("/feeds/option-books/{coin}.json")
    def recorded(request: Request, coin: str) -> dict:
        require_data("deribit")
        if coin not in CURRENCIES:
            raise NoSuchRecord(f"The server records {' and '.join(CURRENCIES)} only.")
        return {"coin": coin, "times": recorded_times(request.app.state.gamma_root, coin)}

    @router.get("/feeds/option-books/{coin}/{day}.json")
    def recorded_day(request: Request, coin: str, day: str) -> Response:
        require_data("deribit")
        if coin not in CURRENCIES or not re.fullmatch(r"\d{4}-\d{2}-\d{2}", day):
            raise NoSuchRecord("Ask for BTC or ETH and a day such as 2026-12-24.")
        return Response(books_of_day(request.app.state.gamma_root, coin, day), media_type="application/json")

    return router
