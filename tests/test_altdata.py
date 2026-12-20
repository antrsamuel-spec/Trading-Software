"""Phase 9: positioning data sources, caching and look-ahead-free alignment. No network."""
import hashlib
import io
import zipfile
from datetime import date, datetime, timedelta, timezone

import numpy as np
import pandas as pd
import pytest
from fastapi.testclient import TestClient

from conftest import FakeClock, utc
from tradinglab.altdata.service import MAX_AGE, AltDataService, attach
from tradinglab.altdata.sources import BinancePositioning, DeribitVolatility
from tradinglab.data.errors import ProviderError


def zipped(name: str, text: str) -> bytes:
    buf = io.BytesIO()
    with zipfile.ZipFile(buf, "w") as z:
        z.writestr(name.replace(".zip", ".csv"), text)
    return buf.getvalue()


def archive_getter(files: dict[str, str], corrupt: bool = False):
    """Fake data.binance.vision: {file name: csv text}; serves the zip and a matching checksum."""
    calls = []

    def get(url):
        calls.append(url)
        name = url.rsplit("/", 1)[1]
        base = name.removesuffix(".CHECKSUM")
        if base not in files:
            return None
        data = zipped(base, files[base])
        if name.endswith(".CHECKSUM"):
            digest = hashlib.sha256(data).hexdigest() if not corrupt else "0" * 64
            return f"{digest}  {base}".encode()
        return data
    return get, calls


METRICS_HEADER = ("create_time,symbol,sum_open_interest,sum_open_interest_value,count_toptrader_long_short_ratio,"
                  "sum_toptrader_long_short_ratio,count_long_short_ratio,sum_taker_long_short_vol_ratio\n")


def metrics_csv(day: date, rows: list[tuple[str, float]]) -> str:
    """rows: (HH:MM:SS, open interest); other columns derived. Deliberately out of order."""
    lines = [f"{day} {t},BTCUSDT,{oi},{oi * 70000},2.5,1.8,2.0,1.1" for t, oi in rows]
    return METRICS_HEADER + "\n".join(lines) + "\n"


# ---- sources ---------------------------------------------------------------------------------
def test_metrics_file_is_verified_sorted_and_renamed():
    day = date(2026, 11, 9)
    get, _ = archive_getter({f"BTCUSDT-metrics-{day}.zip": metrics_csv(day, [("00:10:00", 3.0), ("00:05:00", 2.0)])})
    frame = BinancePositioning(bytes_getter=get).metrics_day("BTCUSDT", day)
    # F-050: in these weeks a row stamped 00:05 was measured at 00:10, and it is known 5 minutes later (F-091).
    assert frame.index.tolist() == [pd.Timestamp("2026-11-09T00:15Z"), pd.Timestamp("2026-11-09T00:20Z")]
    assert frame["alt_oi"].tolist() == [2.0, 3.0] and frame["alt_account_ls"].iloc[0] == 2.0


def test_damaged_and_unpublished_files():
    day = date(2026, 11, 9)
    bad, _ = archive_getter({f"BTCUSDT-metrics-{day}.zip": metrics_csv(day, [("00:05:00", 1.0)])}, corrupt=True)
    with pytest.raises(ProviderError, match="checksum"):
        BinancePositioning(bytes_getter=bad).metrics_day("BTCUSDT", day)
    none, _ = archive_getter({})
    assert BinancePositioning(bytes_getter=none).metrics_day("BTCUSDT", day) is None


def test_funding_month_file_and_live_endpoint():
    get, _ = archive_getter({"BTCUSDT-fundingRate-2024-01.zip":
                             "calc_time,funding_interval_hours,last_funding_rate\n1704067200000,8,0.0003\n1704096000000,8,0.0002\n"})
    f = BinancePositioning(bytes_getter=get).funding_month("BTCUSDT", 2024, 1)
    assert f["alt_funding"].tolist() == [0.0003, 0.0002] and f.index[0] == pd.Timestamp("2024-01-01T00:00Z")

    def json_get(url, params):
        start = params["startTime"]
        rows = [{"fundingTime": 1793491200000 + k * 28_800_000 + (3 if k == 1 else 0), "fundingRate": "0.0001"} for k in range(3)]
        return [r for r in rows if r["fundingTime"] >= start], {}
    live = BinancePositioning(json_getter=json_get).funding_recent("BTCUSDT", datetime(2026, 11, 1, tzinfo=timezone.utc))
    assert live["alt_funding_hours"].tolist() == [8.0, 8.0, 8.0]
    assert live.index[1] == pd.Timestamp(1793520000000, unit="ms", tz="UTC")  # 3 ms late, floored to the second


