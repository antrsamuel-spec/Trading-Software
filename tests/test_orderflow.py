"""Phase 3: trade data, footprints, crypto sessions and costs. No network."""
import hashlib
import io
import zipfile
from datetime import date, datetime, timedelta, timezone

import numpy as np
import pandas as pd
import pytest
from fastapi.testclient import TestClient

from backtest_helpers import Scripted, config, ohlc_bars
from conftest import FakeAdapter, FakeClock, make_bars, utc
from tradinglab.api.app import create_app
from tradinglab.backtest.engine import run_backtest
from tradinglab.backtest.orders import BUY, SELL, market
from tradinglab.contracts import load_contracts
from tradinglab.data.adapters.binance_adapter import BinanceBarAdapter
from tradinglab.data.cache import BarCache
from tradinglab.data.errors import DataLimitExceeded, InvalidRequest, ProviderError, TradeDataNotConfigured
from tradinglab.data.service import MarketDataService
from tradinglab.freshness import assess
from tradinglab.orderflow.footprint import build_footprint, compare_with_exchange_bars
from tradinglab.orderflow.trades import BinanceTradeAdapter, TradeAdapter, TradeService, _from_binance_rows, empty_trades
from tradinglab.sessions import classify_bars, is_market_open, last_market_moment, trading_day

CONTRACTS = load_contracts()
BTC, ES = CONTRACTS["BTC"], CONTRACTS["ES"]


def trades(rows):
    """rows: (utc datetime, price, size, side)."""
    frame = pd.DataFrame({
        "ts": pd.to_datetime([r[0] for r in rows], utc=True).as_unit("ns"),
        "trade_id": np.arange(1, len(rows) + 1, dtype="int64"),
        "price": [float(r[1]) for r in rows], "size": [float(r[2]) for r in rows],
        "side": [r[3] for r in rows], "trade_count": np.ones(len(rows), dtype="int64"),
    })
    return frame


# ---- 24/7 sessions -------------------------------------------------------------------
def test_crypto_is_open_on_a_saturday_and_at_any_hour():
    for moment in (utc(2026, 11, 14, 3), utc(2026, 12, 25, 12), utc(2026, 11, 13, 22, 30)):
        assert is_market_open(moment, BTC.session)
        assert last_market_moment(moment, BTC.session) == moment


def test_crypto_trading_day_is_the_utc_date():
    assert trading_day(utc(2026, 11, 14, 23, 59), BTC.session) == date(2026, 11, 14)
    out = classify_bars(pd.DatetimeIndex([utc(2026, 11, 14, 23, 55), utc(2026, 11, 15, 0, 0)]).as_unit("ns"), BTC.session)
    assert out["session"].tolist() == ["continuous", "continuous"]
    assert out["trading_day"].tolist() == [pd.Timestamp("2026-11-14"), pd.Timestamp("2026-11-15")]


def test_crypto_weekend_data_can_be_stale():
    now = utc(2026, 11, 14, 12)  # Saturday: CME is shut, crypto is not
    assert assess(now - timedelta(minutes=61), now, BTC.session).status == "stale"
    assert assess(now - timedelta(minutes=61), now, ES.session).status == "fresh"


def test_crypto_specs():
    assert BTC.roll is None and BTC.point_value == 1.0
    assert BTC.commission_model == "percent" and BTC.session.annualization_days == 365
    assert ES.commission_model == "per_contract" and ES.session.annualization_days == 252
    assert BTC.trade_source == "binance" and ES.trade_source is None


# ---- footprint, by hand ---------------------------------------------------------------
BAR1 = utc(2026, 11, 14, 12, 0)


def sample_trades():
    return trades([
        (BAR1 + timedelta(seconds=1), 100.0, 0.5, "buy"),
        (BAR1 + timedelta(seconds=2), 105.0, 0.2, "sell"),
        (BAR1 + timedelta(seconds=3), 112.3, 1.0, "buy"),
        (BAR1 + timedelta(seconds=4), 109.9, 0.3, "sell"),
        (BAR1 + timedelta(minutes=5, seconds=1), 109.0, 0.1, "sell"),
        (BAR1 + timedelta(minutes=5, seconds=2), 109.5, 0.2, "sell"),
    ])


