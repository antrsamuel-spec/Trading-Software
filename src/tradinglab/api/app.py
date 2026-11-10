"""FastAPI application: OHLCV JSON endpoints plus the static web UI.

Timestamps in responses are UTC. `time` fields are Unix seconds at the bar OPEN.
"""
from __future__ import annotations

from datetime import datetime, timedelta, timezone

import pandas as pd
from fastapi import FastAPI, Query, Request
from fastapi.responses import JSONResponse
from fastapi.staticfiles import StaticFiles

from .. import __version__
from ..contracts import get_contract, load_contracts, load_observed_rolls
from ..data.adapters.databento_adapter import DatabentoAdapter
from ..data.adapters.yfinance_adapter import YFinanceAdapter, YFinanceContractAdapter
from ..data.cache import BarCache
from ..data.errors import DataError
from ..data.schema import INTERVALS, interval_delta
from ..data.service import DEFAULT_SOURCE, MarketDataService
from ..freshness import assess
from ..quality import gap_report
from ..sessions import classify_bars
from ..settings import MAX_STALENESS_MINUTES, WEB_DIR, cache_root

DEFAULT_LOOKBACK_DAYS = {"1m": 5, "5m": 20, "15m": 45, "1h": 180}
# Offered in the UI. Yahoo's limits cap each list (D-011).
LOOKBACK_OPTIONS = {
    "1m": [1, 2, 5, 10, 20, 29],
    "5m": [2, 5, 10, 20, 40, 59],
    "15m": [5, 10, 20, 45, 59],
    "1h": [30, 90, 180, 365, 729],
}


def build_default_service() -> MarketDataService:
    contracts = load_contracts()
    suffixes = {symbol: spec.yahoo_contract_suffix for symbol, spec in contracts.items()}
    adapters = {
        "yfinance": YFinanceAdapter(),
        "yfinance-contracts": YFinanceContractAdapter(suffixes),
        "databento": DatabentoAdapter(),
    }
    return MarketDataService(contracts, adapters, BarCache(cache_root()), observed_rolls=load_observed_rolls())


def _bars_payload(bars: pd.DataFrame, spec, provisional: bool = False) -> list[dict]:
    if bars is None or bars.empty:
        return []
    sessions = classify_bars(bars.index, spec.session)["session"].to_numpy()
    seconds = bars.index.asi8 // 1_000_000_000
    return [
        {"time": int(t), "open": float(o), "high": float(h), "low": float(l),
         "close": float(c), "volume": int(v), "session": str(s), "provisional": provisional}
        for t, o, h, l, c, v, s in zip(
            seconds, bars["open"], bars["high"], bars["low"], bars["close"], bars["volume"], sessions
        )
    ]


def create_app(service: MarketDataService | None = None) -> FastAPI:
    app = FastAPI(title="Trading Research Platform", version=__version__)
    app.state.service = service or build_default_service()

    @app.exception_handler(DataError)
    async def handle_data_error(_: Request, exc: DataError) -> JSONResponse:
        return JSONResponse(status_code=exc.http_status, content={"error": exc.code, "message": str(exc)})

    @app.get("/api/health")
    def health() -> dict:
        return {"status": "ok", "version": __version__}

    @app.get("/api/meta")
    def meta() -> dict:
        svc: MarketDataService = app.state.service
        return {
            "symbols": [
                {"symbol": c.symbol, "name": c.name, "exchange": c.exchange, "tick_size": c.tick_size,
                 "tick_value": c.tick_value, "point_value": c.point_value}
                for c in svc.contracts.values()
            ],
            "intervals": list(INTERVALS),
            "sources": svc.describe_sources(),
            "default_source": DEFAULT_SOURCE,
            "max_staleness_minutes": MAX_STALENESS_MINUTES,
            "lookback_options": LOOKBACK_OPTIONS,
            "default_lookback_days": DEFAULT_LOOKBACK_DAYS,
        }

    @app.get("/api/bars")
    def bars(
        symbol: str = "ES",
        interval: str = "5m",
        source: str = DEFAULT_SOURCE,
        days: int | None = Query(default=None, ge=1, le=1000),
        provisional: bool = False,
    ) -> dict:
        svc: MarketDataService = app.state.service
        interval_delta(interval)
        spec = get_contract(svc.contracts, symbol)
        now = svc.clock()
        lookback = days if days is not None else DEFAULT_LOOKBACK_DAYS[interval]
        result = svc.get_bars(symbol, interval, source, now - timedelta(days=lookback), now,
                              include_provisional=provisional)
        return {
            "symbol": result.symbol,
            "interval": result.interval,
            "source": result.source,
            "continuity": result.continuity,
            "back_adjusted": result.back_adjusted,
            "rolls": [record.to_dict() for record in result.rolls],
            "observed_rolls": [roll.to_dict() for roll in result.observed_rolls],
            "bars": _bars_payload(result.bars, spec) + _bars_payload(result.provisional, spec, provisional=True),
            "freshness": assess(result.as_of, svc.clock(), spec.session).to_dict(),
            "quality": gap_report(result.bars, interval, spec.session).to_dict(),
            "cache": result.stats.to_dict(),
            "warnings": result.warnings,
        }

    @app.get("/api/freshness")
    def freshness(symbol: str = "ES", as_of: datetime | None = None) -> dict:
        """Re-assess the data the page is showing, using the server clock. No provider call."""
        svc: MarketDataService = app.state.service
        spec = get_contract(svc.contracts, symbol)
        if as_of is not None and as_of.tzinfo is None:
            as_of = as_of.replace(tzinfo=timezone.utc)
        return assess(as_of, svc.clock(), spec.session).to_dict()

    app.mount("/", StaticFiles(directory=WEB_DIR, html=True), name="web")
    return app
