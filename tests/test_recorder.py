"""The always-on recorder (OBRIUM item 6): storage, gaps, limits and the private read interface."""

from __future__ import annotations

import base64
import json
import sys
import threading
import urllib.error
import urllib.request

import pytest

from tradinglab.recorder.collect import Recorder
from tradinglab.recorder.server import make_server
from tradinglab.recorder.store import Store

# The recorder is a program of its own and never runs in the browser engine, which cannot open a port.
pytestmark = pytest.mark.skipif(sys.platform == "emscripten", reason="the recorder does not run in the browser")

T = 1_798_459_200_000          # 2026-12-28 12:00:00 UTC
MIN = 60_000


def trade(i, ts, price=100.0, qty=1.0, sell=False, symbol="BTCUSDT"):
    return {"stream": f"{symbol.lower()}@aggTrade", "data": {"e": "aggTrade", "s": symbol, "a": i, "p": str(price), "q": str(qty), "T": ts, "m": sell}}


def test_trades_come_back_exactly_and_survive_a_restart_within_the_same_minute(tmp_path):
    a = Store(tmp_path)
    a.add("trades", "BTCUSDT", T + 5, (100.5, 0.25, 0))
    a.flush(T + 10)
    b = Store(tmp_path)
    b.add("trades", "BTCUSDT", T + 900, (101.0, 2.0, 1))
    b.flush(T + 1000)
    assert b.read("trades", "BTCUSDT", T, T + MIN) == [[T + 5, 100.5, 0.25, 0], [T + 900, 101.0, 2.0, 1]]
    assert b.read("trades", "BTCUSDT", T + 6, T + MIN) == [[T + 900, 101.0, 2.0, 1]]


def test_a_day_of_trades_takes_little_room(tmp_path):
    s = Store(tmp_path)
    for i in range(20_000):
        s.add("trades", "BTCUSDT", T + i * 3, (48_000 + (i % 40) / 10, 0.001 * (1 + i % 9), i % 2))
    s.flush(T + MIN)
    assert s.size() < 20_000 * 12


def test_the_time_the_recorder_was_off_is_written_down_as_a_gap(tmp_path):
    first = Recorder(Store(tmp_path), ["BTCUSDT"])
    first.started(T)
    first.message(trade(1, T + 1000), T + 1000)
    first.save(T + 2000)
    again = Recorder(Store(tmp_path), ["BTCUSDT"])
    again.started(T + 10 * MIN)
    gaps = again.store.gaps(T, T + 20 * MIN)
    assert {"kind": "trades", "symbol": "BTCUSDT", "from": T + 1000, "to": T + 10 * MIN, "why": "the recorder was not running"} in gaps


def test_a_jump_in_trade_numbers_and_a_lost_connection_are_gaps(tmp_path):
    r = Recorder(Store(tmp_path), ["BTCUSDT"])
    r.message(trade(7, T), T)
    r.message(trade(8, T + 100), T + 100)
    r.message(trade(12, T + 5000), T + 5000)
    r.disconnected(T + 6000)
    r.connected(T + 9000)
    r.store.flush(T + 10_000)
    why = {(g["kind"], g["from"], g["to"], g["why"]) for g in r.store.gaps(T, T + MIN)}
    assert ("trades", T + 100, T + 5000, "3 trades missing") in why
    assert ("liquidations", T + 6000, T + 9000, "connection lost") in why
    assert [row[0] for row in r.store.read("trades", "BTCUSDT", T, T + MIN)] == [T, T + 100, T + 5000]


def test_liquidations_funding_open_interest_and_the_book_are_kept(tmp_path):
    r = Recorder(Store(tmp_path), ["BTCUSDT"])
    r.message({"stream": "!forceOrder@arr", "data": {"e": "forceOrder", "o": {"s": "BTCUSDT", "S": "SELL", "ap": "99.5", "z": "3", "T": T}}}, T)
    r.message({"stream": "!forceOrder@arr", "data": {"e": "forceOrder", "o": {"s": "DOGEUSDT", "S": "BUY", "ap": "1", "z": "3", "T": T}}}, T)
    for k in range(3):
        r.message({"stream": "btcusdt@markPrice@1s", "data": {"e": "markPriceUpdate", "s": "BTCUSDT", "E": T + k * 1000, "p": "100.1", "i": "100.0", "r": "0.0001", "T": T + 3_600_000}}, T)
    r.open_interest("BTCUSDT", {"openInterest": "12345.5", "time": T})
    r.book("BTCUSDT", {"E": T, "bids": [["100.0", "1"], ["99.9", "2"]], "asks": [["100.2", "4"]]})
    r.store.flush(T + MIN)
    read = lambda kind: r.store.read(kind, "BTCUSDT", T, T + MIN)
    assert read("liquidations") == [[T, 99.5, 3.0, 1]]
    assert read("funding") == [[T, 100.1, 100.0, 0.0001, T + 3_600_000]]
    assert read("oi") == [[T, 12345.5]]
    [[at, step, bids, asks]] = read("book")
    assert at == T and step > 0 and sum(q for _, q in bids) == 3 and sum(q for _, q in asks) == 4
    assert r.store.read("liquidations", "DOGEUSDT", T, T + MIN) == []