def test_footprint_by_hand():
    bars = build_footprint(sample_trades(), BTC, "5m", 10.0, pd.Timestamp(BAR1 + timedelta(minutes=10)))
    first = bars[0]
    # Row 110.0-119.9: ask 1.0. Row 100.0-109.9: ask 0.5, bid 0.2 + 0.3 = 0.5.
    assert [(l.price, l.ask, l.bid, l.delta, l.total) for l in first.levels] == [
        (110.0, 1.0, 0.0, 1.0, 1.0), (100.0, 0.5, 0.5, 0.0, 1.0)]
    assert (first.volume, first.ask, first.bid, first.delta) == (2.0, 1.5, 0.5, 1.0)
    assert (first.open, first.high, first.low, first.close) == (100.0, 112.3, 100.0, 109.9)
    # Both rows hold 1.0; the bar's midpoint 106.15 is closer to the 100 row's middle.
    assert first.poc == 100.0
    second = bars[1]
    assert second.delta == -0.3 and second.cumulative_delta == 0.7  # 1.0 + (-0.3), exact
    assert second.poc == 100.0 and second.trades == 2


def test_fractions_sum_exactly():
    bars = build_footprint(trades([(BAR1, 100.0, 0.1, "buy"), (BAR1, 100.0, 0.2, "buy")]), BTC, "5m", 10.0,
                           pd.Timestamp(BAR1 + timedelta(minutes=5)))
    assert bars[0].volume == 0.3  # not 0.30000000000000004


def test_cumulative_delta_restarts_at_utc_midnight():
    rows = [(utc(2026, 11, 14, 23, 58), 100.0, 1.0, "buy"), (utc(2026, 11, 15, 0, 1), 100.0, 0.4, "sell")]
    bars = build_footprint(trades(rows), BTC, "5m", 10.0, pd.Timestamp(utc(2026, 11, 15, 0, 5)))
    assert [b.cumulative_delta for b in bars] == [1.0, -0.4]


def test_unknown_side_counts_in_volume_but_not_delta():
    bars = build_footprint(trades([(BAR1, 100.0, 1.0, "unknown"), (BAR1, 100.0, 0.5, "buy")]), BTC, "5m", 10.0,
                           pd.Timestamp(BAR1 + timedelta(minutes=5)))
    assert (bars[0].volume, bars[0].unknown, bars[0].delta) == (1.5, 1.0, 0.5)


def test_poc_tie_prefers_lower_price_when_equally_near_the_midpoint():
    rows = [(BAR1, 104.0, 1.0, "buy"), (BAR1, 115.9, 1.0, "buy")]
    bars = build_footprint(trades(rows), BTC, "5m", 10.0, pd.Timestamp(BAR1 + timedelta(minutes=5)))
    assert bars[0].poc == 100.0


def test_incomplete_newest_bar_is_flagged():
    bars = build_footprint(sample_trades(), BTC, "5m", 10.0, pd.Timestamp(BAR1 + timedelta(minutes=7)))
    assert [b.complete for b in bars] == [True, False]


def test_row_size_must_be_a_multiple_of_the_tick():
    with pytest.raises(InvalidRequest, match="multiple"):
        build_footprint(sample_trades(), BTC, "5m", 0.15, pd.Timestamp(BAR1))


