"""Legal settings and public access rules (D-091).

Who is asking: a request is LOCAL only when it comes from this computer (loopback address),
asks for localhost/127.0.0.1 by name, and carries no forwarding headers. Everything else
(requests relayed by Vercel or Tailscale Funnel) is a PUBLIC visitor. The owner proves
who they are with an access code sent as the X-Access-Code header.

Public visitors without the code:
  * cannot see data whose licence only allows the owner's personal use (Yahoo, Deribit,
    Databento; Binance unless config/legal.toml lists it as public), see Notes/Legal LG-18..21;
  * cannot save or delete strategies and portfolios (read-only), LG-32;
  * are rate limited, LG-33.

Every response gets the security headers (LG-33). The rules are enforced only in the real app;
tests build apps with their own services and switch the rules on explicitly.
"""
from __future__ import annotations

import re
import contextvars
import hmac
import ipaddress
import os
import secrets
import threading
import time
import tomllib
from collections import defaultdict, deque
from dataclasses import dataclass, field
from pathlib import Path

from .data.errors import DataError
from .settings import CONFIG_DIR, data_home

LEGAL_CONFIG = CONFIG_DIR / "legal.toml"
ACCESS_CODE_ENV = "TRADING_ACCESS_CODE"
ACCESS_HEADER = "x-access-code"

# Data source (adapter name or feed) -> licence holder.
PROVIDER_OF = {"yfinance": "yahoo", "yfinance-contracts": "yahoo", "databento": "databento", "binance": "binance",
               "deribit": "deribit"}
PROVIDER_NAMES = {"yahoo": "Yahoo Finance", "binance": "Binance", "deribit": "Deribit", "databento": "Databento"}
# Never public, whatever the settings say: their terms allow personal use only.
ALWAYS_PRIVATE = {"yahoo", "deribit", "databento"}

LOCAL_HOSTS = {"localhost", "127.0.0.1", "::1", "[::1]"}
FORWARDING_HEADERS = ("x-forwarded-for", "x-forwarded-host", "forwarded", "x-real-ip", "x-vercel-id",
                      "x-vercel-forwarded-for", "tailscale-funnel-request", "tailscale-ingress-src")
WRITE_ROUTES = (("PUT", "/api/builder/strategies"), ("DELETE", "/api/builder/strategies/"),
                ("PUT", "/api/portfolios"), ("DELETE", "/api/portfolios/"))

# Vite inlines small font files as data: URIs, hence font-src data: (found by the browser check).
# The engine runs in the browser (D-092): WebAssembly needs 'wasm-unsafe-eval', the worker needs worker-src,
# and the visitor's browser fetches market data from Binance and Deribit (D-094) coin supply from CoinLore (D-125)
# and economic figures from the BIS, the ECB, Frankfurter and the US Bureau of Labor Statistics (D-126).
SECURITY_HEADERS = {
    "content-security-policy": ("default-src 'self'; script-src 'self' 'wasm-unsafe-eval'; style-src 'self' 'unsafe-inline'; "
                                "img-src 'self' data: blob:; media-src 'self' blob:; font-src 'self' data:; "
                                "connect-src 'self' http://127.0.0.1:* http://localhost:* https://fapi.binance.com wss://fstream.binance.com https://data.binance.vision https://data-api.binance.vision https://www.deribit.com wss://www.deribit.com https://api.coinlore.net https://stats.bis.org https://data-api.ecb.europa.eu https://api.frankfurter.dev https://publicreporting.cftc.gov https://api.fiscaldata.treasury.gov https://api.alternative.me https://wikimedia.org https://api.bls.gov"
                                # Rates, growth, maps, pictures from space, straits and ships (D-144).
                                " https://markets.newyorkfed.org https://api.db.nomics.world https://gibs.earthdata.nasa.gov https://eonet.gsfc.nasa.gov https://earthquake.usgs.gov"
                                " https://services9.arcgis.com https://meri.digitraffic.fi https://earth-search.aws.element84.com https://sentinel-cogs.s3.us-west-2.amazonaws.com"
                                " https://public.api.bsky.app wss://jetstream.us-east.bsky.network wss://jetstream.us-west.bsky.network https://*.supabase.co; "
                                "worker-src 'self'; object-src 'none'; base-uri 'self'; frame-ancestors 'none'; form-action 'self'"),
    "x-content-type-options": "nosniff",
    "referrer-policy": "no-referrer",
    "x-frame-options": "DENY",
    "permissions-policy": "camera=(), microphone=(), geolocation=(), payment=(), usb=(), interest-cohort=()",
    "cross-origin-opener-policy": "same-origin",
}
# A sign-in service on this computer (the browser check runs one, D-138). Never on the website.
if re.fullmatch(r"http://127\.0\.0\.1:\d{2,5}", os.environ.get("SUPABASE_URL", "")):
    SECURITY_HEADERS["content-security-policy"] = SECURITY_HEADERS["content-security-policy"].replace("connect-src 'self'", f"connect-src 'self' {os.environ['SUPABASE_URL']}")

RATE_WINDOW = 300.0
CODE_WINDOW = 900.0
CODE_TRIES = 10


