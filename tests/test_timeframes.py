"""Longer timeframes (30m, 2h, 4h, 1d) and 24-hour live footprints with background loading."""
from datetime import timedelta

import pandas as pd
import pytest
from fastapi.testclient import TestClient

from conftest import FakeAdapter, FakeClock, make_bars, utc
from test_orderflow import FakeTrades, minute_trades
from tradinglab.api.app import create_app
from tradinglab.contracts import load_contracts
from tradinglab.data.cache import BarCache
from tradinglab.data.resample import aggregate, bucket_starts, split_complete
from tradinglab.data.schema import INTERVALS
from tradinglab.data.service import MarketDataService
from tradinglab.orderflow.trades import TradeService
from tradinglab.quality import gap_report

CONTRACTS = load_contracts()
ES, BTC = CONTRACTS["ES"], CONTRACTS["BTC"]


def idx(*stamps):
    return pd.DatetimeIndex([pd.Timestamp(s) for s in stamps]).as_unit("ns")


def test_all_timeframes_are_offered():
    assert list(INTERVALS) == ["1m", "3m", "5m", "15m", "30m", "1h", "2h", "4h", "6h", "12h", "1d", "1w", "1M"]


def test_cme_two_hour_bars_start_at_the_session_open_in_summer_and_winter():
    # CME opens 17:00 Chicago: 22:00 UTC in summer (CDT), 23:00 UTC in winter (CST).
    summer = bucket_starts(idx("2026-07-14T22:00Z", "2026-07-14T23:00Z", "2026-07-15T00:00Z"), "2h", ES.session)
    assert list(summer) == list(idx("2026-07-14T22:00Z", "2026-07-14T22:00Z", "2026-07-15T00:00Z"))
    winter = bucket_starts(idx("2026-01-14T23:00Z", "2026-01-15T00:00Z", "2026-01-15T01:00Z"), "2h", ES.session)
    assert list(winter) == list(idx("2026-01-14T23:00Z", "2026-01-14T23:00Z", "2026-01-15T01:00Z"))


def test_crypto_four_hour_bars_start_at_utc_midnight():
    out = bucket_starts(idx("2026-11-10T03:00Z", "2026-11-10T04:00Z", "2026-11-10T07:59Z"), "4h", BTC.session)
    assert list(out) == list(idx("2026-11-10T00:00Z", "2026-11-10T04:00Z", "2026-11-10T04:00Z"))


def test_daily_bar_is_one_trading_day_stamped_at_its_open():
    # Wednesday 14 Jan 2026 trade date runs Tue 17:00 to Wed 16:00 Chicago (23:00 to 22:00 UTC).
    bars = make_bars(utc(2026, 1, 13, 23), 23, minutes=60, price=100.0, step=1.0)
    daily = aggregate(bars, "1d", ES.session)
    assert list(daily.index) == list(idx("2026-01-13T23:00Z"))
    row = daily.iloc[0]
    assert (row.open, row.close, row.volume) == (bars.open.iloc[0], bars.close.iloc[-1], bars.volume.sum())


def test_thirty_minutes_by_hand():
    bars = make_bars(utc(2026, 11, 10, 0, 0), 4, minutes=15, price=100.0, step=1.0)
    out = aggregate(bars, "30m", BTC.session)
    assert list(out.index) == list(idx("2026-11-10T00:00Z", "2026-11-10T00:30Z"))
    first = out.iloc[0]
    assert first.open == bars.open.iloc[0] and first.high == bars.high.iloc[:2].max()
    assert first.low == bars.low.iloc[:2].min() and first.close == bars.close.iloc[1]


def test_completeness_respects_the_session_close():
    # A CME 4h bar from 13:00 to 17:00 Chicago is complete at the 16:00 close (21:00 UTC in winter).
    bars = make_bars(utc(2026, 1, 14, 19), 3, minutes=60)  # 13:00, 14:00, 15:00 Chicago
    derived = aggregate(bars, "4h", ES.session)
    done, forming = split_complete(derived, "4h", ES.session, utc(2026, 1, 14, 22))
    assert len(done) == 1 and forming.empty
    done, forming = split_complete(derived, "4h", ES.session, utc(2026, 1, 14, 21, 30))  # before the close
    assert done.empty and len(forming) == 1