def test_comparison_with_exchange_bars_finds_exact_matches_and_mismatches():
    bars = build_footprint(sample_trades(), BTC, "5m", 10.0, pd.Timestamp(BAR1 + timedelta(minutes=10)))
    index = pd.DatetimeIndex([BAR1, BAR1 + timedelta(minutes=5)]).as_unit("ns")
    klines = pd.DataFrame({"open": [100.0, 109.0], "high": [112.3, 109.5], "low": [100.0, 109.0],
                           "close": [109.9, 109.5], "volume": [2.0, 0.3], "taker_buy_volume": [1.5, 0.0],
                           "trade_count": [4, 2]}, index=index)
    compared, mismatches = compare_with_exchange_bars(bars, klines, BTC)
    assert (compared, mismatches) == (2, [])
    klines.loc[BAR1, "taker_buy_volume"] = 1.4
    _, mismatches = compare_with_exchange_bars(bars, klines, BTC)
    assert [m.field for m in mismatches] == ["ask (taker buy) volume"]


# ---- Binance trade adapter --------------------------------------------------------------
def test_buyer_maker_means_seller_was_the_aggressor():
    frame = _from_binance_rows([1000, 1001], [1, 2], [10.0, 10.1], [0.1, 0.2], [5, 6], [5, 8], [True, False])
    assert frame["side"].tolist() == ["sell", "buy"]
    assert frame["trade_count"].tolist() == [1, 3]


def make_zip(csv_text: str, name="BTCUSDT-trades-2026-11-10.csv"):
    buffer = io.BytesIO()
    with zipfile.ZipFile(buffer, "w") as bundle:
        bundle.writestr(name, csv_text)
    data = buffer.getvalue()
    return data, f"{hashlib.sha256(data).hexdigest()}  {name}".encode()


# Binance's per-fill "trades" daily file (F-025). Ids can have gaps.
CSV = ("id,price,qty,quote_qty,time,is_buyer_maker\n"
       "10,100.0,0.5,50.0,1794268800000,true\n13,100.1,0.2,20.02,1794268801000,false\n")


def test_daily_file_is_checksum_verified_and_parsed():
    archive, checksum = make_zip(CSV)
    urls = []

    def getter(url):
        urls.append(url)
        return checksum if url.endswith("CHECKSUM") else archive

    frame = BinanceTradeAdapter(bytes_getter=getter).fetch_day("BTCUSDT", date(2026, 11, 10))
    assert "/daily/trades/" in urls[0]  # the per-fill file, not the merged aggTrades one
    assert frame["side"].tolist() == ["sell", "buy"] and frame["size"].tolist() == [0.5, 0.2]
    assert frame["trade_count"].tolist() == [1, 1] and frame["trade_id"].tolist() == [10, 13]


def test_daily_file_without_header_row():
    archive, checksum = make_zip(CSV.split("\n", 1)[1])
    adapter = BinanceTradeAdapter(bytes_getter=lambda url: checksum if url.endswith("CHECKSUM") else archive)
    assert len(adapter.fetch_day("BTCUSDT", date(2026, 11, 10))) == 2


def test_damaged_daily_file_is_refused():
    archive, _ = make_zip(CSV)
    bad = f"{'0' * 64}  x.zip".encode()
    adapter = BinanceTradeAdapter(bytes_getter=lambda url: bad if url.endswith("CHECKSUM") else archive)
    with pytest.raises(ProviderError, match="checksum"):
        adapter.fetch_day("BTCUSDT", date(2026, 11, 10))


def test_unpublished_daily_file_returns_none():
    assert BinanceTradeAdapter(bytes_getter=lambda url: None).fetch_day("BTCUSDT", date(2026, 11, 10)) is None


def agg(i, ms, buyer_maker=False):
    return {"a": i, "p": "100.0", "q": "0.001", "f": i * 10, "l": i * 10, "T": ms, "m": buyer_maker}


def test_live_feed_pages_by_id_and_trims_to_the_window():
    start = utc(2026, 11, 10, 12)
    s = int(start.timestamp() * 1000)
    pages = [[agg(i, s + i) for i in range(1, 1001)], [agg(i, s + i) for i in range(1001, 1501)]]
    calls = []

    def getter(url, params):
        calls.append(params)
        return pages[len(calls) - 1], {}

    out = BinanceTradeAdapter(json_getter=getter).fetch_live("BTCUSDT", start, start + timedelta(milliseconds=1200))
    assert "startTime" in calls[0] and calls[1]["fromId"] == 1001
    assert len(out) == 1199  # ids 1..1199 fall inside [start, start + 1.2 s)


