"""FastAPI application: OHLCV JSON endpoints plus the static web UI.

Timestamps in responses are UTC. `time` fields are Unix seconds at the bar OPEN.
"""
from __future__ import annotations

import mimetypes
import os
from contextlib import asynccontextmanager
from collections import OrderedDict
from datetime import datetime, timedelta, timezone
from pathlib import Path

import pandas as pd
from fastapi import FastAPI, Query, Request
from fastapi.responses import HTMLResponse, JSONResponse
from fastapi.staticfiles import StaticFiles

from .. import __version__
from ..backtest.config import load_execution_config
from .backtest_routes import build_router
from ..contracts import get_contract, load_contracts, load_observed_rolls
from ..legal import (PublicAccessMiddleware, access_code_path, current_access, load_or_create_access_code,
                     load_settings, PROVIDER_NAMES)
from ..backtest.ranking_data import RankingData
from ..backtest.two_legs_data import TwoLegData
from ..data.history import HistoryStore
from ..altdata.archive import LocalHistory
from ..data.adapters.binance_adapter import BinanceBarAdapter
from ..data.adapters.databento_adapter import DatabentoAdapter
from ..data.adapters.yfinance_adapter import YFinanceAdapter, YFinanceContractAdapter
from ..orderflow.trades import BinanceTradeAdapter, TradeService
from .footprint_routes import build_footprint_router
from .gamma_routes import build_gamma_router
from .heatmap_routes import build_heatmap_router
from ..orderflow.heatmap import BookRecorder, DepthBands
from .builder_routes import build_builder_router
from .cache_routes import build_cache_router
from .economy_routes import FIRST_REAL_YEAR, REAL_URL, EnergyWeek, TreasuryYields, build_economy_router
from .portfolio_routes import build_portfolio_router
from .ranking_routes import build_ranking_router
from .two_leg_routes import build_two_leg_router
from .history_routes import build_history_router
from .research_routes import build_research_router
from ..options.deribit import DeribitOptions
from ..options.recorder import GammaRecorder
from ..altdata.service import AltDataService
from ..data.cache import BarCache
from ..data.errors import DataError
from ..data import keeper
from ..data.errors import DataLimitExceeded, NoDataAvailable
from ..data.resample import BY_DATE, base_of
from ..data.schema import INTERVALS, interval_delta
from ..data.service import DEFAULT_SOURCE, MarketDataService
from ..freshness import assess
from ..home_hours import home_markets
from ..splits import split_book
from ..quality import gap_report
from ..sessions import classify_bars
from ..settings import MAX_STALENESS_MINUTES, cache_root, web_dist_dir

FRONTEND_MISSING_PAGE = """<!doctype html><meta charset="utf-8"><title>Frontend not built</title>
<body style="font-family:system-ui;background:#0f1318;color:#dfe5ec;padding:2rem">
<h1>The web interface has not been built</h1>
<p>The API is running, but the React interface needs Node.js 20.19+ or 22.12+ to build.</p>
<p>Install Node.js from nodejs.org, then stop this server and run <code>python run.py</code> again.</p>
</body>"""

# Windows can map .js to text/plain in the registry, and browsers refuse to run
# a module script served as text/plain: the page stays blank (F-017).
mimetypes.add_type("text/javascript", ".js")
mimetypes.add_type("text/javascript", ".mjs")
mimetypes.add_type("text/css", ".css")

