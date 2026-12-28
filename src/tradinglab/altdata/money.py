"""Money, mood and attention: figures from outside the market that move slower than prices (D-153 to D-155).

* **Dollar liquidity** - what the US central bank holds (New York Fed, SOMA), less the Treasury's account at the Fed
  (Daily Treasury Statement, fiscaldata.treasury.gov), less what money funds park at the Fed overnight (New York Fed,
  reverse repo). The sum is this program's calculation, not a figure of any office.
* **Fear & greed** - the index of alternative.me for the crypto market, 0 to 100.
* **Attention** - how often people opened the article about a market on the English Wikipedia.

Every figure is stamped with the moment from which it may be used, deliberately late: too late loses a little,
too early reads the future.
"""
from __future__ import annotations

import json
import urllib.error
import urllib.parse
import urllib.request
from datetime import date, datetime, timedelta, timezone

import pandas as pd

from ..data.binance_http import USER_AGENT
from ..data.errors import DataLimitExceeded, InvalidRequest, ProviderError
from .cftc import _next_business

FIRST = date(2023, 1, 1)
NYFED = "https://markets.newyorkfed.org/api"
TREASURY = "https://api.fiscaldata.treasury.gov/services/api/fiscal_service/v1/accounting/dts/operating_cash_balance"
FEAR = "https://api.alternative.me/fng/?limit=0"
WIKI = "https://wikimedia.org/api/rest_v1/metrics/pageviews/per-article/en.wikipedia/all-access/user"
TGA_ROW = "Treasury General Account (TGA) Closing Balance"

# Market -> the article or articles about it. Two articles where Wikipedia renamed one (their views are added).
SUBJECTS: dict[str, tuple[str, ...]] = {
    "BTC": ("Bitcoin",), "ETH": ("Ethereum",), "SOL": ("Solana_(blockchain_platform)",),
    "XRP": ("XRP_Ledger", "Ripple_(payment_protocol)"), "DOGE": ("Dogecoin",), "ADA": ("Cardano_(blockchain_platform)",),
    "AVAX": ("Avalanche_(blockchain_platform)",), "LINK": ("Chainlink_(blockchain_oracle)", "Chainlink_(blockchain)"),
    "LTC": ("Litecoin",), "BCH": ("Bitcoin_Cash",),
    "AAPL": ("Apple_Inc.",), "AMD": ("AMD",), "AMZN": ("Amazon_(company)",), "COIN": ("Coinbase",), "GOOGL": ("Google",), "META": ("Meta_Platforms",),
    "MSFT": ("Microsoft",), "MSTR": ("MicroStrategy",), "NFLX": ("Netflix",), "NVDA": ("Nvidia",), "TSLA": ("Tesla,_Inc.",),
    "XAU": ("Gold",), "XAG": ("Silver",),
}


def _get(url: str, who: str):
    try:
        with urllib.request.urlopen(urllib.request.Request(url, headers={"User-Agent": USER_AGENT}), timeout=30) as response:
            return json.load(response)
    except urllib.error.HTTPError as exc:
        if exc.code == 404:
            return None
        if exc.code == 429:
            raise DataLimitExceeded(f"{who} asks for a pause (too many requests). Try again in a minute.") from exc
        raise ProviderError(f"{who} answered with an error ({exc.code}).") from exc
    except (urllib.error.URLError, TimeoutError, OSError, ValueError) as exc:
        raise ProviderError(f"{who} could not be reached ({exc}).") from exc


def business_days_after(day: date, count: int) -> datetime:
    """00:00 UTC of the `count`-th US business day after `day`."""
    for _ in range(count):
        day = _next_business(day)
    return datetime(day.year, day.month, day.day, tzinfo=timezone.utc)


def _series(pairs: list[tuple[datetime, float]], name: str) -> pd.Series:
    """Values indexed by the moment each may be used; of two with the same moment the later one in time counts."""
    index = pd.DatetimeIndex([p[0] for p in pairs]).as_unit("ns") if pairs else pd.DatetimeIndex([], tz="UTC").as_unit("ns")
    out = pd.Series([p[1] for p in pairs], index=index, name=name, dtype="float64")
    return out[~out.index.duplicated(keep="last")].sort_index()