# ---- trade service and cache ---------------------------------------------------------------
class FakeTrades(TradeAdapter):
    name = "binance"

    def __init__(self, frame, published_days=()):
        self.frame = frame
        self.published = set(published_days)
        self.day_calls, self.live_calls = [], []

    def fetch_day(self, symbol, day):
        self.day_calls.append(day)
        if day not in self.published:
            return None
        f = self.frame
        return f[f["ts"].dt.date == day].reset_index(drop=True)

    def fetch_live(self, symbol, start, end, after_id=None):
        self.live_calls.append((start, end, after_id))
        f = self.frame
        f = f[(f["ts"] >= pd.Timestamp(start)) & (f["ts"] < pd.Timestamp(end))]
        if after_id is not None:
            f = f[f["trade_id"] > after_id]
        return f.reset_index(drop=True)


def minute_trades(start, minutes):
    rows = [(start + timedelta(minutes=m, seconds=s), 100.0 + m, 0.001, "buy" if s % 2 else "sell")
            for m in range(minutes) for s in (5, 35)]
    return trades(rows)


def test_past_day_comes_from_the_daily_file_then_the_cache(tmp_path):
    data = minute_trades(utc(2026, 11, 10), 24 * 60)
    fake = FakeTrades(data, published_days={date(2026, 11, 10)})
    service = TradeService({"binance": fake}, tmp_path, clock=FakeClock(utc(2026, 11, 12, 9)))
    first = service.get_trades(BTC, utc(2026, 11, 10, 13), utc(2026, 11, 10, 16))
    assert first.hours_from_daily_files == 3 and not fake.live_calls
    assert len(first.trades) == 3 * 60 * 2
    again = service.get_trades(BTC, utc(2026, 11, 10, 2), utc(2026, 11, 10, 4))
    assert again.hours_from_cache == 2 and fake.day_calls == [date(2026, 11, 10)]


def test_live_window_fetches_only_what_it_needs_then_tops_up(tmp_path):
    data = minute_trades(utc(2026, 11, 12, 8), 120)
    clock = FakeClock(utc(2026, 11, 12, 9, 50))
    fake = FakeTrades(data)
    service = TradeService({"binance": fake}, tmp_path, clock=clock)
    start = utc(2026, 11, 12, 9, 25)
    first = service.get_trades(BTC, start, clock.now)
    # Fetched from 09:25, not from the start of the hour.
    assert fake.live_calls == [(start, clock.now, None)]
    assert first.covered_until == clock.now and first.trades["ts"].min() >= pd.Timestamp(start)
    clock.advance(seconds=40)  # past the 30-second refresh interval
    service.get_trades(BTC, start + timedelta(seconds=40), clock.now)
    assert fake.live_calls[-1][2] is not None  # only trades newer than the last stored id
    assert len(fake.live_calls) == 2


def test_earlier_start_in_a_partly_cached_hour_refetches(tmp_path):
    data = minute_trades(utc(2026, 11, 12, 9), 50)
    clock = FakeClock(utc(2026, 11, 12, 9, 50))
    fake = FakeTrades(data)
    service = TradeService({"binance": fake}, tmp_path, clock=clock)
    service.get_trades(BTC, utc(2026, 11, 12, 9, 40), clock.now)
    result = service.get_trades(BTC, utc(2026, 11, 12, 9, 25), clock.now)
    assert fake.live_calls[-1][0] == utc(2026, 11, 12, 9, 25)
    assert result.trades["ts"].min() < pd.Timestamp(utc(2026, 11, 12, 9, 40))


