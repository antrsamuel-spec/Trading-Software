"""Footprint endpoint (Phase 3).

Two ways to choose the window, because Binance's two free sources differ so much
in speed (F-024):
  live      the last `minutes` (5 to 30) from the live feed, topped up incrementally
  past day  `date` + `start_hour` + `hours` (up to 24) from the daily files, which
            Binance publishes the next morning (UTC) and which load in seconds
"""
from __future__ import annotations

from datetime import date, datetime, timedelta, timezone

import pandas as pd
from fastapi import APIRouter, Query, Request

from ..contracts import get_contract
from ..data.errors import InvalidRequest
from ..data.schema import interval_delta
from ..freshness import assess
from ..orderflow.footprint import build_footprint, row_ticks
from ..orderflow.trades import MAX_NEW_LIVE_MINUTES, TradeService

FOOTPRINT_INTERVALS = ("1m", "5m", "15m", "1h")
MAX_ROWS_PER_BAR = 400


def build_footprint_router() -> APIRouter:
    router = APIRouter()

    @router.get("/api/footprint")
    def footprint(request: Request, symbol: str = "BTC", interval: str = "5m",
                  minutes: int = Query(default=30, ge=5, le=MAX_NEW_LIVE_MINUTES),
                  day: date | None = Query(default=None, alias="date"),
                  start_hour: int = Query(default=0, ge=0, le=23),
                  hours: int = Query(default=24, ge=1, le=24),
                  row_size: float | None = None) -> dict:
        svc = request.app.state.service
        trades_service: TradeService = request.app.state.trade_service
        spec = get_contract(svc.contracts, symbol)
        trades_service.adapter_for(spec)  # raises "trade data not configured" for CME symbols
        if interval not in FOOTPRINT_INTERVALS:
            raise InvalidRequest(f"Footprints support {', '.join(FOOTPRINT_INTERVALS)}; got '{interval}'.")
        delta = interval_delta(interval)
        size = row_size or spec.footprint_row_size or spec.tick_size
        row_ticks(spec, size)  # reject a bad row size before downloading anything
        now = trades_service.clock()

        if day is None:
            mode = "live"
            end = now
            start = pd.Timestamp(now - timedelta(minutes=minutes)).floor(delta).to_pydatetime()
            # Flooring to the bar can add up to one bar; stay inside the live limit.
            if (end - start) > timedelta(minutes=MAX_NEW_LIVE_MINUTES):
                start = pd.Timestamp(now - timedelta(minutes=minutes)).ceil(delta).to_pydatetime()
        else:
            mode = "past day"
            start = datetime(day.year, day.month, day.day, start_hour, tzinfo=timezone.utc)
            end = min(start + timedelta(hours=hours), datetime(day.year, day.month, day.day, tzinfo=timezone.utc)
                      + timedelta(days=1))
            if start >= now:
                raise InvalidRequest("That day is in the future.")

        result = trades_service.get_trades(spec, start, end)
        approx = pd.Timestamp(result.approximate_from) if result.approximate_from else None
        bars = build_footprint(result.trades, spec, interval, size, pd.Timestamp(result.covered_until), approx)
        widest = max((len(b.levels) for b in bars), default=0)
        if widest > MAX_ROWS_PER_BAR:
            raise InvalidRequest(f"A bar would need {widest} price rows; use a larger row size "
                                 f"(at most {MAX_ROWS_PER_BAR} rows per bar).")
        as_of = result.covered_until if len(result.trades) else None
        return {
            "symbol": symbol,
            "interval": interval,
            "mode": mode,
            "window": {"start": start.isoformat(), "end": end.isoformat()},
            "row_size": size,
            "quantity_step": spec.quantity_step,
            "source": spec.trade_source,
            "bars": [b.to_dict() for b in bars],
            "trades": len(result.trades),
            "freshness": assess(as_of, now, spec.session).to_dict(),
            "cache": {"hours_from_cache": result.hours_from_cache,
                      "hours_from_daily_files": result.hours_from_daily_files,
                      "hours_from_live": result.hours_from_live},
            "warnings": result.warnings,
            "notes": [
                "Ask = bought by aggressive buyers; Bid = sold by aggressive sellers; Delta = Ask - Bid.",
                "Cumulative delta restarts at each trading day (UTC midnight for crypto).",
                "The newest bar is marked incomplete until all its trades are in.",
            ],
        }

    return router
