"""US Treasury yields (Phase 40, D-126) and US oil and gas (Phase 58, D-144) for the terminal.

The Treasury publishes its daily yield curves as one public CSV file per year, but does not let other websites'
pages read it. So this server fetches it and passes it on unchanged; on the website, frontend/vercel.json does
the same. The energy agency hands its weekly files out through a redirect that a page may not follow; on the website
frontend/api/energy.js reads them. Public domain (17 U.S.C. 105), no personal data is sent.
"""
from __future__ import annotations

import csv
import io
import json
import time
import urllib.error
import urllib.request
from datetime import datetime, timezone
from typing import Callable

from fastapi import APIRouter, Request
from fastapi.responses import Response

from ..data.errors import DataError, ProviderError

FIRST_YEAR = 1990
FIRST_REAL_YEAR = 2003
CACHE_SECONDS = 1800
URL = ("https://home.treasury.gov/resource-center/data-chart-center/interest-rates/daily-treasury-rates.csv/{year}/all"
       "?type=daily_treasury_yield_curve&field_tdr_date_value={year}&page&_format=csv")
REAL_URL = URL.replace("daily_treasury_yield_curve", "daily_treasury_real_yield_curve")


OIL_URL = "https://ir.eia.gov/wpsr/psw02.2.csv"
GAS_URL = "https://ir.eia.gov/ngs/wngsr.json"
OIL_KEYS = ("WCESTUS1", "W_EPC0_SAX_YCUOK_MBBL", "WCSSTUS1", "WGTSTUS1", "WDISTUS1", "WCRFPUS2", "WCRIMUS2", "WCREXUS2",
            "WCRRIUS2", "WPULEUS3", "WRPUPUS2")


class NoSuchYear(DataError):
    http_status = 404
    code = "no_such_year"


def _get(url: str, who: str = "the US Treasury") -> str:
    try:
        with urllib.request.urlopen(url, timeout=30) as response:
            return response.read().decode("utf-8-sig")
    except (urllib.error.URLError, TimeoutError, OSError) as exc:
        raise ProviderError(f"Could not reach {who} ({exc}). Check the internet connection.") from exc


class TreasuryYields:
    def __init__(self, getter: Callable[[str], str] = _get, clock: Callable[[], float] = time.time,
                 url: str = URL, first: int = FIRST_YEAR):
        self._get = getter
        self._clock = clock
        self._url = url
        self._first = first
        self._cache: dict[int, tuple[float, str]] = {}

    def year(self, year: int) -> str:
        now = self._clock()
        today = datetime.fromtimestamp(now, timezone.utc)
        if not self._first <= year <= today.year:
            raise NoSuchYear(f"The US Treasury has no yields for {year}. Choose a year from {self._first} to now.")
        kept = self._cache.get(year)
        if kept and now - kept[0] < CACHE_SECONDS:
            return kept[1]
        # Until the first trading day of January there is no file for the new year yet: "not found", or a web page.
        new = year == today.year and today.month == 1 and today.day <= 10
        try:
            text = self._get(self._url.format(year=year))
        except ProviderError as exc:
            if new and getattr(exc.__cause__, "code", None) == 404:
                raise NoSuchYear(f"The US Treasury has no yields for {year} yet.") from exc
            raise
        if not text.startswith("Date,"):
            if new:
                raise NoSuchYear(f"The US Treasury has no yields for {year} yet.")
            raise ProviderError("The US Treasury sent something other than its table of yields. Try again later.")
        self._cache[year] = (now, text)
        return text


class EnergyWeek:
    """The newest weekly figures of the US energy agency: oil on Wednesdays, gas on Thursdays."""

    def __init__(self, getter: Callable[[str], str] = lambda url: _get(url, "the US energy agency"),
                 clock: Callable[[], float] = time.time):
        self._get = getter
        self._clock = clock
        self._kept: tuple[float, dict] | None = None

    @staticmethod
    def read_oil(text: str) -> dict | None:
        rows = {r["Sourcekey"]: r for r in csv.DictReader(io.StringIO(text)) if r.get("Frequency") == "Weekly"}
        found = [rows[k] for k in OIL_KEYS if k in rows and rows[k]["Value"]]
        if not found:
            return None
        return {"week": found[-1]["Date"], "released": found[-1]["Release_Date"],
                "values": {r["Sourcekey"]: float(r["Value"]) for r in found}}

    @staticmethod
    def read_gas(text: str) -> dict | None:
        total = next((s for s in json.loads(text).get("series", []) if "total lower 48" in s["name"].lower()), None)
        return {"weeks": {day: float(v) for day, v in total["data"][:2]}} if total else None

    def now(self) -> dict:
        now = self._clock()
        if self._kept and now - self._kept[0] < CACHE_SECONDS:
            return self._kept[1]
        out: dict = {}
        error: Exception | None = None
        for name, url, read in (("oil", OIL_URL, self.read_oil), ("gas", GAS_URL, self.read_gas)):
            try:
                out[name] = read(self._get(url))
            except (ProviderError, ValueError, KeyError) as exc:
                out[name], error = None, exc
        if not out["oil"] and not out["gas"]:
            raise ProviderError("The US energy agency could not be reached.") from error
        self._kept = (now, out)
        return out


def build_economy_router() -> APIRouter:
    router = APIRouter()

    @router.get("/feeds/treasury/{year}.csv")
    def treasury(request: Request, year: int) -> Response:
        return Response(request.app.state.treasury.year(year), media_type="text/csv")

    @router.get("/feeds/treasury-real/{year}.csv")
    def treasury_real(request: Request, year: int) -> Response:
        return Response(request.app.state.treasury_real.year(year), media_type="text/csv")

    @router.get("/feeds/energy.json")
    def energy(request: Request) -> dict:
        return request.app.state.energy.now()

    return router