def test_unpublished_day_falls_back_to_live_with_a_warning(tmp_path):
    data = minute_trades(utc(2026, 11, 11, 23, 30), 30)
    fake = FakeTrades(data)
    service = TradeService({"binance": fake}, tmp_path, clock=FakeClock(utc(2026, 11, 12, 1)))
    result = service.get_trades(BTC, utc(2026, 11, 11, 23, 40), utc(2026, 11, 12, 0))
    assert result.hours_from_live == 1 and "hasn't published" in result.warnings[0]


def test_daily_file_data_is_exact_and_live_data_is_flagged_approximate(tmp_path):
    day_data = minute_trades(utc(2026, 11, 11, 23), 60)
    live_data = minute_trades(utc(2026, 11, 12, 0), 20)
    fake = FakeTrades(pd.concat([day_data, live_data], ignore_index=True), published_days={date(2026, 11, 11)})
    clock = FakeClock(utc(2026, 11, 12, 0, 20))
    result = TradeService({"binance": fake}, tmp_path, clock=clock).get_trades(BTC, utc(2026, 11, 11, 23, 40), clock.now)
    assert result.approximate_from == utc(2026, 11, 12)
    bars = build_footprint(result.trades, BTC, "5m", 10.0, pd.Timestamp(result.covered_until),
                           pd.Timestamp(result.approximate_from))
    exact = {b.time: b.exact for b in bars}
    assert exact[pd.Timestamp(utc(2026, 11, 11, 23, 55))] is True
    assert exact[pd.Timestamp(utc(2026, 11, 12, 0, 5))] is False


def test_finished_live_hour_is_upgraded_to_the_exact_daily_file(tmp_path, monkeypatch):
    """A whole past hour fetched live is 'final' but approximate; once the exact
    file exists it must replace it, not be kept forever."""
    import tradinglab.orderflow.trades as trades_module

    monkeypatch.setattr(trades_module, "MAX_NEW_LIVE_MINUTES", 120)
    data = minute_trades(utc(2026, 11, 11, 23), 60)
    fake = FakeTrades(data)
    clock = FakeClock(utc(2026, 11, 12, 0, 5))
    service = TradeService({"binance": fake}, tmp_path, clock=clock)
    first = service.get_trades(BTC, utc(2026, 11, 11, 23), utc(2026, 11, 12))
    stored = service.store.read("binance", "BTCUSDT", utc(2026, 11, 11, 23))
    assert stored.final and not stored.exact and first.approximate_from is not None
    fake.published.add(date(2026, 11, 11))
    clock.advance(hours=9)
    second = service.get_trades(BTC, utc(2026, 11, 11, 23), utc(2026, 11, 12))
    assert second.approximate_from is None and second.hours_from_daily_files == 1


def test_too_many_new_live_minutes_is_refused_with_advice(tmp_path):
    service = TradeService({"binance": FakeTrades(empty_trades())}, tmp_path, clock=FakeClock(utc(2026, 11, 12, 20)))
    with pytest.raises(DataLimitExceeded, match="past day"):
        service.get_trades(BTC, utc(2026, 11, 12, 19), utc(2026, 11, 12, 20))


def test_cme_symbols_say_trade_data_not_configured(tmp_path):
    service = TradeService({"binance": FakeTrades(empty_trades())}, tmp_path)
    with pytest.raises(TradeDataNotConfigured, match="Trade data not configured for ES"):
        service.get_trades(ES, utc(2026, 11, 12, 10), utc(2026, 11, 12, 11))


# ---- Binance bars ------------------------------------------------------------------------
def kline(open_ms):
    return [open_ms, "100.0", "101.0", "99.0", "100.5", "1.234", open_ms + 59_999, "123.0", 10, "0.6", "60.0", "0"]


