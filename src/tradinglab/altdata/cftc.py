"""Who holds the futures: the Commitments of Traders reports of the US regulator CFTC (D-151).

Source: publicreporting.cftc.gov (US government data, public domain; the CFTC asks to be named).
"Traders in Financial Futures" for coins, stock indexes, currencies and rates; "Disaggregated" for commodities.
Futures only, no options.

The one thing that matters for a test is WHEN a report became public. A report describes the positions of one
day and appears days later. Every row is therefore stamped with `known_at`, the publication:
  - the ordinary rule: a report of a Tuesday appears on the Friday, 15:30 New York time; since late 2026 also
    reports of Monday (published Wednesday) and of Wednesday (published Friday);
  - with a US federal holiday in between: two business days later than that, to be on the safe side;
  - the reports that were held back (the 2025 government shutdown, the 2023 failure of a clearing firm's
    software, the day of mourning in January 2025) carry the day on which they really appeared, from the
    CFTC's own announcements.
Reports from before 2023 are not used: their publication dates were not checked.
"""
from __future__ import annotations

import json
import urllib.error
import urllib.parse
import urllib.request
from dataclasses import dataclass
from datetime import date, datetime, timedelta, timezone
from functools import lru_cache
from zoneinfo import ZoneInfo

import pandas as pd
from pandas.tseries.holiday import USFederalHolidayCalendar

from ..data.binance_http import USER_AGENT
from ..data.errors import InvalidRequest, ProviderError

API = "https://publicreporting.cftc.gov/resource"
DATASETS = {"financial": "gpe5-46if", "commodity": "72hh-3qpy"}
FIRST = date(2023, 1, 1)
NEW_YORK = ZoneInfo("America/New_York")
# Columns (long, short) of each group, per kind of report.
GROUPS = {
    "financial": {"spec": ("lev_money_positions_long", "lev_money_positions_short"),
                  "inst": ("asset_mgr_positions_long", "asset_mgr_positions_short"),
                  "dealer": ("dealer_positions_long_all", "dealer_positions_short_all"),
                  "small": ("nonrept_positions_long_all", "nonrept_positions_short_all")},
    "commodity": {"spec": ("m_money_positions_long_all", "m_money_positions_short_all"),
                  "inst": ("swap_positions_long_all", "swap__positions_short_all"),
                  "dealer": ("prod_merc_positions_long", "prod_merc_positions_short"),
                  "small": ("nonrept_positions_long_all", "nonrept_positions_short_all")},
}


@dataclass(frozen=True)
class Report:
    code: str
    kind: str
    title: str


MARKETS = {
    "BTC": Report("133741", "financial", "Bitcoin (CME)"),
    "ETH": Report("146021", "financial", "Ether (CME)"),
    "SOL": Report("177741", "financial", "Solana (CME)"),
    "XRP": Report("176740", "financial", "XRP (CME)"),
    "SPY": Report("13874A", "financial", "S&P 500 E-mini"),
    "QQQ": Report("209742", "financial", "Nasdaq-100 E-mini"),
    "IWM": Report("239742", "financial", "Russell 2000 E-mini"),
    "VIX": Report("1170E1", "financial", "VIX, the expected swings of US shares"),
    "US10Y": Report("043602", "financial", "US 10-year Treasury note"),
    "EUR": Report("099741", "financial", "Euro"),
    "JPY": Report("097741", "financial", "Japanese yen"),
    "GBP": Report("096742", "financial", "British pound"),
    "XAU": Report("088691", "commodity", "Gold"),
    "XAG": Report("084691", "commodity", "Silver"),
    "XPT": Report("076651", "commodity", "Platinum"),
    "XPD": Report("075651", "commodity", "Palladium"),
    "COPPER": Report("085692", "commodity", "Copper"),
    "CL": Report("067651", "commodity", "Crude oil (WTI)"),
    "NATGAS": Report("023651", "commodity", "Natural gas"),
}

# Report day -> the day it really appeared (CFTC, "Historical Special Announcements", read 27 December 2026).
HELD_BACK = {date.fromisoformat(a): date.fromisoformat(b) for a, b in (
    ("2023-01-31", "2023-02-24"), ("2023-02-07", "2023-03-03"), ("2023-02-14", "2023-03-08"), ("2023-02-21", "2023-03-10"),
    ("2023-02-28", "2023-03-14"), ("2023-03-07", "2023-03-16"), ("2023-03-14", "2023-03-21"),
    ("2025-01-07", "2025-01-13"),
    ("2025-09-30", "2025-11-19"), ("2025-10-07", "2025-11-21"), ("2025-10-14", "2025-11-25"), ("2025-10-21", "2025-12-02"),
    ("2025-10-28", "2025-12-05"), ("2025-11-04", "2025-12-09"), ("2025-11-10", "2025-12-10"), ("2025-11-18", "2025-12-12"),
    ("2025-11-25", "2025-12-15"), ("2025-12-02", "2025-12-17"), ("2025-12-09", "2025-12-19"), ("2025-12-16", "2025-12-23"),
    ("2025-12-23", "2025-12-29"))}


