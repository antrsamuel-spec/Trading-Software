"""Free positioning and volatility data for BTC and ETH (D-079).

Binance USD-M futures, from data.binance.vision (every file checksum-verified):
  metrics      one file per UTC day, a row every 5 minutes, since 2020-09-01:
               open interest (contracts and USD), top traders' long/short ratio by
               accounts and by positions, all accounts' long/short ratio, and the
               taker buy/sell volume ratio. Rows are NOT in time order in the files.
  fundingRate  one file per month: every funding settlement (time, interval, rate).
               The current month comes from the live REST endpoint instead.
Deribit:
  DVOL         30-day implied volatility index (BTC, ETH), hourly candles since
               2021-03-24, fetched in pages of at most 1000 candles.

Every row carries `known_at`: the first moment the value was public.
  metrics: create_time + 5 MINUTES. Measured (F-050): a file row stamped 12:00 holds the
           open interest and long/short ratios that Binance's live endpoint stamps 12:05,
           and the taker volume of 12:00-12:05; it is only knowable at 12:05.
  funding: its settlement time. DVOL: candle open + 1 hour (the close is known when the hour ends).
Today's metrics (not yet in a daily file) come from the live statistics endpoints, last 30 days,
converted to the file convention so both are identical (checked by scripts/verify_alt_data.py).
"""
from __future__ import annotations

import hashlib
import io
import zipfile
from datetime import date, datetime, timedelta, timezone
from typing import Callable

import pandas as pd

from ..data.binance_http import DATA_ARCHIVE, FUTURES_API, get_bytes, get_json
from ..data.errors import ProviderError

METRICS_START = date(2020, 9, 1)
METRICS_LAG = timedelta(minutes=5)   # F-050
LIVE_METRICS_DAYS = 29             # the live statistics endpoints keep 30 days
DVOL_START = datetime(2021, 3, 24, tzinfo=timezone.utc)
DERIBIT_API = "https://www.deribit.com/api/v2/public"
METRIC_COLUMNS = {
    "sum_open_interest": "alt_oi",
    "sum_open_interest_value": "alt_oi_value",
    "count_toptrader_long_short_ratio": "alt_top_account_ls",
    "sum_toptrader_long_short_ratio": "alt_top_position_ls",
    "count_long_short_ratio": "alt_account_ls",
    "sum_taker_long_short_vol_ratio": "alt_taker_ls",
}


def verified_csv(bytes_getter: Callable[[str], bytes | None], url: str, name: str) -> bytes | None:
    """The CSV inside a published zip, after checking its SHA-256 against Binance's checksum file."""
    archive = bytes_getter(url)
    if archive is None:
        return None  # not published (yet)
    checksum = bytes_getter(url + ".CHECKSUM")
    if checksum is None:
        raise ProviderError(f"Binance published {name} without its checksum file; refusing to use it unverified.")
    expected = checksum.decode().split()[0].lower()
    if hashlib.sha256(archive).hexdigest() != expected:
        raise ProviderError(f"{name} failed its checksum. The download was damaged; try again.")
    with zipfile.ZipFile(io.BytesIO(archive)) as bundle:
        return bundle.read(bundle.namelist()[0])


