"""Liquidity heatmap (Phase 13, D-096): order-book sampling, per-minute storage, archive bands, API."""
from __future__ import annotations

import hashlib
import io
import zipfile
from datetime import date, timedelta

import pandas as pd
import pytest
from fastapi.testclient import TestClient

from conftest import FakeClock, utc
from tradinglab.api.app import create_app
from tradinglab.contracts import load_contracts
from tradinglab.data.cache import BarCache
from tradinglab.data.errors import ProviderError
from tradinglab.data.service import MarketDataService
from tradinglab.orderflow.heatmap import (RETENTION_DAYS, BookRecorder, DepthBands, band_cells, book_cells,
                                          group_levels)


class Mono:
    def __init__(self):
        self.t = 0.0

    def __call__(self):
        return self.t


def depth_body(ms, bids, asks):
    return {"lastUpdateId": 1, "E": ms, "T": ms, "bids": [[str(p), str(q)] for p, q in bids],
            "asks": [[str(p), str(q)] for p, q in asks]}


class FakeDepth:
    """Serves queued order books; records every call."""

    def __init__(self, books):
        self.books, self.calls = list(books), []

    def __call__(self, url, params):
        self.calls.append((url, dict(params)))
        return self.books.pop(0), {}


def ms(dt):
    return int(dt.timestamp() * 1000)


def test_levels_are_grouped_into_rows_by_floor():
    rows = group_levels([["100.0", "1"], ["109.9", "2"], ["110.0", "4"], ["99.9", "0"]], 10.0)
    assert rows == {10: 3.0, 11: 4.0}   # 99.9 has zero quantity and is dropped


def test_samples_average_per_minute_and_flush_on_the_next_minute(tmp_path):
    t0 = utc(2026, 11, 30, 12, 0, 5)
    clock, mono = FakeClock(t0), Mono()
    books = [depth_body(ms(t0), [(100, 1)], [(110, 2)]),
             depth_body(ms(t0 + timedelta(seconds=20)), [(100, 3)], [(110, 2)]),
             depth_body(ms(t0 + timedelta(seconds=60)), [(100, 5)], [])]
    getter = FakeDepth(books)
    rec = BookRecorder(tmp_path, json_getter=getter, clock=clock, monotonic=mono)
    rec.sample("BTC", "BTCUSDT", 10.0)
    mono.t = 2.0
    rec.sample("BTC", "BTCUSDT", 10.0)          # within SAMPLE_SECONDS: reused, no request
    assert len(getter.calls) == 1
    assert getter.calls[0][1] == {"symbol": "BTCUSDT", "limit": 1000}
    mono.t = 20.0
    rec.sample("BTC", "BTCUSDT", 10.0)
    assert not rec.path("BTC", t0.date()).exists()   # the minute is still open
    mono.t = 60.0
    rec.sample("BTC", "BTCUSDT", 10.0)          # next minute: 12:00 is written
    lines = rec.path("BTC", t0.date()).read_text().splitlines()
    minute = int(utc(2026, 11, 30, 12).timestamp())
    assert lines == [f"{minute},-1,10,10,2", f"{minute},1,11,10,2"]   # bids average (1+3)/2
    frame = rec.minutes("BTC", utc(2026, 11, 30), utc(2026, 12, 1))
    # the open 12:01 minute is included from memory
    assert sorted(frame["minute"].unique().tolist()) == [minute, minute + 60]


def test_old_recordings_are_deleted_after_the_retention_period(tmp_path):
    old = tmp_path / "BTC" / f"{(utc(2026, 11, 30) - timedelta(days=RETENTION_DAYS + 1)).date()}.csv"
    keep = tmp_path / "BTC" / "2026-11-29.csv"
    old.parent.mkdir(parents=True)
    old.write_text("1,1,1,1,1\n")
    keep.write_text("1,1,1,1,1\n")
    t0 = utc(2026, 11, 30, 12)
    rec = BookRecorder(tmp_path, json_getter=FakeDepth([depth_body(ms(t0), [(100, 1)], [])]),
                       clock=FakeClock(t0), monotonic=Mono())
    rec.sample("BTC", "BTCUSDT", 10.0)
    assert not old.exists() and keep.exists()