def service(tmp_path, data, now, name="yfinance"):
    adapter = FakeAdapter(data)
    adapter.name = name
    clock = FakeClock(now)
    return MarketDataService(CONTRACTS, {name: adapter}, BarCache(tmp_path, clock=clock), clock=clock)


def test_service_builds_completed_4h_bars_and_a_provisional_one(tmp_path):
    now = utc(2026, 1, 15, 1, 30)  # 19:30 Chicago: inside the 17:00-21:00 bar
    svc = service(tmp_path, {"ES=F": make_bars(utc(2026, 1, 13, 23), 26, minutes=60)}, now)
    out = svc.get_bars("ES", "4h", "yfinance", utc(2026, 1, 14), now, include_provisional=True)
    assert len(out.bars) >= 4 and out.interval == "4h"
    assert all((t.tz_convert("America/Chicago").hour - 17) % 4 == 0 for t in out.bars.index)
    assert out.provisional is not None and len(out.provisional) == 1  # the 17:00-21:00 Chicago bar is still forming


def test_gap_report_for_derived_bars(tmp_path):
    bars = make_bars(utc(2026, 1, 13, 23), 23, minutes=60)
    two_hour = aggregate(bars, "2h", ES.session)
    report = gap_report(two_hour, "2h", ES.session)
    assert report.missing == 0 and report.present_pct == 100.0


def test_bars_endpoint_serves_every_timeframe(tmp_path):
    now = utc(2026, 1, 16, 21)
    data = {"ES=F": make_bars(utc(2026, 1, 12, 23), 24 * 4, minutes=60)}
    adapter = FakeAdapter(data); adapter.name = "yfinance"
    clock = FakeClock(now)
    svc = MarketDataService(CONTRACTS, {"yfinance": adapter}, BarCache(tmp_path, clock=clock), clock=clock)
    c = TestClient(create_app(svc, web_dir=tmp_path / "none"))
    assert c.get("/api/meta").json()["intervals"] == list(INTERVALS)
    for interval in ("2h", "4h", "1d"):
        body = c.get("/api/bars", params={"symbol": "ES", "interval": interval, "days": 180}).json()
        assert body["interval"] == interval and body["bars"], (interval, body)


# ---- 24-hour live footprints --------------------------------------------------------------------
def history_client(tmp_path, now):
    clock = FakeClock(now)
    bars_adapter = FakeAdapter({"BTCUSDT": make_bars(now - timedelta(days=1), 280)})
    bars_adapter.name = "binance"; bars_adapter.symbol_attribute = "binance_symbol"
    svc = MarketDataService(CONTRACTS, {"binance": bars_adapter}, BarCache(tmp_path / "bars", clock=clock), clock=clock)
    trades = TradeService({"binance": FakeTrades(minute_trades(now - timedelta(hours=26), 26 * 60))}, tmp_path / "trades", clock=clock)
    trades.history.pace = 0.0
    return TestClient(create_app(svc, web_dir=tmp_path / "none", trade_service=trades)), trades


def test_older_hours_are_deferred_not_refused(tmp_path):
    now = utc(2026, 11, 12, 9, 30)
    _, trades = history_client(tmp_path, now)
    out = trades.get_trades(BTC, now - timedelta(hours=6), now, defer=True)
    assert out.missing_hours and max(out.missing_hours) < pd.Timestamp(now).floor("h")  # the newest data loads first
    assert len(out.trades) > 0


def test_a_24_hour_live_footprint_fills_in_from_the_background(tmp_path):
    now = utc(2026, 11, 12, 9, 30)
    client, trades = history_client(tmp_path, now)
    first = client.get("/api/footprint", params={"symbol": "BTC", "interval": "1h", "minutes": 24 * 60}).json()
    assert first["history"]["loading"] is True and first["history"]["missing_hours"] > 0
    assert any("background" in w for w in first["warnings"])
    if trades.history._thread is not None:
        trades.history._thread.join(timeout=30)  # server: the loader thread finishes (fake data, no pacing)
    else:
        while trades.history.step() != "done":   # browser (D-092): no threads, the page's engine steps it
            pass
    second = client.get("/api/footprint", params={"symbol": "BTC", "interval": "1h", "minutes": 24 * 60}).json()
    assert second["history"]["loading"] is False and second["history"]["missing_hours"] == 0
    assert len(second["bars"]) >= 24 and len(second["bars"]) > len(first["bars"])


