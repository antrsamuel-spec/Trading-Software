"""The engine running inside the visitor's browser (D-092).

The whole Python engine runs unchanged under Pyodide (CPython compiled to WebAssembly) in a
Web Worker. This module holds the few things that differ from the server:

* IN_BROWSER: true under Pyodide (sys.platform == "emscripten").
* patch_for_browser(): Pyodide has no threads. FastAPI runs ordinary route functions in a
  thread pool through anyio.to_thread.run_sync; here they run directly. urllib requests are
  served by the browser (pyodide-http), so Binance and Deribit are fetched from the visitor's
  own browser.
* exchange_contracts(): contracts for every Binance USD-M USDT perpetual, built from Binance's
  market list (D-093): coins, and since D-145 stocks, funds, metals, energy and currencies; BTC
  and ETH keep their curated settings from config/contracts.toml (footprint rows, options for gamma).
* create_browser_app(): the same FastAPI app, with the Binance services only.
* asgi_request(): calls the app in-process, the way an HTTP server would.
"""
from __future__ import annotations

import json
import math
import sys
import time
from dataclasses import replace
from datetime import date, datetime, timezone
from pathlib import Path
from typing import Any

from .home_hours import home_markets

IN_BROWSER = sys.platform == "emscripten"
EXCHANGE_INFO_URL = "https://fapi.binance.com/fapi/v1/exchangeInfo"
PRICES_URL = "https://fapi.binance.com/fapi/v1/ticker/price"
MARKETS_TTL = 6 * 3600.0
MARKETS_VERSION = 3


def patch_for_browser() -> None:
    """Run thread-pool work directly and let the browser carry urllib requests."""
    import anyio.to_thread

    async def run_sync(func, *args, abandon_on_cancel=False, cancellable=None, limiter=None):
        return func(*args)

    anyio.to_thread.run_sync = run_sync
    try:
        import pyodide_http
        pyodide_http.patch_all()
    except ImportError:  # Node test runs: no browser XHR, and no network either
        return
    import urllib.request
    urllib.request.urlopen = checked_urlopen(urllib.request.urlopen)


def checked_urlopen(inner):
    """pyodide-http returns HTTP errors as if they were answers; raise them, as urllib does (F-074)."""
    import urllib.error

    def urlopen(url, *args, **kwargs):
        target = getattr(url, "full_url", url)
        try:
            response = inner(url, *args, **kwargs)
        except OSError:
            raise
        except Exception as exc:  # a JavaScript error: no connection, blocked or timed out
            raise urllib.error.URLError(str(exc)) from exc
        if response.status >= 400:
            raise urllib.error.HTTPError(target, response.status, response.reason or "", response.headers, response)
        return response

    return urlopen


# ---- contracts from Binance's market list ---------------------------------------------------

def _nice_row(price: float, tick: float) -> float:
    """A footprint row of about 2/10,000 of the price, on a 1-2-5 scale, as a whole number of ticks."""
    if price <= 0 or tick <= 0:
        return tick
    target = price * 2e-4
    exp = math.floor(math.log10(target))
    best = min((m * 10 ** e for e in (exp - 1, exp, exp + 1) for m in (1, 2, 5)), key=lambda v: abs(math.log(v / target)))
    ticks = max(1, round(best / tick))
    return float(f"{ticks * tick:.12g}")


# What a contract follows (Binance's "underlyingType") and the market whose hours matter for it (config/home_hours.toml).
HOME = {"EQUITY": "us_stocks", "HK_EQUITY": "hk_stocks", "KR_EQUITY": "kr_stocks", "TW_EQUITY": "tw_stocks", "CN_EQUITY": "cn_stocks",
        "COMMODITY": "metals_energy", "FX": "currencies"}


# Binance's names for contracts with an end date.
DATED = ("CURRENT_QUARTER", "NEXT_QUARTER")


def _day(s: dict, field: str) -> date | None:
    try:
        return datetime.fromtimestamp(int(s[field]) / 1000, tz=timezone.utc).date()
    except (KeyError, TypeError, ValueError, OSError, OverflowError):
        return None