def test_binance_bars_paginate_and_keep_fractional_volume():
    start = utc(2026, 11, 12)
    s = int(start.timestamp() * 1000)
    pages = [[kline(s + i * 60_000) for i in range(1500)], [kline(s + i * 60_000) for i in range(1500, 1600)]]
    calls = []

    def getter(url, params):
        calls.append(params)
        return pages[len(calls) - 1], {}

    bars = BinanceBarAdapter(getter).fetch_bars("BTCUSDT", "1m", start, start + timedelta(minutes=1600))
    assert len(bars) == 1600 and calls[1]["startTime"] == s + 1499 * 60_000 + 1
    assert bars["volume"].iloc[0] == 1.234 and str(bars.index.tz) == "UTC"


# ---- crypto backtest costs ------------------------------------------------------------------
def test_percent_commission_by_hand():
    rows = [(50_000.0, 50_010.0, 49_990.0, 50_000.0), (50_000.0, 50_010.0, 49_990.0, 50_000.0),
            (51_000.0, 51_010.0, 50_990.0, 51_000.0), (51_000.0, 51_010.0, 50_990.0, 51_000.0)]
    bars = ohlc_bars(rows)
    result = run_backtest(bars, Scripted({0: [market(BUY, 1)], 1: [market(SELL, 1)]}), BTC, config(slippage_ticks=0))
    trade = result.trades[0]
    # 0.05% of $50,000 on entry plus 0.05% of $51,000 on exit = $25.00 + $25.50.
    assert trade.commission == pytest.approx(50.50)
    assert trade.gross_pnl == pytest.approx(1_000.0)
    assert trade.net_pnl == pytest.approx(949.50)


def test_commission_rate_override():
    rows = [(50_000.0, 50_010.0, 49_990.0, 50_000.0)] * 4
    result = run_backtest(ohlc_bars(rows), Scripted({0: [market(BUY, 2)], 1: [market(SELL, 2)]}), BTC,
                          config(slippage_ticks=0, commission_rate_per_side=0.0002))
    assert result.trades[0].commission == pytest.approx(2 * 2 * 50_000 * 0.0002)


# ---- API ---------------------------------------------------------------------------------------
def api_client(tmp_path, trade_frame, now):
    clock = FakeClock(now)
    bars_adapter = FakeAdapter({"BTCUSDT": make_bars(now - timedelta(days=1), 280)})
    bars_adapter.name = "binance"
    bars_adapter.symbol_attribute = "binance_symbol"
    yahoo = FakeAdapter({"ES=F": make_bars(now - timedelta(days=1), 280)})
    yahoo.name = "yfinance"
    svc = MarketDataService(CONTRACTS, {"binance": bars_adapter, "yfinance": yahoo},
                            BarCache(tmp_path / "bars", clock=clock), clock=clock)
    trade_service = TradeService({"binance": FakeTrades(trade_frame)}, tmp_path / "trades", clock=clock)
    return TestClient(create_app(svc, web_dir=tmp_path / "none", trade_service=trade_service))


def test_footprint_endpoint(tmp_path):
    now = utc(2026, 11, 12, 9, 30)
    client = api_client(tmp_path, minute_trades(utc(2026, 11, 12, 8), 90), now)
    body = client.get("/api/footprint", params={"symbol": "BTC", "interval": "5m", "minutes": 30}).json()
    assert body["bars"] and body["row_size"] == 10.0 and body["mode"] == "live"
    bar = body["bars"][0]
    assert {"levels", "delta", "cumulative_delta", "poc", "complete"} <= set(bar)
    assert body["freshness"]["status"] == "fresh"
    join = body["live_join"]  # where the browser's live trade stream takes over (D-109)
    assert join["covered_until_ms"] > 0 and join["covered_until_ms"] <= int(now.timestamp() * 1000)


def test_footprint_for_es_explains_trade_data_not_configured(tmp_path):
    client = api_client(tmp_path, empty_trades(), utc(2026, 11, 12, 9))
    response = client.get("/api/footprint", params={"symbol": "ES"})
    assert response.status_code == 503
    assert response.json()["error"] == "trade_data_not_configured"
    assert "Trade data not configured" in response.json()["message"]