def test_past_the_half_hour_the_newest_candles_are_there_at_once(tmp_path):
    """F-087: the unfinished hour used to wait for the background once it was over 30 minutes old."""
    now = utc(2026, 11, 12, 9, 50)
    _, trades = history_client(tmp_path, now)
    trades.history.schedule = lambda *a: None  # nothing arrives from the background in this test
    out = trades.get_trades(BTC, now - timedelta(minutes=60), now, defer=True)
    assert out.trades["ts"].iloc[-1] >= pd.Timestamp(now - timedelta(minutes=2))
    assert (utc(2026, 11, 12, 9), now - timedelta(minutes=30)) in out.gaps
    assert (utc(2026, 11, 12, 8), utc(2026, 11, 12, 9)) in out.gaps


def test_a_candle_whose_older_trades_are_missing_stays_out(tmp_path):
    """F-087: an hour cached from partway counted as complete, so its first candle showed too little volume."""
    now = utc(2026, 11, 12, 9, 50)
    client, trades = history_client(tmp_path, now)
    trades.history.schedule = lambda *a: None
    for minutes in (30, 60):  # first a short window, then a longer one over the same hour
        body = client.get("/api/footprint", params={"symbol": "BTC", "interval": "15m", "minutes": minutes}).json()
    assert body["history"]["loading"] is True
    # Trades from 09:00 to 09:20 are missing: no candle at 09:00 or 09:15, the others are complete.
    assert [pd.Timestamp(b["time"], unit="s", tz="UTC").strftime("%H:%M") for b in body["bars"]] == ["08:45", "09:30", "09:45"]


def test_todays_candle_has_a_footprint(tmp_path):
    """D-131: the daily timeframe covers today, from midnight UTC."""
    client, _ = history_client(tmp_path, utc(2026, 11, 12, 0, 20))
    body = client.get("/api/footprint", params={"symbol": "BTC", "interval": "1d"}).json()
    assert [pd.Timestamp(b["time"], unit="s", tz="UTC") for b in body["bars"]] == [pd.Timestamp(utc(2026, 11, 12))]


def test_live_window_is_capped_at_24_hours(tmp_path):
    client, _ = history_client(tmp_path, utc(2026, 11, 12, 9, 30))
    assert client.get("/api/footprint", params={"symbol": "BTC", "minutes": 24 * 60 + 1}).status_code == 422


@pytest.mark.parametrize("drop,longest", [([5], 1), ([5, 6], 2), ([3, 8, 9], 2)])
def test_gap_report_with_one_or_more_missing_bars(drop, longest):
    """F-056: exactly one missing bar used to crash the report (and the whole chart request)."""
    bars = make_bars(utc(2026, 1, 14, 15), 12, minutes=60)
    report = gap_report(bars.drop(bars.index[drop]), "1h", ES.session)
    assert report.missing == len(drop) and report.largest_gap_bars == longest
    assert report.largest_gap_start == bars.index[drop[0] if longest == 1 or drop == [5, 6] else 8].isoformat()


def test_time_left_uses_actual_throughput(tmp_path, monkeypatch):
    import tradinglab.orderflow.trades as tr
    _, trades = history_client(tmp_path, utc(2026, 11, 12, 9, 30))
    loader = trades.history
    loader._pending["BTC"] = (BTC, {utc(2026, 11, 12, h) for h in range(4)})
    assert loader.eta_minutes("BTC") == 8.0          # 4 hours x 120 s before anything is measured
    clock = iter([1000.0])
    monkeypatch.setattr(tr.time, "monotonic", lambda: next(clock))
    loader._started, loader._done = 400.0, 3           # 3 hours in 600 s -> 200 s per hour, delays included
    assert loader.eta_minutes("BTC") == round(4 * 200 / 60, 1)