DEFAULT_LOOKBACK_DAYS = {"1m": 5, "3m": 10, "5m": 20, "15m": 45, "30m": 45, "1h": 180, "2h": 365, "4h": 365, "6h": 365, "12h": 720, "1d": 720, "1w": 720, "1M": 720}
# Offered in the UI. Yahoo's limits cap each list (D-011).
LOOKBACK_OPTIONS = {
    "1m": [1, 2, 5, 10, 20, 29],
    "3m": [1, 2, 5, 10, 20],
    "5m": [2, 5, 10, 20, 40, 59],
    "15m": [5, 10, 20, 45, 59],
    # Built from shorter bars, which need a little history before the window: stay inside Yahoo's limits.
    "30m": [5, 10, 20, 45, 58],
    "1h": [30, 90, 180, 365, 729],
    "2h": [30, 90, 180, 365, 720],
    "4h": [90, 180, 365, 720],
    "6h": [90, 180, 365, 720],
    "12h": [180, 365, 720],
    "1d": [180, 365, 720],
    "1w": [180, 365, 720],
    "1M": [180, 365, 720],
}
# Binance has no such limit: longer tests on slower bars (D-137).
LONG_LOOKBACK = {"1h": [1095, 2190], "2h": [1095, 2190], "4h": [1095, 2190], "6h": [1095, 2190], "12h": [1095, 2190], "1d": [1095, 2190], "1w": [1095, 2190], "1M": [1095, 2190]}


def build_default_service() -> MarketDataService:
    contracts = load_contracts()
    suffixes = {symbol: spec.yahoo_contract_suffix for symbol, spec in contracts.items() if spec.yahoo_contract_suffix}
    adapters = {
        "yfinance": YFinanceAdapter(),
        "yfinance-contracts": YFinanceContractAdapter(suffixes),
        "databento": DatabentoAdapter(),
        "binance": BinanceBarAdapter(),
    }
    return MarketDataService(contracts, adapters, BarCache(cache_root()), observed_rolls=load_observed_rolls())


def build_default_trade_service() -> TradeService:
    return TradeService({"binance": BinanceTradeAdapter()}, cache_root() / "trades")


def describe_symbol(c) -> dict:
    return {"symbol": c.symbol, "name": c.name, "exchange": c.exchange, "tick_size": c.tick_size,
            "tick_value": c.tick_value, "point_value": c.point_value, "sources": list(c.sources),
            "default_source": c.default_source, "quantity_step": c.quantity_step,
            "commission_model": c.commission_model, "commission_rate_per_side": c.commission_rate_per_side,
            "has_trade_data": c.trade_source is not None, "footprint_row_size": c.footprint_row_size,
            "always_open": c.session.always_open, "has_options_data": c.options_source is not None,
            "has_positioning_data": c.positioning_source is not None,
            "base_asset": c.base_asset or c.symbol, "tags": list(c.tags),
            # The live order-book heatmap connects to Binance's stream for this market (D-098).
            "binance_symbol": c.binance_symbol,
            # What it follows, the market whose hours matter for it, and its first day (D-145).
            "underlying": c.underlying, "home_market": c.session.home.id if c.session.home else None,
            "listed": c.listed.isoformat() if c.listed else None,
            "expires": c.expires.isoformat() if c.expires else None}


def _bars_payload(bars: pd.DataFrame, spec, provisional: bool = False, interval: str = "") -> list[dict]:
    if bars is None or bars.empty:
        return []
    classified = classify_bars(bars.index, spec.session)
    seconds = bars.index.asi8 // 1_000_000_000
    if interval in BY_DATE:
        # A daily, weekly or monthly bar is whole trading days: label it by its first trade date (D-085).
        days = [d.strftime("%Y-%m-%d") if pd.notna(d) else None for d in classified["trading_day"]]
        sessions = ["day"] * len(bars)
    else:
        days = [None] * len(bars)
        sessions = classified["session"].to_numpy()
    return [
        {"time": int(t), "open": float(o), "high": float(h), "low": float(l),
         "close": float(c), "volume": float(v), "session": str(s), "provisional": provisional,
         **({"trade_date": d} if d else {})}
        for t, o, h, l, c, v, s, d in zip(
            seconds, bars["open"], bars["high"], bars["low"], bars["close"], bars["volume"], sessions, days
        )
    ]