def exchange_contracts(exchange_info: dict, prices: dict[str, float], curated: dict) -> dict:
    """ContractSpec for every TRADING perpetual and dated future in USDT; curated specs (BTC, ETH) take precedence.

    Contracts on stocks, metals and so on ("TRADIFI_PERPETUAL") that exist only in USDC are taken too; where both
    exist, the one in USDT is far busier. The fee is the usual one of the coins: Binance says that these contracts
    cost less, but publishes the rate only on a page a program cannot read, so tests lean to the careful side.
    """
    from .contracts import ContractSpec
    session = next(iter(curated.values())).session
    markets = home_markets()
    symbols = [s for s in exchange_info.get("symbols", []) if s.get("status") == "TRADING"]
    in_usdt = {s.get("baseAsset") for s in symbols if s.get("quoteAsset") == "USDT" and s.get("contractType") == "TRADIFI_PERPETUAL"}

    def wanted(s: dict) -> bool:
        if s.get("contractType") == "PERPETUAL":
            return s.get("quoteAsset") == "USDT"
        if s.get("contractType") in DATED:
            return s.get("quoteAsset") == "USDT" and s.get("underlyingType") == "COIN" and _day(s, "deliveryDate") is not None
        return s.get("contractType") == "TRADIFI_PERPETUAL" and (
            s.get("quoteAsset") == "USDT" or (s.get("quoteAsset") == "USDC" and s.get("baseAsset") not in in_usdt))

    out = {}
    for s in sorted((x for x in symbols if wanted(x)), key=lambda x: (x.get("contractType") in DATED, x.get("contractType") != "PERPETUAL")):   # coins first, dated last
        filters = {f["filterType"]: f for f in s.get("filters") or []}
        tick = float(filters.get("PRICE_FILTER", {}).get("tickSize", 0) or 0)
        step = float(filters.get("LOT_SIZE", {}).get("stepSize", 0) or 0)
        if tick <= 0 or step <= 0:
            continue
        expires = _day(s, "deliveryDate") if s.get("contractType") in DATED else None
        if expires:   # BTCUSDT_261225 -> BTC_261225
            symbol = s["symbol"].replace("USDT_", "_")
        else:
            symbol = s["symbol"][:-4] if s["symbol"].endswith(("USDT", "USDC")) else s["symbol"]
        if symbol in out:   # a stock with a coin's ticker must not replace the coin
            symbol += "_STOCK"
        tags = tuple(t for t in s.get("underlyingSubType") or [] if t not in ("Crypto", "TradFi"))
        kind = s.get("underlyingType") or "COIN"
        home = markets.get(HOME.get(kind, ""))
        facts = {"base_asset": s.get("baseAsset"), "tags": tags, "underlying": kind, "listed": _day(s, "onboardDate"), "expires": expires}
        what = f"futures ending {expires.day} {expires:%b %Y}" if expires else "perpetual"
        spec = ContractSpec(
            symbol=symbol, name=f"{s.get('baseAsset', symbol)} {what} (Binance USD-M)", exchange="Binance",
            tick_size=tick, tick_value=tick, session=replace(session, home=home) if home else session, sources=("binance",),
            binance_symbol=s["symbol"], quantity_step=step, commission_model="percent", commission_rate_per_side=0.0005,
            trade_source="binance", footprint_row_size=_nice_row(prices.get(s["symbol"], 0.0), tick),
            positioning_source=None if expires else "binance", **facts,
        )
        if symbol in curated:
            spec = replace(curated[symbol], **facts)
        out[symbol] = spec
    for symbol, spec in curated.items():   # never lose BTC/ETH if Binance's list is incomplete
        out.setdefault(symbol, spec)
    return out


def _fetch_json(url: str) -> Any:
    import urllib.request
    request = urllib.request.Request(url, headers={"Accept": "application/json"})
    with urllib.request.urlopen(request, timeout=30) as response:
        return json.loads(response.read().decode("utf-8"))


def load_markets(cache_file: Path, now: float | None = None) -> tuple[dict, dict[str, float]]:
    """Binance's market list and last prices, cached for six hours (one request each)."""
    now = time.time() if now is None else now
    if cache_file.exists():
        try:
            cached = json.loads(cache_file.read_text(encoding="utf-8"))
            # Lists from before D-145 do not say what a contract follows.
            if now - cached["fetched"] < MARKETS_TTL and cached.get("version") == MARKETS_VERSION:
                return cached["info"], cached["prices"]
        except (OSError, ValueError, KeyError):
            pass
    try:
        info = _fetch_json(EXCHANGE_INFO_URL)
        prices = {p["symbol"]: float(p["price"]) for p in _fetch_json(PRICES_URL)}
    except Exception:
        if cache_file.exists():   # offline: an older list beats none
            cached = json.loads(cache_file.read_text(encoding="utf-8"))
            return cached["info"], cached["prices"]
        raise
    slim = {"symbols": [{k: s.get(k) for k in ("symbol", "baseAsset", "quoteAsset", "contractType", "status", "underlyingType", "underlyingSubType",
                                               "onboardDate", "deliveryDate", "filters")}
                        for s in info.get("symbols", [])]}
    cache_file.parent.mkdir(parents=True, exist_ok=True)
    cache_file.write_text(json.dumps({"version": MARKETS_VERSION, "fetched": now, "info": slim, "prices": prices}), encoding="utf-8")
    return slim, prices