def test_footprint_rejects_bad_row_size(tmp_path):
    client = api_client(tmp_path, minute_trades(utc(2026, 11, 12, 8), 60), utc(2026, 11, 12, 9, 30))
    response = client.get("/api/footprint", params={"symbol": "BTC", "row_size": 0.15, "minutes": 10})
    assert response.status_code == 400 and "multiple" in response.json()["message"]


def test_footprint_for_a_past_day(tmp_path):
    now = utc(2026, 11, 12, 9, 30)
    clock = FakeClock(now)
    data = minute_trades(utc(2026, 11, 10), 24 * 60)
    svc = MarketDataService(CONTRACTS, {}, BarCache(tmp_path / "bars", clock=clock), clock=clock)
    fake = FakeTrades(data, published_days={date(2026, 11, 10)})
    client = TestClient(create_app(svc, web_dir=tmp_path / "none",
                                   trade_service=TradeService({"binance": fake}, tmp_path / "t", clock=clock)))
    body = client.get("/api/footprint", params={"symbol": "BTC", "interval": "15m", "date": "2026-11-10",
                                                "start_hour": 13, "hours": 2}).json()
    assert body["mode"] == "past day" and len(body["bars"]) == 8
    assert all(b["complete"] for b in body["bars"]) and not fake.live_calls
    assert body["freshness"]["status"] == "stale"  # a past day is honestly old data
    assert body["live_join"] is None  # a past day never joins the live stream


def test_sources_are_checked_per_symbol(tmp_path):
    client = api_client(tmp_path, empty_trades(), utc(2026, 11, 12, 9))
    response = client.get("/api/bars", params={"symbol": "BTC", "source": "yfinance"})
    assert response.status_code == 400 and "binance" in response.json()["message"]
    meta = client.get("/api/meta").json()
    btc = next(s for s in meta["symbols"] if s["symbol"] == "BTC")
    assert btc["sources"] == ["binance"] and btc["has_trade_data"] and btc["always_open"]


def test_crypto_bars_through_the_api(tmp_path):
    client = api_client(tmp_path, empty_trades(), utc(2026, 11, 12, 9))
    body = client.get("/api/bars", params={"symbol": "BTC", "source": "binance", "days": 1}).json()
    assert {b["session"] for b in body["bars"]} == {"continuous"}
    assert body["quality"]["calendar_covers_range"] is True


def test_cumulative_delta_counts_from_where_the_trades_begin_and_again_after_a_hole():
    """OBRIUM item 3: a running total never reaches across trades that were not loaded, and says where it starts."""
    rows = [(utc(2026, 11, 15, 9, 2), 100.0, 1.0, "buy"), (utc(2026, 11, 15, 9, 7), 100.0, 0.5, "buy"),
            (utc(2026, 11, 15, 11, 1), 100.0, 0.4, "sell")]
    since, hole = pd.Timestamp(utc(2026, 11, 15, 9, 0)), (pd.Timestamp(utc(2026, 11, 15, 10, 0)), pd.Timestamp(utc(2026, 11, 15, 11, 0)))
    bars = build_footprint(trades(rows), BTC, "5m", 10.0, pd.Timestamp(utc(2026, 11, 15, 11, 5)), since=since, gaps=[hole])
    assert [b.cumulative_delta for b in bars] == [1.0, 1.5, -0.4]
    assert [b.to_dict()["cumulative_from"] for b in bars] == [int(since.timestamp()), int(since.timestamp()), int(hole[1].timestamp())]


def test_older_hours_can_be_stopped(monkeypatch):
    from tradinglab.orderflow import trades as module
    monkeypatch.setattr(module, "IN_BROWSER", True)
    loader = module.HistoryLoader(type("S", (), {"clock": staticmethod(lambda: utc(2026, 11, 15, 12, 0))})())
    loader.schedule(BTC, [utc(2026, 11, 15, 9, 0), utc(2026, 11, 15, 10, 0)])
    assert loader.pending("BTC") == 2
    loader.cancel("BTC")
    assert loader.pending("BTC") == 0 and not loader.has_pending()