class OwnerOnlyData(DataError):
    http_status = 403
    code = "owner_only_data"


class ReadOnly(DataError):
    http_status = 403
    code = "read_only"


# ---- settings -----------------------------------------------------------------------------

@dataclass
class LegalSettings:
    operator: dict = field(default_factory=dict)
    site: dict = field(default_factory=dict)
    public_sources: list[str] = field(default_factory=list)
    read_only: bool = True
    rate_limit: int = 300
    versions: dict = field(default_factory=dict)

    REQUIRED = ("name", "address", "email", "country")

    def missing(self) -> list[str]:
        return [k for k in self.REQUIRED if not str(self.operator.get(k, "")).strip()]

    def to_public_dict(self) -> dict:
        operator = {k: str(self.operator.get(k, "")).strip() for k in ("name", "address", "email", "country", "content_responsible")}
        operator["content_responsible"] = operator["content_responsible"] or operator["name"]
        country = operator["country"]
        return {
            "operator": operator,
            "governing_law": str(self.site.get("governing_law", "")).strip() or (f"the law of {country}" if country else ""),
            "commercial": bool(self.site.get("commercial", False)),
            "public_sources": self.public_sources,
            "versions": {"terms": str(self.versions.get("terms", "1.0")), "privacy": str(self.versions.get("privacy", "1.0")),
                         "updated": str(self.versions.get("updated", ""))},
            "complete": not self.missing(),
            "missing": self.missing(),
        }


def load_settings(path: Path = LEGAL_CONFIG) -> LegalSettings:
    if not path.exists():
        return LegalSettings()
    cfg = tomllib.loads(path.read_text(encoding="utf-8"))
    public = cfg.get("public_access", {})
    sources = [s for s in public.get("public_data_sources", []) if s not in ALWAYS_PRIVATE and s in PROVIDER_NAMES]
    operator = dict(cfg.get("operator", {}))
    for key, name in (("name", "NAME"), ("address", "ADDRESS"), ("email", "EMAIL"), ("country", "COUNTRY"), ("content_responsible", "RESPONSIBLE")):
        if os.environ.get(f"IMPRINT_{name}", "").strip():   # the imprint stays out of the public repository (D-159)
            operator[key] = os.environ[f"IMPRINT_{name}"].strip()
    return LegalSettings(operator=operator, site=cfg.get("site", {}), public_sources=sources,
                         read_only=bool(public.get("read_only", True)),
                         rate_limit=int(public.get("rate_limit_per_5_minutes", 300)), versions=cfg.get("versions", {}))


# ---- owner access code --------------------------------------------------------------------

def access_code_path() -> Path:
    return data_home() / "access_code.txt"


def load_or_create_access_code(path: Path | None = None) -> tuple[str, bool]:
    """(code, created). TRADING_ACCESS_CODE wins; otherwise a random code is kept outside OneDrive."""
    env = os.environ.get(ACCESS_CODE_ENV, "").strip()
    if env:
        return env, False
    path = path or access_code_path()
    if path.exists():
        code = path.read_text(encoding="utf-8").strip()
        if len(code) >= 12:
            return code, False
    path.parent.mkdir(parents=True, exist_ok=True)
    code = "-".join(secrets.token_hex(3) for _ in range(4)) + secrets.token_hex(1)  # 26 chars, ~104 bits
    path.write_text(code + "\n", encoding="utf-8")
    return code, True


# ---- who is asking ------------------------------------------------------------------------

@dataclass(frozen=True)
class Access:
    remote: bool = False
    owner: bool = True
    reason: str = "local"
    public_sources: tuple[str, ...] = ()
    read_only: bool = False

    @property
    def restricted(self) -> bool:
        return self.remote and not self.owner


_current: contextvars.ContextVar[Access] = contextvars.ContextVar("access", default=Access())


def current_access() -> Access:
    return _current.get()


def _is_loopback(host: str | None) -> bool:
    if not host:
        return False
    try:
        return ipaddress.ip_address(host).is_loopback
    except ValueError:
        return host == "localhost"


def classify(client_host: str | None, headers: dict[str, str]) -> tuple[bool, str]:
    """(remote, reason). Headers must be lower-case keys."""
    if not _is_loopback(client_host):
        return True, f"connection from {client_host or 'an unknown address'}"
    for h in FORWARDING_HEADERS:
        if h in headers:
            return True, f"relayed by a proxy ({h})"
    host = headers.get("host", "").strip().lower()
    name = host[1:host.find("]")] if host.startswith("[") else host.split(":")[0]   # "[::1]:8000" -> "::1"
    if name not in LOCAL_HOSTS:
        return True, f"asked for the public address {name or '(none)'}"
    return False, "this computer"


def require_data(source: str) -> None:
    """Refuse licensed data to public visitors (call where a data source is used)."""
    access = current_access()
    provider = PROVIDER_OF.get(source, source)
    if not access.restricted or (provider in access.public_sources and provider not in ALWAYS_PRIVATE):
        return
    name = PROVIDER_NAMES.get(provider, provider)
    raise OwnerOnlyData(
        f"{name} data is licensed for the site owner's personal use, so it is not shown to visitors of the public site "
        "(see Legal → Data sources). If you are the owner, send your access code in the X-Access-Code header.")