def test_old_days_and_anything_over_the_disk_cap_are_removed_today_never(tmp_path):
    s = Store(tmp_path, keep_days=3)
    day = 86_400_000
    for back in (5, 2, 1, 0):
        s.add("oi", "BTCUSDT", T - back * day, (1.0,))
    s.flush(T)
    s.trim(T)
    assert [p.stem for p in s.days()] == ["2026-12-26", "2026-12-27", "2026-12-28"]
    s.cap_bytes = 1
    s.trim(T)
    assert [p.stem for p in s.days()] == ["2026-12-28"]


def test_nothing_is_answered_without_the_token(tmp_path):
    store = Store(tmp_path)
    store.add("oi", "BTCUSDT", T, (5.0,))
    store.flush(T)
    server = make_server(Recorder(store, ["BTCUSDT"]), "s" * 32, "127.0.0.1", 0, origin="https://example.org")
    threading.Thread(target=server.serve_forever, daemon=True).start()
    base = f"http://127.0.0.1:{server.server_address[1]}"

    def get(path, auth=None):
        return urllib.request.urlopen(urllib.request.Request(base + path, headers={"Authorization": auth} if auth else {}), timeout=5)

    try:
        for path, auth in (("/health", None), ("/history?kind=oi&symbol=BTCUSDT&from=0&to=9999999999999", "Bearer wrong"), ("/gaps", None)):
            with pytest.raises(urllib.error.HTTPError) as no:
                get(path, auth)
            assert no.value.code == 401
        got = get(f"/history?kind=oi&symbol=BTCUSDT&from={T}&to={T + MIN}", "Bearer " + "s" * 32)
        assert json.load(got) == {"rows": [[T, 5.0]], "more": False}
        assert got.headers["Access-Control-Allow-Origin"] == "https://example.org"
        page = get("/health", "Basic " + base64.b64encode(b"me:" + b"s" * 32).decode()).read().decode()
        assert "Recorder" in page and "BTCUSDT" in page
    finally:
        server.shutdown()


def test_a_short_token_is_refused(tmp_path):
    with pytest.raises(ValueError):
        make_server(Recorder(Store(tmp_path), ["BTCUSDT"]), "short", "127.0.0.1", 0)


def test_the_copy_for_sync_is_stored_only_over_the_revision_it_was_made_from(tmp_path):
    server = make_server(Recorder(Store(tmp_path), ["BTCUSDT"]), "s" * 32, "127.0.0.1", 0)
    threading.Thread(target=server.serve_forever, daemon=True).start()
    base = f"http://127.0.0.1:{server.server_address[1]}/sync"

    def call(method="GET", query="", body=None, token="s" * 32):
        request = urllib.request.Request(base + query, data=body, method=method, headers={"Authorization": "Bearer " + token})
        return json.load(urllib.request.urlopen(request, timeout=5))

    try:
        with pytest.raises(urllib.error.HTTPError) as no:
            call("PUT", "?base=0", b"x", token="wrong")
        assert no.value.code == 401
        assert call() == {"rev": 0, "blob": None}
        assert call("PUT", "?base=0", b"first")["rev"] == 1
        with pytest.raises(urllib.error.HTTPError) as stale:       # another device saved in between
            call("PUT", "?base=0", b"late")
        assert stale.value.code == 409 and json.load(stale.value)["rev"] == 1
        for rev in range(1, 14):
            call("PUT", f"?base={rev}", f"copy {rev + 1}".encode())
        assert call()["blob"] == "copy 14"
        assert len(list((tmp_path / "sync").glob("*.bin"))) == 10      # earlier ones are kept, but not for ever
    finally:
        server.shutdown()
