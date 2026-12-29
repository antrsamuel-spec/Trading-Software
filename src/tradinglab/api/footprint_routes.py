"""Footprint endpoint (Phase 3).

Two ways to choose the window, because Binance's two free sources differ so much
in speed (F-024):
  live      the last `minutes` (5 minutes to 24 hours) from the live feed, topped up incrementally.
            Up to 30 new minutes load while you wait; older hours load in the background,
            newest first, and the chart fills in on each refresh (D-086)
  past day  not offered in the app any more (D-131); kept for scripts/system_check.py, which compares
            an exact day with the candles: `date` + `start_hour` + `hours` (up to 24) from the daily files, which
            Binance publishes one or two mornings later (UTC) and which load in seconds
"""
from __future__ import annotations

from datetime import date, datetime, timedelta, timezone

import pandas as pd
from fastapi import APIRouter, Query, Request

from ..contracts import get_contract
from ..data.errors import DataLimitExceeded, InvalidRequest
from ..data.schema import interval_delta
from ..freshness import assess
from ..orderflow.footprint import build_footprint, row_ticks
from ..orderflow.trades import HOUR, MAX_LIVE_WINDOW_MINUTES, MAX_NEW_LIVE_MINUTES, TradeService

FOOTPRINT_INTERVALS = ("1m", "3m", "5m", "15m", "30m", "1h", "2h", "4h", "6h", "12h", "1d")
MAX_ROWS_PER_BAR = 400


def build_footprint_router() -> APIRouter:
    router = APIRouter()

    @router.get("/api/footprint")
    def footprint(request: Request, symbol: str = "BTC", interval: str = "5m",
                  minutes: int = Query(default=30, ge=5, le=MAX_LIVE_WINDOW_MINUTES),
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
            # A daily candle: today's, from midnight UTC (yesterday's would need more than 24 hours of trades).
            back = 0 if interval == "1d" else minutes
            start = pd.Timestamp(now - timedelta(minutes=back)).floor(delta).to_pydatetime()
        else:
            mode = "past day"
            start = datetime(day.year, day.month, day.day, start_hour, tzinfo=timezone.utc)
            end = min(start + timedelta(hours=hours), datetime(day.year, day.month, day.day, tzinfo=timezone.utc)
                      + timedelta(days=1))
            if start >= now:
                raise InvalidRequest("That day is in the future.")

        try:
            result = trades_service.get_trades(spec, start, end, defer=(mode == "live"))
        except DataLimitExceeded as exc:
            if day is None or trades_service.exact_day_available(spec, day):
                raise
            latest = trades_service.latest_exact_day(spec, day)
            hint = f"The newest complete day is {latest}." if latest else "Choose an earlier day."
            raise InvalidRequest(f"Binance has not published the trade file for {day} yet; files usually appear one or "
                                 f"two mornings later (UTC). {hint}") from exc
        if result.missing_hours:
            trades_service.history.schedule(spec, result.missing_hours)
        approx = pd.Timestamp(result.approximate_from) if result.approximate_from else None
        holes = [(pd.Timestamp(lo), pd.Timestamp(hi)) for lo, hi in result.gaps]
        bars = build_footprint(result.trades, spec, interval, size, pd.Timestamp(result.covered_until), approx,
                               since=pd.Timestamp(start), gaps=holes)
        if result.missing_hours:
            # Never show a bar that overlaps trades still being loaded: it would look complete but is not (F-087).
            bars = [b for b in bars if not any(b.time < hi and b.time + delta > lo for lo, hi in holes)]
        total_hours = max(1, int(((pd.Timestamp(end) - pd.Timestamp(start).floor("h")) / pd.Timedelta(hours=1)) + 0.999))
        loading = trades_service.history.pending(spec.symbol) if result.missing_hours else 0
        history = {"total_hours": total_hours, "missing_hours": len(result.missing_hours),
                   "ready_hours": total_hours - len(result.missing_hours), "loading": bool(result.missing_hours),
                   "eta_minutes": trades_service.history.eta_minutes(spec.symbol) if loading else 0,
                   "error": trades_service.history.last_error.get(spec.symbol)}
        widest = max((len(b.levels) for b in bars), default=0)
        if widest > MAX_ROWS_PER_BAR:
            raise InvalidRequest(f"A bar would need {widest} price rows; use a larger row size "
                                 f"(at most {MAX_ROWS_PER_BAR} rows per bar).")
        as_of = result.covered_until if len(result.trades) else None
        # Where the browser's live trade stream takes over (D-109): every trade before covered_until is in the
        # bars; the id of the last one, when it came from the live feed, numbers trades the way the stream does.
        last_live_id = None
        if len(result.trades) and approx is not None and result.trades["ts"].iloc[-1] >= approx:
            last_live_id = int(result.trades["trade_id"].iloc[-1])
        live_join = {"covered_until_ms": int(pd.Timestamp(result.covered_until).value // 1_000_000),
                     "last_trade_id": last_live_id} if mode == "live" else None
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
            "warnings": result.warnings + ([
                f"Loading {len(result.missing_hours)} older hour(s) of trades in the background (Binance's live feed is slow); "
                "the chart fills in on each refresh. Cumulative delta starts again after a missing stretch and says from when it counts."]
                if result.missing_hours else []),
            "history": history,
            "live_join": live_join,
            "notes": [
                "Ask = bought by aggressive buyers; Bid = sold by aggressive sellers; Delta = Ask - Bid.",
                "Cumulative delta restarts at each trading day (UTC midnight for crypto) and after trades that were not loaded.",
                "The newest bar is marked incomplete until all its trades are in.",
            ],
        }

    @router.delete("/api/footprint/history")
    def stop_history(request: Request, symbol: str = "BTC") -> dict:
        request.app.state.trade_service.history.cancel(symbol)
        return {"stopped": symbol}

    return router