def hide_local_path(path: object) -> str | None:
    """Folder paths reveal the owner's user name: only shown on this computer."""
    return None if current_access().remote else str(path)


# ---- rate limiting ------------------------------------------------------------------------

class RateLimiter:
    def __init__(self, limit: int, window: float, clock=time.monotonic):
        self.limit, self.window, self.clock = limit, window, clock
        self._hits: dict[str, deque] = defaultdict(deque)
        self._lock = threading.Lock()

    def _prune(self, q: deque, now: float) -> None:
        while q and now - q[0] > self.window:
            q.popleft()

    def blocked_for(self, key: str) -> float:
        """Seconds to wait if the key is over the limit, else 0 (does not count a hit)."""
        with self._lock:
            now = self.clock()
            q = self._hits[key]
            self._prune(q, now)
            return max(1.0, self.window - (now - q[0])) if len(q) >= self.limit else 0.0

    def hit(self, key: str) -> float:
        """Count a hit; returns seconds to wait if this hit is over the limit, else 0."""
        with self._lock:
            now = self.clock()
            q = self._hits[key]
            self._prune(q, now)
            if len(q) >= self.limit:
                return max(1.0, self.window - (now - q[0]))
            q.append(now)
            if len(self._hits) > 10_000:  # keep memory bounded
                for k in [k for k, v in self._hits.items() if not v][:5_000]:
                    del self._hits[k]
            return 0.0


# ---- the middleware -----------------------------------------------------------------------

class PublicAccessMiddleware:
    """Pure ASGI middleware: classify, enforce, add headers. Sets the context for the request."""

    def __init__(self, app, settings: LegalSettings, code: str | None, enforce: bool, clock=time.monotonic):
        self.app, self.settings, self.code, self.enforce = app, settings, code, enforce
        self.requests = RateLimiter(settings.rate_limit, RATE_WINDOW, clock)
        self.failures = RateLimiter(CODE_TRIES, CODE_WINDOW, clock)

    def check_code(self, given: str, key: str) -> tuple[bool, float]:
        """(is owner, seconds to wait). Wrong codes count towards the limit."""
        wait = self.failures.blocked_for(key)
        if wait:
            return False, wait
        if self.code and given and hmac.compare_digest(given.encode(), self.code.encode()):
            return True, 0.0
        if given:
            self.failures.hit(key)
        return False, 0.0

    async def __call__(self, scope, receive, send):
        if scope["type"] != "http":
            return await self.app(scope, receive, send)
        headers = {k.decode("latin-1").lower(): v.decode("latin-1") for k, v in scope.get("headers", [])}
        client = scope.get("client")
        client_host = client[0] if client else None
        if self.enforce:
            remote, reason = classify(client_host, headers)
        else:
            remote, reason = False, "rules off"
        key = client_host or "unknown"
        owner, wait = (True, 0.0) if not remote else self.check_code(headers.get(ACCESS_HEADER, "").strip(), key)
        access = Access(remote=remote, owner=owner, reason=reason, public_sources=tuple(self.settings.public_sources),
                        read_only=remote and not owner and self.settings.read_only)

        async def send_with_headers(message):
            if message["type"] == "http.response.start":
                names = {k.lower() for k, _ in message.get("headers", [])}
                extra = [(k.encode(), v.encode()) for k, v in SECURITY_HEADERS.items() if k.encode() not in names]
                message = {**message, "headers": list(message.get("headers", [])) + extra}
            await send(message)

        path, method = scope.get("path", ""), scope.get("method", "GET")
        if remote and wait:
            return await self._reject(send_with_headers, 429, "too_many_attempts",
                                      f"Too many wrong access codes. Try again in {int(wait // 60) + 1} minutes.", wait)
        if remote and not owner and path.startswith("/api/"):
            over = self.requests.hit(key)
            if over:
                return await self._reject(send_with_headers, 429, "rate_limited",
                                          f"Too many requests from your address. Please wait {int(over) + 1} seconds.", over)
            if access.read_only and any(method == m and (path == p or (p.endswith("/") and path.startswith(p))) for m, p in WRITE_ROUTES):
                return await self._reject(send_with_headers, 403, "read_only",
                                          "The public site is read-only: saving and deleting are only possible for the site owner "
                                          "(send the owner access code in the X-Access-Code header).")
        token = _current.set(access)
        try:
            await self.app(scope, receive, send_with_headers)
        finally:
            _current.reset(token)

    @staticmethod
    async def _reject(send, status: int, code: str, message: str, retry_after: float = 0.0):
        import json
        body = json.dumps({"error": code, "message": message}).encode()
        headers = [(b"content-type", b"application/json"), (b"content-length", str(len(body)).encode())]
        if retry_after:
            headers.append((b"retry-after", str(int(retry_after) + 1).encode()))
        await send({"type": "http.response.start", "status": status, "headers": headers})
        await send({"type": "http.response.body", "body": body})
