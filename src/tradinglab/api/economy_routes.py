"""US Treasury yields for the terminal (Phase 40, D-126).

The Treasury publishes its daily yield curve as one public CSV file per year, but does not let other websites'
pages read it. So this server fetches it and passes it on unchanged; on the website, frontend/vercel.json does
the same. Public domain (17 U.S.C. 105), no personal data is sent.
"""
from __future__ import annotations

import time
import urllib.error
import urllib.request
from datetime import datetime, timezone
from typing import Callable

from fastapi import APIRouter, Request
from fastapi.responses import Response

from ..data.errors import DataError, ProviderError

FIRST_YEAR = 1990
CACHE_SECONDS = 1800
URL = ("https://home.treasury.gov/resource-center/data-chart-center/interest-rates/daily-treasury-rates.csv/{year}/all"
       "?type=daily_treasury_yield_curve&field_tdr_date_value={year}&page&_format=csv")


class NoSuchYear(DataError):
    http_status = 404
    code = "no_such_year"


def _get(url: str) -> str:
    request = urllib.request.Request(url, headers={"User-Agent": "tradinglab-research/0.4"})
    try:
        with urllib.request.urlopen(request, timeout=30) as response:
            return response.read().decode("utf-8")
    except (urllib.error.URLError, TimeoutError, OSError) as exc:
        raise ProviderError(f"Could not reach the US Treasury ({exc}). Check the internet connection.") from exc


class TreasuryYields:
    def __init__(self, getter: Callable[[str], str] = _get, clock: Callable[[], float] = time.time):
        self._get = getter
        self._clock = clock
        self._cache: dict[int, tuple[float, str]] = {}

    def year(self, year: int) -> str:
        now = self._clock()
        if not FIRST_YEAR <= year <= datetime.fromtimestamp(now, timezone.utc).year:
            raise NoSuchYear(f"The US Treasury has no yields for {year}. Choose a year from {FIRST_YEAR} to now.")
        kept = self._cache.get(year)
        if kept and now - kept[0] < CACHE_SECONDS:
            return kept[1]
        text = self._get(URL.format(year=year))
        if not text.startswith("Date,"):
            raise ProviderError("The US Treasury sent something other than its table of yields. Try again later.")
        self._cache[year] = (now, text)
        return text


def build_economy_router() -> APIRouter:
    router = APIRouter()

    @router.get("/feeds/treasury/{year}.csv")
    def treasury(request: Request, year: int) -> Response:
        return Response(request.app.state.treasury.year(year), media_type="text/csv")

    return router