def liquidity(getter=_get, today: date | None = None) -> pd.DataFrame:
    """soma, tga, rrp and net in billions of dollars, indexed by the moment from which each row may be used."""
    today = today or datetime.now(timezone.utc).date()
    soma = getter(f"{NYFED}/soma/summary.json", "The New York Fed")["soma"]["summary"]
    soma = [(business_days_after(date.fromisoformat(r["asOfDate"]), 3), float(r["total"]) / 1e9)
            for r in sorted(soma, key=lambda r: r["asOfDate"]) if date.fromisoformat(r["asOfDate"]) >= FIRST - timedelta(days=14) and r.get("total")]
    query = urllib.parse.urlencode({"fields": "record_date,open_today_bal", "sort": "record_date", "page[size]": 10000,
                                    "filter": f"record_date:gte:{FIRST - timedelta(days=14)},account_type:eq:{TGA_ROW}"}, safe=":,")
    tga = getter(f"{TREASURY}?{query}", "The US Treasury")["data"]
    tga = [(business_days_after(date.fromisoformat(r["record_date"]), 3), float(r["open_today_bal"]) / 1e3)
           for r in tga if r["open_today_bal"] not in (None, "null", "")]
    repo = getter(f"{NYFED}/rp/reverserepo/propositions/search.json?startDate={FIRST - timedelta(days=14)}&endDate={today}",
                  "The New York Fed")["repo"]["operations"]
    by_day: dict[str, float] = {}
    for r in repo:
        by_day[r["operationDate"]] = by_day.get(r["operationDate"], 0.0) + float(r.get("totalAmtAccepted") or 0)
    rrp = [(datetime.fromisoformat(d).replace(tzinfo=timezone.utc) + timedelta(days=1), v / 1e9) for d, v in sorted(by_day.items())]
    if not soma or not tga or not rrp:
        raise ProviderError("The figures for dollar liquidity are incomplete.")
    out = pd.concat([_series(soma, "soma"), _series(tga, "tga"), _series(rrp, "rrp")], axis=1, sort=True).ffill().dropna()
    out["net"] = out["soma"] - out["tga"] - out["rrp"]
    return out


def fear(getter=_get) -> pd.DataFrame:
    """The fear & greed index; the value of a day may be used from 06:00 UTC of that day."""
    rows = getter(FEAR, "alternative.me")["data"]
    pairs = []
    for r in sorted(rows, key=lambda r: int(r["timestamp"])):
        day = datetime.fromtimestamp(int(r["timestamp"]), timezone.utc)
        if day.date() >= FIRST - timedelta(days=14):
            pairs.append((day + timedelta(hours=6), float(r["value"])))
    return _series(pairs, "fear").to_frame()


def subject(name: str) -> tuple[str, ...]:
    found = SUBJECTS.get(str(name).strip().upper())
    if not found:
        raise InvalidRequest(f"Wikipedia views are read for {', '.join(SUBJECTS)}; not for {name}.")
    return found


def attention(name: str, getter=_get, today: date | None = None) -> pd.DataFrame:
    """Views per day of the article about one market, usable from two days after the day."""
    articles = subject(name)
    today = today or datetime.now(timezone.utc).date()
    views: dict[date, float] = {}
    for article in articles:
        url = f"{WIKI}/{urllib.parse.quote(article, safe='()')}/daily/{FIRST - timedelta(days=200):%Y%m%d}/{today:%Y%m%d}"
        answer = getter(url, "Wikipedia")
        for item in (answer or {}).get("items", []):
            day = datetime.strptime(item["timestamp"][:8], "%Y%m%d").date()
            views[day] = views.get(day, 0.0) + float(item["views"])
    if not views:
        raise ProviderError(f"Wikipedia has no views for {name}.")
    midnight = lambda d: datetime(d.year, d.month, d.day, tzinfo=timezone.utc)
    return _series([(midnight(d) + timedelta(days=2), v) for d, v in sorted(views.items())], "views").to_frame()