def test_book_cells_average_over_sampled_minutes_and_count_missing_rows_as_zero():
    bar = int(utc(2026, 11, 30, 12).timestamp())
    minutes = pd.DataFrame({
        "minute": [bar, bar, bar + 60],
        "side": [-1, 1, -1],
        "k": [10, 11, 10],
        "row": [10.0, 10.0, 10.0],
        "qty": [2.0, 1.0, 4.0],
    })
    cells = book_cells(minutes, 300, 10.0)
    # bids at 100-110 (mid 105): (2*105 + 4*105) / 2 minutes; asks (mid 115): 1*115 / 2 minutes
    assert cells["t"] == [bar, bar] and cells["k"] == [10, 11]
    assert cells["v"] == [pytest.approx(-315.0), pytest.approx(57.5)]
    assert cells["bar_minutes"] == {bar: 2}


def test_book_cells_rebin_rows_recorded_at_another_size():
    minutes = pd.DataFrame({"minute": [0, 0], "side": [1, 1], "k": [20, 21], "row": [5.0, 5.0], "qty": [1.0, 1.0]})
    cells = book_cells(minutes, 60, 10.0)
    assert cells["k"] == [10] and cells["v"] == [pytest.approx(102.5 + 107.5)]


def make_zip(text, name):
    buffer = io.BytesIO()
    with zipfile.ZipFile(buffer, "w") as bundle:
        bundle.writestr(name.replace(".zip", ".csv"), text)
    data = buffer.getvalue()
    return data, f"{hashlib.sha256(data).hexdigest()}  {name}".encode()


def depth_csv(stamps, scale=1.0):
    rows = ["timestamp,percentage,depth,notional"]
    for s in stamps:
        for pct, notional in ((-5, 50), (-1, 20), (-0.2, 5), (0.2, 6), (1, 30), (5, 60)):
            rows.append(f"{s},{pct:.2f},1,{notional * scale}")
    return "\n".join(rows) + "\n"


def test_band_cells_are_differences_between_cumulative_levels():
    frame = pd.DataFrame({"ts": pd.to_datetime(["2026-11-28 00:00:02"] * 6, utc=True),
                          "pct": [-5, -1, -0.2, 0.2, 1, 5], "notional": [50, 20, 5, 6, 30, 60]})
    cells = band_cells(frame, 300)
    bands = sorted(zip(cells["lo"], cells["hi"], cells["v"]))
    assert bands == [(-5, -1, 30), (-1, -0.2, 15), (-0.2, 0.0, 5), (0.0, 0.2, 6), (0.2, 1, 24), (1, 5, 30)]


def test_archive_day_is_verified_cached_and_unpublished_days_retry_later(tmp_path):
    archive, checksum = make_zip(depth_csv(["2026-11-28 00:00:02", "2026-11-28 00:00:32"]), "BTCUSDT-bookDepth-2026-11-28.zip")
    urls = []

    def getter(url):
        urls.append(url)
        if "2026-11-29" in url:
            return None
        return checksum if url.endswith("CHECKSUM") else archive

    mono = Mono()
    bands = DepthBands(tmp_path, bytes_getter=getter, clock=FakeClock(utc(2026, 11, 30, 9)), monotonic=mono)
    frame = bands.fetch("BTCUSDT", date(2026, 11, 28))
    assert "/daily/bookDepth/BTCUSDT/BTCUSDT-bookDepth-2026-11-28.zip" in urls[0]
    assert len(frame) == 12 and isinstance(bands.cached("BTCUSDT", date(2026, 11, 28)), pd.DataFrame)
    assert bands.fetch("BTCUSDT", date(2026, 11, 29)) is None
    calls = len(urls)
    assert bands.fetch("BTCUSDT", date(2026, 11, 29)) is None and len(urls) == calls   # not asked again yet
    assert bands.cached("BTCUSDT", date(2026, 11, 29)) is None   # recent: no "never published" marker


