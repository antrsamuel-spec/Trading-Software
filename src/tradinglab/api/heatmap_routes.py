"""Liquidity heatmap endpoints (Phase 13, D-096). See orderflow/heatmap.py for the sources.

  POST /api/heatmap/sample  one order-book snapshot now (the chart calls it every few seconds while
                            it shows the book heatmap); returns the current book in price rows
  GET  /api/heatmap         the heatmap cells for a window: source=book (recorded snapshots) or
                            source=bands (Binance's daily depth archive)
"""
from __future__ import annotations

from datetime import date, datetime, timedelta, timezone

import pandas as pd
from fastapi import APIRouter, Query, Request

from ..contracts import get_contract
from ..data.errors import InvalidRequest
from ..data.schema import INTERVALS
from ..legal import require_data
from ..splits import split_book
from ..orderflow.heatmap import (BANDS_MAX_DAYS, BANDS_NEW_DAYS_PER_CALL, MAX_CELLS, RETENTION_DAYS, BookRecorder,
                                 DepthBands, band_cells, book_cells, check_window, interval_seconds)

BOOK_NOTES = [
    "Brighter = more resting orders (bids below the price, asks above), averaged over the sampled minutes of each bar.",
    "Recorded from Binance's order book only while a chart shows this heatmap; there is no free history of the full book.",
    "Resting orders can be cancelled at any moment: a bright level is not a promise that price will stop there.",
]
BAND_NOTES = [
    "Binance's daily depth archive: resting orders within 0.2, 1, 2, 3, 4 and 5 % of the price, about every 30 seconds.",
    "Coarse: six bands a side, drawn around each bar's typical price (high + low + close) / 3. Published the next day (UTC).",
    "Resting orders can be cancelled at any moment: a thick band is not a promise that price will stop there.",
]


def _spec(request: Request, symbol: str):
    spec = get_contract(request.app.state.service.contracts, symbol)
    if not spec.binance_symbol:
        raise InvalidRequest(f"The heatmap needs Binance's order book, so it is available for crypto markets only, not {spec.symbol}.")
    require_data("binance")  # D-091
    return spec


def _row(spec, row_size: float | None) -> float:
    row = row_size or spec.footprint_row_size or spec.tick_size
    if row < spec.tick_size - 1e-12:
        raise InvalidRequest(f"The row size must be at least one tick ({spec.tick_size:g}).")
    return float(row)


def _rows(rows: dict[int, float], row: float) -> list[list[float]]:
    return [[round(k * row, 10), round(q, 8)] for k, q in sorted(rows.items())]


def build_heatmap_router() -> APIRouter:
    router = APIRouter()

    @router.post("/api/heatmap/sample")
    def sample(request: Request, symbol: str = "BTC", row_size: float | None = None) -> dict:
        spec = _spec(request, symbol)
        recorder: BookRecorder = request.app.state.book_recorder
        row = _row(spec, row_size)
        snap = recorder.sample(spec.symbol, spec.binance_symbol, row)
        return {"symbol": spec.symbol, "as_of": snap.as_of.isoformat(), "row_size": row, "levels": snap.levels,
                "best_bid": snap.best_bid, "best_ask": snap.best_ask,
                "bids": _rows(snap.bids, row), "asks": _rows(snap.asks, row)}

    @router.get("/api/heatmap")
    def heatmap(request: Request, symbol: str = "BTC", interval: str = "5m", source: str = "book",
                start: datetime | None = None, end: datetime | None = None,
                row_size: float | None = None, days: int = Query(default=1, ge=1, le=60)) -> dict:
        spec = _spec(request, symbol)
        if interval not in INTERVALS:
            raise InvalidRequest(f"Unknown interval '{interval}'.")
        if source not in ("book", "bands"):
            raise InvalidRequest("source must be 'book' (recorded order book) or 'bands' (Binance's daily depth archive).")
        now = request.app.state.service.clock()
        end = (end or now).astimezone(timezone.utc)
        start = (start or end - timedelta(days=days)).astimezone(timezone.utc)
        check_window(start, end)
        step = interval_seconds(interval)
        base = {"symbol": spec.symbol, "interval": interval, "source": source,
                "window": {"start": start.isoformat(), "end": end.isoformat()}, "warnings": []}

        if source == "book":
            recorder: BookRecorder = request.app.state.book_recorder
            row = _row(spec, row_size)
            # Rows recorded before a share split belong to another scale of prices (D-146).
            splits = [s.at.to_pydatetime() for s in split_book().of(spec.binance_symbol or "")]
            minutes = recorder.minutes(spec.symbol, max([start, now - timedelta(days=RETENTION_DAYS), *splits]), end)
            cells = book_cells(minutes, step, row)
            if len(cells["t"]) > MAX_CELLS:
                raise InvalidRequest("Too much heatmap data for one chart: choose fewer days or a larger timeframe.")
            first = int(minutes["minute"].min()) if len(minutes) else None
            last = int(minutes["minute"].max()) if len(minutes) else None
            return {**base, "row_size": row, "unit": "USD", "cells": {k: cells[k] for k in ("t", "k", "v")},
                    "bar_minutes": cells["bar_minutes"],
                    "recorded": {"first": first, "last": last, "minutes": int(minutes["minute"].nunique()) if len(minutes) else 0,
                                 "retention_days": RETENTION_DAYS},
                    "notes": BOOK_NOTES}

        bands: DepthBands = request.app.state.depth_bands
        binance = spec.binance_symbol
        first_day = max(start.date(), end.date() - timedelta(days=BANDS_MAX_DAYS - 1))
        today = now.date()
        frames, pending, absent, fetched = [], [], [], 0
        day = end.date()
        while day >= first_day:   # newest first, so the visible end of the chart fills in first
            if day < today:
                cached = bands.cached(binance, day)
                if cached is None and fetched < BANDS_NEW_DAYS_PER_CALL:
                    fetched += 1
                    cached = bands.fetch(binance, day)
                    if cached is None:
                        absent.append(day)
                if cached is None and day not in absent:
                    pending.append(day)
                elif cached is False:
                    absent.append(day)
                elif isinstance(cached, pd.DataFrame):
                    frames.append(cached)
            day -= timedelta(days=1)
        frame = pd.concat(frames, ignore_index=True) if frames else pd.DataFrame({"ts": [], "pct": [], "notional": []})
        if len(frame):
            lo, hi = pd.Timestamp(start), pd.Timestamp(end)
            frame = frame[(frame["ts"] >= lo) & (frame["ts"] < hi)]
        cells = band_cells(frame, step)
        warnings = []
        if start.date() < first_day:
            warnings.append(f"Depth bands cover the last {BANDS_MAX_DAYS} days at most; earlier bars have none.")
        if today >= start.date():
            warnings.append("Today's depth archive is published tomorrow (UTC): the newest bars have no bands yet. "
                            "Switch to 'Order book (live)' for the current book.")
        if pending:
            warnings.append(f"Loading {len(pending)} more day(s) of Binance's depth archive; the heatmap fills in on each refresh.")
        published_absent = [d for d in absent if (today - d).days > 1]
        if published_absent:
            warnings.append(f"Binance has published no depth archive for {spec.symbol} on {len(published_absent)} of these day(s).")
        return {**base, "unit": "USD", "cells": cells, "pending_days": len(pending),
                "days_shown": len(frames), "warnings": warnings, "notes": BAND_NOTES}

    return router