def test_dvol_pages_backwards_and_is_known_after_the_hour():
    hour = 3_600_000
    t0 = int(datetime(2026, 1, 1, tzinfo=timezone.utc).timestamp() * 1000)
    candles = [[t0 + k * hour, 50, 51, 49, 50 + k] for k in range(5)]
    pages = []

    def getter(url):
        end = int(url.split("end_timestamp=")[1].split("&")[0])
        page = [c for c in candles if c[0] <= end][-2:]  # at most 2 per page, newest first
        pages.append(end)
        cont = page[0][0] - 1 if len(page) == 2 and page[0][0] > candles[0][0] else None
        return {"result": {"data": page, "continuation": cont}}
    out = DeribitVolatility(getter=getter).dvol_hourly("BTC", datetime(2026, 1, 1, tzinfo=timezone.utc),
                                                       datetime(2026, 1, 1, 5, tzinfo=timezone.utc))
    assert out["alt_dvol"].tolist() == [50, 51, 52, 53, 54] and len(pages) >= 3
    assert out.index[0] == pd.Timestamp("2026-01-01T01:00Z")  # candle opened 00:00, known at 01:00


@pytest.mark.parametrize("day,known", [("2026-09-30", "00:10"), ("2026-10-01", "00:15"), ("2026-11-15", "00:15"), ("2026-11-16", "00:10")])
def test_only_the_files_of_some_weeks_are_stamped_early(day, known):
    """F-091: measured against 1-minute mark prices on 2026-12-20."""
    d = date.fromisoformat(day)
    get, _ = archive_getter({f"BTCUSDT-metrics-{d}.zip": metrics_csv(d, [("00:05:00", 2.0)])})
    frame = BinancePositioning(bytes_getter=get).metrics_day("BTCUSDT", d)
    assert frame.index.tolist() == [pd.Timestamp(f"{day}T{known}Z")]


def test_live_metrics_use_the_file_convention():
    """F-091: live snapshots stamped 12:05 were measured then, and the taker volume stamped 12:00 covers 12:00-12:05.
    Both count as known at 12:10, like the same values in the daily file."""
    snap = int(pd.Timestamp("2026-11-10T12:05Z").timestamp() * 1000)
    taker = int(pd.Timestamp("2026-11-10T12:00Z").timestamp() * 1000)

    def json_get(url, params):
        ep = url.rsplit("/", 1)[1]
        if ep == "openInterestHist":
            return [{"timestamp": snap, "sumOpenInterest": "100", "sumOpenInterestValue": "7000000"}], {}
        if ep == "takerlongshortRatio":
            return [{"timestamp": taker, "buySellRatio": "1.5"}], {}
        return [{"timestamp": snap, "longShortRatio": "2.0"}], {}
    live = BinancePositioning(json_getter=json_get).metrics_live(
        "BTCUSDT", datetime(2026, 11, 10, 12, tzinfo=timezone.utc), datetime(2026, 11, 10, 13, tzinfo=timezone.utc))
    assert live.index.tolist() == [pd.Timestamp("2026-11-10T12:10Z")]
    assert live.iloc[0]["alt_oi"] == 100.0 and live.iloc[0]["alt_taker_ls"] == 1.5


# ---- alignment: the look-ahead guard ----------------------------------------------------------
def five_minute_bars(n=6, start=utc(2026, 11, 9, 0, 0)):
    idx = pd.date_range(start, periods=n, freq="5min", tz="UTC").as_unit("ns")
    return pd.DataFrame({"open": 1.0, "high": 1.0, "low": 1.0, "close": 1.0, "volume": 1.0}, index=idx)


def metric_frame(times_values):
    idx = pd.DatetimeIndex([pd.Timestamp(t) for t, _ in times_values]).as_unit("ns")
    idx.name = "known_at"
    return pd.DataFrame({"alt_oi": [v for _, v in times_values]}, index=idx)


def test_value_published_at_the_close_is_not_used_by_that_bar():
    bars = five_minute_bars(3)  # bars open 00:00, 00:05, 00:10; close 00:05, 00:10, 00:15
    frame = metric_frame([("2026-11-09T00:05Z", 1.0), ("2026-11-09T00:09:59Z", 2.0)])
    out = attach(bars, "5m", {"metrics": frame})
    # Bar 0 closes 00:05: the 00:05 value is NOT yet usable. Bar 1 closes 00:10: uses the 00:09:59 value.
    assert np.isnan(out["alt_oi"].iloc[0]) and out["alt_oi"].iloc[1] == 2.0 and out["alt_oi"].iloc[2] == 2.0


def test_stale_values_are_not_carried_across_gaps():
    bars = five_minute_bars(12)
    out = attach(bars, "5m", {"metrics": metric_frame([("2026-11-09T00:00Z", 7.0)])})
    limit = MAX_AGE["metrics"]
    closes = bars.index + pd.Timedelta(minutes=5)
    expected = [(c - pd.Timestamp("2026-11-09T00:00Z")) <= limit for c in closes]
    assert [not np.isnan(v) for v in out["alt_oi"]] == expected