class BinancePositioning:
    name = "binance"

    def __init__(self, bytes_getter=get_bytes, json_getter=get_json):
        self._bytes, self._json = bytes_getter, json_getter

    def metrics_day(self, symbol: str, day: date) -> pd.DataFrame | None:
        name = f"{symbol}-metrics-{day.isoformat()}.zip"
        raw = verified_csv(self._bytes, f"{DATA_ARCHIVE}/data/futures/um/daily/metrics/{symbol}/{name}", name)
        if raw is None:
            return None
        frame = pd.read_csv(io.BytesIO(raw))
        frame["known_at"] = pd.to_datetime(frame["create_time"], utc=True).dt.as_unit("ns") + METRICS_LAG
        out = frame.rename(columns=METRIC_COLUMNS)[["known_at", *METRIC_COLUMNS.values()]]
        out = out.astype({c: "float64" for c in METRIC_COLUMNS.values()})
        return out.sort_values("known_at").drop_duplicates("known_at", keep="last").set_index("known_at")

    def metrics_live(self, symbol: str, start: datetime, end: datetime) -> pd.DataFrame:
        """Recent metrics from the live statistics endpoints, in the same form as the daily files."""
        # (endpoint, value field, output column, file stamp = live stamp - this many minutes)
        series = [("openInterestHist", "sumOpenInterest", "alt_oi", 5),
                  ("openInterestHist", "sumOpenInterestValue", "alt_oi_value", 5),
                  ("topLongShortAccountRatio", "longShortRatio", "alt_top_account_ls", 5),
                  ("topLongShortPositionRatio", "longShortRatio", "alt_top_position_ls", 5),
                  ("globalLongShortAccountRatio", "longShortRatio", "alt_account_ls", 5),
                  ("takerlongshortRatio", "buySellRatio", "alt_taker_ls", 0)]
        cache: dict[str, list] = {}
        columns = {}
        for endpoint, field, column, shift_min in series:
            if endpoint not in cache:
                rows, cursor, stop = [], int(start.timestamp() * 1000), int(end.timestamp() * 1000)
                while cursor < stop:
                    page, _ = self._json(f"{FUTURES_API}/futures/data/{endpoint}",
                                         {"symbol": symbol, "period": "5m", "limit": 500, "startTime": cursor, "endTime": stop})
                    if not page:
                        break
                    rows.extend(page)
                    last = int(page[-1]["timestamp"])
                    if last < cursor or len(page) < 500:
                        break
                    cursor = last + 1
                cache[endpoint] = rows
            stamps = pd.to_datetime([int(r["timestamp"]) for r in cache[endpoint]], unit="ms", utc=True).as_unit("ns")
            created = stamps - timedelta(minutes=shift_min)
            columns[column] = pd.Series([float(r[field]) for r in cache[endpoint]], index=created + METRICS_LAG, dtype="float64")
        frame = pd.DataFrame(columns).sort_index()
        frame.index.name = "known_at"
        frame = frame[~frame.index.duplicated(keep="last")]
        return frame.dropna(how="all")

    def funding_month(self, symbol: str, year: int, month: int) -> pd.DataFrame | None:
        name = f"{symbol}-fundingRate-{year:04d}-{month:02d}.zip"
        raw = verified_csv(self._bytes, f"{DATA_ARCHIVE}/data/futures/um/monthly/fundingRate/{symbol}/{name}", name)
        if raw is None:
            return None
        frame = pd.read_csv(io.BytesIO(raw))
        return _funding_frame(frame["calc_time"], frame["last_funding_rate"], frame["funding_interval_hours"])

    def funding_recent(self, symbol: str, start: datetime) -> pd.DataFrame:
        """Settlements from `start` to now, from the live endpoint (paged, 1000 per call)."""
        rows, cursor = [], int(start.timestamp() * 1000)
        while True:
            page, _ = self._json(f"{FUTURES_API}/fapi/v1/fundingRate", {"symbol": symbol, "startTime": cursor, "limit": 1000})
            rows.extend(page)
            if len(page) < 1000:
                break
            cursor = int(page[-1]["fundingTime"]) + 1
        if not rows:
            return _funding_frame([], [], [])
        times = [int(r["fundingTime"]) for r in rows]
        # The endpoint has no interval field: infer it from the spacing (8h normally).
        hours = pd.Series(times).diff().div(3_600_000).round().fillna(8).clip(lower=1).tolist()
        return _funding_frame(times, [float(r["fundingRate"]) for r in rows], hours)


def _funding_frame(ms, rates, hours) -> pd.DataFrame:
    index = pd.to_datetime(pd.Series(ms, dtype="int64"), unit="ms", utc=True).dt.as_unit("ns")
    # Settlement times can be a few milliseconds late (e.g. ...000003); round to the second.
    index = index.dt.floor("s")
    frame = pd.DataFrame({"known_at": index, "alt_funding": pd.Series(rates, dtype="float64").to_numpy(),
                          "alt_funding_hours": pd.Series(hours, dtype="float64").to_numpy()})
    return frame.sort_values("known_at").drop_duplicates("known_at", keep="last").set_index("known_at")


def _deribit_get(url: str) -> dict:
    from ..options.deribit import _get
    return _get(url)


class DeribitVolatility:
    name = "deribit"

    def __init__(self, getter: Callable[[str], dict] = _deribit_get):
        self._get = getter

    def dvol_hourly(self, currency: str, start: datetime, end: datetime) -> pd.DataFrame:
        """Hourly DVOL closes in [start, end), each known one hour after its candle opened."""
        start_ms, end_ms = int(start.timestamp() * 1000), int(end.timestamp() * 1000)
        rows, cursor = [], end_ms
        while cursor > start_ms:
            url = (f"{DERIBIT_API}/get_volatility_index_data?currency={currency}&start_timestamp={start_ms}"
                   f"&end_timestamp={cursor}&resolution=3600")
            result = self._get(url)["result"]
            rows.extend(result.get("data", []))
            nxt = result.get("continuation")
            if not nxt or nxt >= cursor:
                break
            cursor = int(nxt)
        frame = pd.DataFrame(rows, columns=["ts", "open", "high", "low", "close"])
        frame = frame[(frame["ts"] >= start_ms) & (frame["ts"] < end_ms)]
        opened = pd.to_datetime(frame["ts"], unit="ms", utc=True).dt.as_unit("ns")
        out = pd.DataFrame({"known_at": opened + timedelta(hours=1), "alt_dvol": frame["close"].astype("float64").to_numpy()})
        return out.sort_values("known_at").drop_duplicates("known_at", keep="last").set_index("known_at")