# While reports were being held back, nothing of those weeks appeared on the ordinary day.
BACKLOGS = ((date(2023, 1, 31), date(2023, 3, 14)), (date(2025, 9, 30), date(2025, 12, 23)))


@lru_cache(maxsize=1)
def _holidays() -> frozenset[date]:
    return frozenset(d.date() for d in USFederalHolidayCalendar().holidays(start="2022-12-01", end="2032-12-31"))


def _business(d: date) -> bool:
    return d.weekday() < 5 and d not in _holidays()


def _next_business(d: date) -> date:
    d += timedelta(days=1)
    while not _business(d):
        d += timedelta(days=1)
    return d


def published(report: date) -> datetime:
    """The moment from which the positions of `report` may be used."""
    day = HELD_BACK.get(report)
    if day is None and any(first <= report <= last for first, last in BACKLOGS):
        day = HELD_BACK[min(d for d in HELD_BACK if d > report)]      # not listed: not before the next listed one
    if day is None:
        day = report + timedelta(days=3 if report.weekday() == 1 else 2)
        if any(report + timedelta(days=k) in _holidays() for k in range((day - report).days + 1)):
            day = _next_business(_next_business(day))
        while not _business(day):
            day += timedelta(days=1)
    return datetime(day.year, day.month, day.day, 15, 30, tzinfo=NEW_YORK).astimezone(timezone.utc)


def market(name: str) -> Report:
    found = MARKETS.get(name)
    if found is None:
        raise InvalidRequest(f"The CFTC report is offered for {', '.join(MARKETS)}; not for {name}.")
    return found


def table(rows: list[dict], kind: str) -> pd.DataFrame:
    """One line per report, indexed by publication. Positions are net, in percent of all open contracts."""
    out = []
    for row in rows:
        report = date.fromisoformat(str(row["report_date_as_yyyy_mm_dd"])[:10])
        oi = float(row.get("open_interest_all") or 0)
        if report < FIRST or oi <= 0:
            continue
        line = {"report": pd.Timestamp(report, tz="UTC"), "known_at": pd.Timestamp(published(report)), "oi": oi}
        for group, (long_, short) in GROUPS[kind].items():
            have = long_ in row and short in row
            line[group] = 100 * (float(row[long_]) - float(row[short])) / oi if have else float("nan")
        out.append(line)
    columns = ["report", "known_at", "oi", *GROUPS[kind], "spec_chg", "spec_z"]
    if not out:
        return pd.DataFrame(columns=columns).set_index("known_at")
    frame = pd.DataFrame(out).sort_values("report").drop_duplicates("report", keep="last")
    frame["spec_chg"] = frame["spec"].diff()
    by_day = frame.set_index("report")["spec"]
    year = by_day.rolling("365D", min_periods=20)             # the reports of the last year, the newest included
    spread = year.std(ddof=0)
    frame["spec_z"] = ((by_day - year.mean()) / spread.where(spread > 1e-9)).to_numpy()
    frame["known_at"] = pd.to_datetime(frame["known_at"], utc=True).dt.as_unit("ns")
    return frame.set_index("known_at").sort_index()[columns[:1] + columns[2:]]


def _get(url: str) -> list[dict]:
    try:
        with urllib.request.urlopen(urllib.request.Request(url, headers={"User-Agent": USER_AGENT}), timeout=30) as response:
            return json.load(response)
    except urllib.error.HTTPError as exc:
        raise ProviderError(f"The CFTC's server answered with an error ({exc.code}).") from exc
    except (urllib.error.URLError, TimeoutError, OSError, ValueError) as exc:
        raise ProviderError(f"The CFTC's server could not be reached ({exc}).") from exc


def load(name: str, getter=_get) -> pd.DataFrame:
    """All reports of one market since 2023."""
    found = market(name)
    query = urllib.parse.urlencode({"$where": f"cftc_contract_market_code='{found.code}' and report_date_as_yyyy_mm_dd >= '{FIRST.isoformat()}'",
                                    "$order": "report_date_as_yyyy_mm_dd", "$limit": 2000})
    return table(getter(f"{API}/{DATASETS[found.kind]}.json?{query}"), found.kind)