def test_future_rows_never_change_past_bars():
    bars = five_minute_bars(6)
    past = metric_frame([("2026-11-09T00:01Z", 1.0), ("2026-11-09T00:12Z", 2.0)])
    future = metric_frame([("2026-11-09T00:01Z", 1.0), ("2026-11-09T00:12Z", 2.0), ("2026-11-09T00:20Z", 99.0)])
    a, b = attach(bars, "5m", {"metrics": past}), attach(bars, "5m", {"metrics": future})
    first = bars.index + pd.Timedelta(minutes=5) <= pd.Timestamp("2026-11-09T00:20Z")
    assert np.allclose(a["alt_oi"][first], b["alt_oi"][first], equal_nan=True)


# ---- service: caching and coverage ------------------------------------------------------------
class FakePositioning:
    def __init__(self, days):
        self.days, self.calls = days, []

    def metrics_day(self, symbol, day):
        self.calls.append(("metrics", day))
        return self._day(day)

    def _day(self, day):
        if day not in self.days:
            return None
        start = pd.Timestamp(day, tz="UTC")
        idx = pd.date_range(start + pd.Timedelta(minutes=5), periods=288, freq="5min").as_unit("ns")
        idx.name = "known_at"
        oi = 90_000 + np.arange(288, dtype="float64")
        return pd.DataFrame({"alt_oi": oi, "alt_oi_value": oi * 70000, "alt_top_account_ls": 2.5, "alt_top_position_ls": 1.8,
                             "alt_account_ls": 2.0, "alt_taker_ls": 1.1}, index=idx)

    def metrics_live(self, symbol, start, end):
        self.calls.append(("metrics_live", start))
        frames = [self._day(d.date()) for d in pd.date_range(start.date(), end.date())]
        frames = [f for f in frames if f is not None]
        live = pd.concat(frames) if frames else pd.DataFrame()
        return live[live.index <= pd.Timestamp(end)] if len(live) else live

    def funding_month(self, symbol, year, month):
        self.calls.append(("funding_month", year, month))
        start = pd.Timestamp(year=year, month=month, day=1, tz="UTC")
        idx = pd.date_range(start, periods=90, freq="8h").as_unit("ns")
        idx.name = "known_at"
        return pd.DataFrame({"alt_funding": 0.0001, "alt_funding_hours": 8.0}, index=idx)

    def funding_recent(self, symbol, start):
        self.calls.append(("funding_recent", start))
        return self.funding_month(symbol, start.year, start.month)


class FakeVolatility:
    def __init__(self):
        self.calls = []

    def dvol_hourly(self, currency, start, end):
        self.calls.append((start, end))
        idx = pd.date_range(start + timedelta(hours=1), end, freq="1h", inclusive="left").as_unit("ns")
        idx.name = "known_at"
        return pd.DataFrame({"alt_dvol": 50.0}, index=idx)


def service(tmp_path, days, now=utc(2026, 11, 12, 9)):
    return AltDataService(tmp_path / "alt", FakePositioning(days), FakeVolatility(), clock=FakeClock(now))


def test_service_caches_finished_days_and_skips_today(tmp_path):
    from tradinglab.contracts import load_contracts
    btc = load_contracts()["BTC"]
    svc = service(tmp_path, {date(2026, 11, 10), date(2026, 11, 11), date(2026, 11, 12)})
    frames, warnings = svc.frames(btc, utc(2026, 11, 10), utc(2026, 11, 12, 9))
    assert ("metrics", date(2026, 11, 12)) not in svc.positioning.calls  # today: never asked from the archive
    live = [w for w in warnings if "live statistics" in w]
    assert live and "2026-11-09" in live[0] and "2026-11-12" in live[0]  # unpublished warm-up day and today, filled live
    calls = len(svc.positioning.calls)
    svc.frames(btc, utc(2026, 11, 10), utc(2026, 11, 12, 9))
    later = svc.positioning.calls[calls:]
    assert [c for c in later if c[0] == "metrics"] == [("metrics", date(2026, 11, 9))]  # finished days come from the cache
    assert not [c for c in later if c[0] == "metrics_live"]  # live data reused within 5 minutes
    assert frames["metrics"].index.max() <= pd.Timestamp("2026-11-12T09:00Z") and frames["dvol"]["alt_dvol"].notna().all()


def test_es_has_no_positioning_data(tmp_path):
    from tradinglab.altdata.service import AltDataNotConfigured
    from tradinglab.contracts import load_contracts
    with pytest.raises(AltDataNotConfigured, match="BTC and ETH only"):
        service(tmp_path, set()).frames(load_contracts()["ES"], utc(2026, 11, 10), utc(2026, 11, 11))