def test_damaged_archive_is_refused(tmp_path):
    archive, _ = make_zip(depth_csv(["2026-11-28 00:00:02"]), "BTCUSDT-bookDepth-2026-11-28.zip")
    bad = f"{'0' * 64}  x.zip".encode()
    bands = DepthBands(tmp_path, bytes_getter=lambda url: bad if url.endswith("CHECKSUM") else archive,
                       clock=FakeClock(utc(2026, 11, 30)))
    with pytest.raises(ProviderError, match="checksum"):
        bands.fetch("BTCUSDT", date(2026, 11, 28))


def make_client(tmp_path, now, depth_books=(), archive_getter=lambda url: None):
    clock = FakeClock(now)
    svc = MarketDataService(load_contracts(), {}, BarCache(tmp_path / "bars", clock=clock), clock=clock)
    recorder = BookRecorder(tmp_path / "book", json_getter=FakeDepth(depth_books), clock=clock, monotonic=Mono())
    bands = DepthBands(tmp_path / "bands", bytes_getter=archive_getter, clock=clock, monotonic=Mono())
    return TestClient(create_app(svc, web_dir=tmp_path / "none", book_recorder=recorder, depth_bands=bands)), recorder


def test_sample_endpoint_returns_the_current_book_in_rows(tmp_path):
    now = utc(2026, 11, 30, 12, 0, 30)
    client, _ = make_client(tmp_path, now, [depth_body(ms(now), [(59000.5, 1), (58991, 2)], [(59001, 3)])])
    body = client.post("/api/heatmap/sample", params={"symbol": "BTC"}).json()
    assert body["row_size"] == 10.0 and body["best_bid"] == 59000.5 and body["best_ask"] == 59001.0
    assert body["bids"] == [[58990.0, 2.0], [59000.0, 1.0]] and body["asks"] == [[59000.0, 3.0]]


def test_heatmap_endpoint_returns_recorded_cells(tmp_path):
    now = utc(2026, 11, 30, 12, 0, 30)
    client, recorder = make_client(tmp_path, now, [depth_body(ms(now), [(59000.5, 1)], [(59011, 2)])])
    client.post("/api/heatmap/sample", params={"symbol": "BTC"})
    body = client.get("/api/heatmap", params={"symbol": "BTC", "interval": "5m", "source": "book",
                                              "start": "2026-11-30T00:00:00Z"}).json()
    bar = int(utc(2026, 11, 30, 12).timestamp())
    assert body["cells"]["t"] == [bar, bar] and body["cells"]["k"] == [5900, 5901]
    assert body["cells"]["v"][0] == pytest.approx(-59005.0) and body["cells"]["v"][1] == pytest.approx(2 * 59015.0)
    assert body["recorded"]["minutes"] == 1 and body["notes"]


def test_bands_endpoint_loads_a_few_days_per_call_newest_first(tmp_path):
    now = utc(2026, 11, 30, 9)
    fetched = []

    def getter(url):
        day = url.split("bookDepth-")[1][:10]
        fetched.append(day)
        archive, checksum = make_zip(depth_csv([f"{day} 00:00:02"]), f"BTCUSDT-bookDepth-{day}.zip")
        return checksum if url.endswith("CHECKSUM") else archive

    client, _ = make_client(tmp_path, now, archive_getter=getter)
    params = {"symbol": "BTC", "interval": "1h", "source": "bands", "start": "2026-11-24T00:00:00Z"}
    first = client.get("/api/heatmap", params=params).json()
    assert sorted(set(fetched), reverse=True) == ["2026-11-29", "2026-11-28", "2026-11-27"]
    assert first["pending_days"] == 3 and first["days_shown"] == 3
    assert any("published tomorrow" in w for w in first["warnings"])
    second = client.get("/api/heatmap", params=params).json()
    assert second["pending_days"] == 0 and second["days_shown"] == 6
    assert len(second["cells"]["t"]) == 6 * 6   # six bands per day, one snapshot each at 00:00


def test_heatmap_refuses_markets_without_a_binance_book(tmp_path):
    client, _ = make_client(tmp_path, utc(2026, 11, 30, 12))
    response = client.get("/api/heatmap", params={"symbol": "ES"})
    assert response.status_code == 400 and "crypto" in response.json()["message"]
