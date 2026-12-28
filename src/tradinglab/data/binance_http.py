"""Tiny HTTP layer for Binance's free public endpoints. Standard library only.

No account or key is used: only public market data. Every call goes through
one function so that tests can replace it and rate limits are handled once.

Limits (fapi.binance.com, measured 2026-11-10): 2,400 request weight per
minute; aggTrades costs 20, klines up to 10. We pause above 1,800 to stay clear.
"""
from __future__ import annotations

import asyncio
import json
import math
import re
import sys
import time
import urllib.error
import urllib.parse
import urllib.request
from typing import Callable

from .errors import ProviderError

FUTURES_API = "https://fapi.binance.com"
DATA_ARCHIVE = "https://data.binance.vision"
WEIGHT_PAUSE_ABOVE = 1800
IN_BROWSER = sys.platform == "emscripten"  # waiting there would freeze every chart (F-074)
_paused_until = 0.0
_refused_until = 0.0        # a ban: asking during it makes it longer (F-117)
USER_AGENT = "market-data-client/1.0"

# (url, params) -> (decoded JSON, response headers)
JsonGetter = Callable[[str, dict], tuple[object, dict]]
# url -> raw bytes, or None for HTTP 404
BytesGetter = Callable[[str], bytes | None]


def _explain(status: int, url: str) -> str:
    if status == 451:
        return ("Binance refused the request because of the location it came from (HTTP 451). "
                "Binance futures data is blocked in some countries.")
    if status in (418, 429):
        return "Binance rate limit reached. Wait a minute and try again with a shorter time window."
    return f"Binance returned HTTP {status} for {url}."


def _pause_text() -> str:
    """What the reader of a web page is told during a refusal: how long, not to try another time window."""
    minutes = max(1, math.ceil((_refused_until - time.monotonic()) / 60))
    return f"Binance asks for a pause of about {minutes} minute{'' if minutes == 1 else 's'} (too many requests from this connection). What is already live keeps updating."


def pause(seconds: float, refuse: bool = False) -> None:
    """Background work rests until then. With `refuse` nothing at all is asked, because Binance has closed the door."""
    global _paused_until, _refused_until
    _paused_until = max(_paused_until, time.monotonic() + seconds)
    if refuse:
        _refused_until = max(_refused_until, time.monotonic() + seconds)


def _refusal(exc) -> float:
    """How long a refusal lasts, in seconds. A web page may not read Retry-After, but the answer names the moment."""
    header = exc.headers.get("Retry-After") if exc.headers else None
    if header:
        return float(header)
    try:
        end = re.search(rb"until (\d{13})", exc.read() or b"")
    except (OSError, ValueError):
        end = None
    return max(1.0, int(end.group(1)) / 1000 - time.time()) if end else 60.0


def paused() -> bool:
    return time.monotonic() < _paused_until


def get_json(url: str, params: dict, retries: int = 3) -> tuple[object, dict]:
    full = f"{url}?{urllib.parse.urlencode(params)}" if params else url
    if IN_BROWSER and time.monotonic() < _refused_until:
        raise ProviderError(_pause_text())
    for attempt in range(retries):
        request = urllib.request.Request(full, headers={"User-Agent": USER_AGENT})
        try:
            with urllib.request.urlopen(request, timeout=30) as response:
                headers = {k.lower(): v for k, v in response.headers.items()}
                body = json.load(response)
            used = int(headers.get("x-mbx-used-weight-1m", 0) or 0)
            if used > WEIGHT_PAUSE_ABOVE and IN_BROWSER:
                pause(61 - time.gmtime().tm_sec)
            elif used > WEIGHT_PAUSE_ABOVE:
                time.sleep(61 - time.gmtime().tm_sec)  # wait for the next minute's budget
            return body, headers
        except urllib.error.HTTPError as exc:
            if exc.code in (418, 429) and IN_BROWSER:
                pause(_refusal(exc), refuse=True)
                raise ProviderError(_pause_text()) from exc
            elif exc.code == 429 and attempt + 1 < retries:
                time.sleep(int(exc.headers.get("Retry-After", "30")))
                continue
            raise ProviderError(_explain(exc.code, url)) from exc
        except (urllib.error.URLError, TimeoutError, OSError) as exc:
            if attempt + 1 < retries and not IN_BROWSER:
                time.sleep(2 * (attempt + 1))
                continue
            raise ProviderError(f"Could not reach Binance ({exc}). Check the internet connection.") from exc
    raise ProviderError("Binance did not answer after several attempts.")


_ready: dict[str, bytes | None] = {}


async def prefetch(urls: list[str]) -> None:
    """Download several files at once; the next get_bytes() of each takes it from here (D-137).

    In the browser the engine stays free for the charts meanwhile. A file that fails is left out: get_bytes() then
    asks for it again and explains the problem.
    """
    async def one(url: str) -> None:
        if IN_BROWSER:
            from pyodide.http import pyfetch
            answer = await pyfetch(url)
            if answer.status == 404:
                _ready[url] = None
            elif answer.status == 200:
                _ready[url] = await answer.bytes()
        else:
            _ready[url] = await asyncio.to_thread(get_bytes, url)

    _ready.clear()
    await asyncio.gather(*(one(u) for u in urls), return_exceptions=True)


def get_bytes(url: str) -> bytes | None:
    if url in _ready:
        return _ready.pop(url)
    request = urllib.request.Request(url, headers={"User-Agent": USER_AGENT})
    try:
        with urllib.request.urlopen(request, timeout=120) as response:
            return response.read()
    except urllib.error.HTTPError as exc:
        if exc.code == 404:
            return None
        raise ProviderError(_explain(exc.code, url)) from exc
    except (urllib.error.URLError, TimeoutError, OSError) as exc:
        raise ProviderError(f"Could not download {url} ({exc}).") from exc