# ---- the app ------------------------------------------------------------------------------

def create_browser_app():
    """The usual FastAPI app with Binance bars and trades (D-093).

    Starts with the curated contracts (BTC, ETH) and makes no third-party request: the full
    market list is only loaded by connect_markets(), after the visitor has agreed that their
    browser contacts Binance and Deribit (D-094).
    """
    from .api.app import create_app
    from .contracts import load_contracts
    from .data.adapters.binance_adapter import BinanceBarAdapter
    from .data.cache import BarCache
    from .data.service import MarketDataService
    from .orderflow.trades import BinanceTradeAdapter, TradeService
    from .settings import cache_root
    curated = {k: v for k, v in load_contracts().items() if "binance" in v.sources}
    service = MarketDataService(dict(curated), {"binance": BinanceBarAdapter()}, BarCache(cache_root()))
    trades = TradeService({"binance": BinanceTradeAdapter()}, cache_root() / "trades")
    app = create_app(service, trade_service=trades, record_gamma=False, public_access=False, browser=True)
    app.state.curated = curated
    return app


def connect_markets(app) -> int:
    """Load Binance's list of perpetuals and make every one available. Returns the count."""
    from .settings import cache_root
    info, prices = load_markets(cache_root() / "markets.json")
    contracts = exchange_contracts(info, prices, app.state.curated)
    app.state.service.contracts.clear()
    app.state.service.contracts.update(contracts)
    return len(contracts)


async def background_step(app) -> str:
    """A short piece of background work while the page is idle (no threads in the browser).

    Returns "idle" (nothing to do), "more" (part of an hour), "ok" (an hour stored) or "error" (wait before retrying).
    """
    from .data import binance_http
    history = app.state.trade_service.history
    if not history.has_pending():
        own = app.state.local_history               # the user's own long history (D-137)
        if not binance_http.paused():
            await own.prefetch()
        return own.step()
    if binance_http.paused():
        return "error"   # close to Binance's limit: leave the rest of it to the charts
    status = history.slice_step()
    return "idle" if status == "done" else status


async def asgi_request(app, method: str, target: str, body: bytes = b"", headers: dict[str, str] | None = None,
                       host: str = "engine.local", client: tuple[str, int] = ("127.0.0.1", 0)) -> tuple[int, dict[str, str], bytes]:
    """One HTTP-style request to the ASGI app, in-process. Returns (status, headers, body)."""
    path, _, query = target.partition("?")
    given = {k.lower(): v for k, v in (headers or {}).items()}
    hdrs = [(b"host", given.pop("host", host).encode())] + [(k.encode(), v.encode()) for k, v in given.items()]
    if body:
        hdrs.append((b"content-length", str(len(body)).encode()))
    scope = {"type": "http", "asgi": {"version": "3.0"}, "http_version": "1.1", "method": method.upper(), "scheme": "http",
             "path": path, "raw_path": path.encode(), "query_string": query.encode(), "root_path": "", "headers": hdrs,
             "client": client, "server": (host, 80)}
    sent = False
    status, out_headers, chunks = 500, {}, []

    async def receive():
        nonlocal sent
        if not sent:
            sent = True
            return {"type": "http.request", "body": body, "more_body": False}
        return {"type": "http.disconnect"}

    async def send(message):
        nonlocal status
        if message["type"] == "http.response.start":
            status = message["status"]
            out_headers.update({k.decode("latin-1"): v.decode("latin-1") for k, v in message.get("headers", [])})
        elif message["type"] == "http.response.body":
            chunks.append(message.get("body", b""))

    await app(scope, receive, send)
    return status, out_headers, b"".join(chunks)


def run_sync(coro):
    """Drive a coroutine to completion without an event loop (tests under Pyodide/Node only).

    Works because the engine's request path never waits for real I/O inside a coroutine.
    """
    try:
        while True:
            coro.send(None)
    except StopIteration as done:
        return done.value
