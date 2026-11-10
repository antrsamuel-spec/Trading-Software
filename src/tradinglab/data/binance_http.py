"""Tiny HTTP layer for Binance's free public endpoints. Standard library only.

No account or key is used: only public market data. Every call goes through
one function so that tests can replace it and rate limits are handled once.

Limits (fapi.binance.com, measured 2026-11-10): 2,400 request weight per
minute; aggTrades costs 20, klines up to 10. We pause above 1,800 to stay clear.
"""
from __future__ import annotations

import json
import time
import urllib.error
import urllib.parse
import urllib.request
from typing import Callable

from .errors import ProviderError

FUTURES_API = "https://fapi.binance.com"
DATA_ARCHIVE = "https://data.binance.vision"
WEIGHT_PAUSE_ABOVE = 1800
USER_AGENT = "tradinglab-research/0.3"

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


def get_json(url: str, params: dict, retries: int = 3) -> tuple[object, dict]:
    full = f"{url}?{urllib.parse.urlencode(params)}" if params else url
    for attempt in range(retries):
        request = urllib.request.Request(full, headers={"User-Agent": USER_AGENT})
        try:
            with urllib.request.urlopen(request, timeout=30) as response:
                headers = {k.lower(): v for k, v in response.headers.items()}
                body = json.load(response)
            used = int(headers.get("x-mbx-used-weight-1m", 0) or 0)
            if used > WEIGHT_PAUSE_ABOVE:
                time.sleep(61 - time.gmtime().tm_sec)  # wait for the next minute's budget
            return body, headers
        except urllib.error.HTTPError as exc:
            if exc.code == 429 and attempt + 1 < retries:
                time.sleep(int(exc.headers.get("Retry-After", "30")))
                continue
            raise ProviderError(_explain(exc.code, url)) from exc
        except (urllib.error.URLError, TimeoutError, OSError) as exc:
            if attempt + 1 < retries:
                time.sleep(2 * (attempt + 1))
                continue
            raise ProviderError(f"Could not reach Binance ({exc}). Check the internet connection.") from exc
    raise ProviderError("Binance did not answer after several attempts.")


def get_bytes(url: str) -> bytes | None:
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