def create_app(service: MarketDataService | None = None, web_dir: Path | None = None,
               trade_service: TradeService | None = None, options_source=None,
               record_gamma: bool | None = None, alt_service: AltDataService | None = None,
               public_access: bool | None = None, legal_settings=None, access_code: str | None = None,
               browser: bool = False, book_recorder: BookRecorder | None = None,
               depth_bands: DepthBands | None = None, ranking_data: RankingData | None = None,
               two_leg_data: TwoLegData | None = None) -> FastAPI:
    # The real app (started with no arguments) records gamma snapshots hourly (D-061);
    # tests pass their own services and never record. TRADING_RECORD_GAMMA=0 turns it off.
    if record_gamma is None:
        record_gamma = service is None and os.environ.get("TRADING_RECORD_GAMMA", "1") != "0"
    recorder: list[GammaRecorder] = []
    # Public-access rules (D-091): on in the real app; tests switch them on explicitly.
    if public_access is None:
        public_access = service is None
    settings = legal_settings or load_settings()
    code_created = False
    if access_code is None and public_access:
        access_code, code_created = load_or_create_access_code()

    @asynccontextmanager
    async def lifespan(app_: FastAPI):
        if public_access and access_code:
            where = "set by TRADING_ACCESS_CODE" if os.environ.get("TRADING_ACCESS_CODE") else f"saved in {access_code_path()}"
            print(f"Owner access code for the public site: {access_code}  ({where}{', new' if code_created else ''}; "
                  "send it as the X-Access-Code header to this server's API; the web interface runs its own engine in the browser, D-092)", flush=True)
        if record_gamma:
            rec = GammaRecorder(app_.state.options_source, cache_root() / "gamma_snapshots")
            rec.start()
            recorder.append(rec)
        yield
        for rec in recorder:
            rec.stop()

    app = FastAPI(title="OBRIUM", version=__version__, lifespan=lifespan)
    app.add_middleware(PublicAccessMiddleware, settings=settings, code=access_code, enforce=bool(public_access))
    app.state.legal = settings
    app.state.gamma_root = cache_root() / "gamma_snapshots"
    app.state.alt_service = alt_service or AltDataService(cache_root() / "alt")
    app.state.gamma_recording = bool(record_gamma)
    app.state.service = service or build_default_service()
    app.state.trade_service = trade_service or build_default_trade_service()
    app.state.execution_config = load_execution_config()
    app.state.results = OrderedDict()
    app.include_router(build_router(DEFAULT_LOOKBACK_DAYS))
    app.include_router(build_footprint_router())
    if browser:
        app.include_router(build_cache_router())
    app.state.options_source = options_source or DeribitOptions()
    app.include_router(build_gamma_router())
    # Liquidity heatmap (D-096): recorded order book and Binance's daily depth archive.
    app.state.book_recorder = book_recorder or BookRecorder(cache_root() / "book", clock=app.state.service.clock)
    app.state.depth_bands = depth_bands or DepthBands(cache_root() / "depth_bands", clock=app.state.service.clock)
    app.include_router(build_heatmap_router())
    app.include_router(build_builder_router())
    # US Treasury yields for the terminal (D-126).
    app.state.treasury = TreasuryYields()
    app.state.treasury_real = TreasuryYields(url=REAL_URL, first=FIRST_REAL_YEAR)
    app.state.energy = EnergyWeek()
    app.include_router(build_economy_router())
    app.include_router(build_portfolio_router(DEFAULT_LOOKBACK_DAYS))
    # Daily candles and funding per coin, only ever added to (D-135).
    app.state.history = HistoryStore(cache_root() / "history")
    app.state.ranking_data = ranking_data or RankingData(app.state.history, clock=app.state.service.clock)
    app.state.ranking_data.other_markets = lambda: {c.binance_symbol for c in app.state.service.contracts.values()
                                                    if c.binance_symbol and c.underlying not in (None, "COIN")}
    app.include_router(build_ranking_router())
    # Spot against perpetual (D-136): the same local history.
    app.state.two_leg_data = two_leg_data or TwoLegData(app.state.history, app.state.ranking_data, clock=app.state.service.clock)
    app.include_router(build_two_leg_router())
    # The user's own long history of open interest and funding (D-137).
    ranking_source: RankingData = app.state.ranking_data
    app.state.local_history = LocalHistory(app.state.history, app.state.alt_service.positioning, ranking_source._funding, ranking_source._wait,
                                           clock=app.state.service.clock)
    app.state.alt_service.history = app.state.local_history
    app.include_router(build_history_router())
    app.include_router(build_research_router(DEFAULT_LOOKBACK_DAYS))

    @app.exception_handler(DataError)
    async def handle_data_error(_: Request, exc: DataError) -> JSONResponse:
        return JSONResponse(status_code=exc.http_status, content={"error": exc.code, "message": str(exc)})

    @app.get("/api/legal")
    def legal() -> dict:
        """Operator details and text versions for the Legal tab (public: that is what an imprint is)."""
        return app.state.legal.to_public_dict()

    @app.get("/api/access")
    def access() -> dict:
        """How the server sees this request: lets the owner check the public site (LG-32)."""
        a = current_access()
        public = list(a.public_sources)
        return {"remote": a.remote, "owner": a.owner, "reason": a.reason, "read_only": a.read_only,
                "public_sources": public, "owner_only_sources": [p for p in PROVIDER_NAMES if p not in public],
                "code_configured": bool(access_code)}

    @app.get("/api/health")
    def health() -> dict:
        return {"status": "ok", "version": __version__}

    @app.get("/api/meta")
    def meta() -> dict:
        svc: MarketDataService = app.state.service
        return {
            "symbols": [describe_symbol(c) for c in svc.contracts.values()],
            "intervals": list(INTERVALS),
            "sources": svc.describe_sources(),
            "default_source": svc.default_source,
            "max_staleness_minutes": MAX_STALENESS_MINUTES,
            "lookback_options": {k: v + (LONG_LOOKBACK.get(k, []) if browser else []) for k, v in LOOKBACK_OPTIONS.items()},
            "default_lookback_days": DEFAULT_LOOKBACK_DAYS,
            "home_markets": {name: m.to_dict() for name, m in home_markets().items()},
            # Older prices of these contracts are converted (D-146).
            "splits": [s.to_dict() for s in split_book().all()], "splits_checked_until": int(split_book().checked_until.timestamp()),
        }

    @app.get("/api/bars")
    def bars(
        symbol: str = "ES",
        interval: str = "5m",
        source: str = DEFAULT_SOURCE,
        days: int | None = Query(default=None, ge=1, le=2200),
        provisional: bool = False,
        end: int | None = Query(default=None, ge=0, description="older candles: the range ends here (epoch seconds)"),
    ) -> dict:
        svc: MarketDataService = app.state.service
        interval_delta(interval)
        spec = get_contract(svc.contracts, symbol)
        now = svc.clock()
        lookback = days if days is not None else DEFAULT_LOOKBACK_DAYS.get(interval) or DEFAULT_LOOKBACK_DAYS[base_of(interval)]
        until = now if end is None else min(now, datetime.fromtimestamp(end, timezone.utc))
        try:
            result = svc.get_bars(symbol, interval, source, until - timedelta(days=lookback), until,
                                  include_provisional=provisional and end is None)
        except (NoDataAvailable, DataLimitExceeded):
            if end is None:
                raise
            return {"symbol": symbol, "interval": interval, "source": source, "bars": [], "warnings": []}   # nothing older
        if browser and end is not None:
            keeper.keep_within_limit(svc.cache.store.root)
        return {
            "symbol": result.symbol,
            "interval": result.interval,
            "source": result.source,
            "continuity": result.continuity,
            "back_adjusted": result.back_adjusted,
            "rolls": [record.to_dict() for record in result.rolls],
            "observed_rolls": [roll.to_dict() for roll in result.observed_rolls],
            "bars": _bars_payload(result.bars, spec, interval=interval)
                    + _bars_payload(result.provisional, spec, provisional=True, interval=interval),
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

    if browser:  # D-092: the page itself is the static site; the engine only answers /api
        return app
    dist = web_dir or web_dist_dir()
    if (dist / "index.html").exists():
        app.mount("/", StaticFiles(directory=dist, html=True), name="web")
    else:
        @app.get("/", response_class=HTMLResponse)
        def frontend_missing() -> str:
            return FRONTEND_MISSING_PAGE
    return app