def test_daily_bars_are_labelled_by_trade_date(tmp_path):
    now = utc(2026, 1, 16, 21)
    adapter = FakeAdapter({"ES=F": make_bars(utc(2026, 1, 12, 23), 24 * 4, minutes=60)}); adapter.name = "yfinance"
    clock = FakeClock(now)
    svc = MarketDataService(CONTRACTS, {"yfinance": adapter}, BarCache(tmp_path, clock=clock), clock=clock)
    c = TestClient(create_app(svc, web_dir=tmp_path / "none"))
    bars = c.get("/api/bars", params={"symbol": "ES", "interval": "1d", "days": 180}).json()["bars"]
    first = bars[0]
    # Opens Monday 12 Jan 17:00 Chicago (23:00 UTC) but is Tuesday's trading day; never called "overnight".
    assert first["session"] == "day" and first["trade_date"] == "2026-01-13"
    assert all(b["session"] == "day" for b in bars)


# ---- crypto daily bars: the UTC calendar day (F-068) -------------------------------------

def test_crypto_daily_bar_is_the_utc_calendar_day():
    # contracts.toml: crypto's trading day is the UTC calendar day, so day D opens at 00:00 UTC on D itself,
    # not the evening before as on CME.
    from datetime import date
    from tradinglab.sessions import session_open_utc
    assert session_open_utc(date(2026, 11, 30), BTC.session) == utc(2026, 11, 30)
    bars = make_bars(utc(2026, 11, 28), 48, minutes=60, price=100.0, step=1.0)
    daily = aggregate(bars, "1d", BTC.session)
    assert list(daily.index) == list(idx("2026-11-28T00:00Z", "2026-11-29T00:00Z"))
    assert daily.iloc[0].volume == bars.volume.iloc[:24].sum()


def test_crypto_forming_day_is_provisional_never_complete(tmp_path):
    now = utc(2026, 11, 30, 7, 30)
    svc = service(tmp_path, {"BTCUSDT": make_bars(utc(2026, 11, 26), 4 * 24 + 7, minutes=60, price=60000.0)}, now, name="binance")
    svc.adapters["binance"].symbol_attribute = "binance_symbol"
    out = svc.get_bars("BTC", "1d", "binance", utc(2026, 11, 27), now, include_provisional=True)
    assert list(out.bars.index) == list(idx("2026-11-27T00:00Z", "2026-11-28T00:00Z", "2026-11-29T00:00Z"))
    assert out.provisional is not None and list(out.provisional.index) == list(idx("2026-11-30T00:00Z"))
    c = TestClient(create_app(svc, web_dir=tmp_path / "none"))
    bars = c.get("/api/bars", params={"symbol": "BTC", "interval": "1d", "days": 180, "source": "binance", "provisional": True}).json()["bars"]
    times = [b["time"] for b in bars]
    assert times == sorted(set(times)), "every daily bar exactly once, in order (the chart rejects duplicates)"
    assert [b["trade_date"] for b in bars][-2:] == ["2026-11-29", "2026-11-30"] and bars[-1]["provisional"]


def test_three_six_and_twelve_hour_bars_start_on_their_own_boundaries():
    BTC = load_contracts()["BTC"]
    three = bucket_starts(idx("2026-07-14T10:02Z", "2026-07-14T10:03Z", "2026-07-14T10:05Z"), "3m", BTC.session)
    assert [str(t)[11:16] for t in three] == ["10:00", "10:03", "10:03"]
    six = bucket_starts(idx("2026-07-14T05:00Z", "2026-07-14T06:00Z", "2026-07-14T23:00Z"), "6h", BTC.session)
    assert [str(t)[11:16] for t in six] == ["00:00", "06:00", "18:00"]
    half = bucket_starts(idx("2026-07-14T11:00Z", "2026-07-14T13:00Z"), "12h", BTC.session)
    assert [str(t)[11:16] for t in half] == ["00:00", "12:00"]
