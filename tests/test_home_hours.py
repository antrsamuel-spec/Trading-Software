"""Phase 59 (D-145): when the exchange behind a contract is open, the new markets, and the Builder's measures about them."""
import json
from datetime import date
from pathlib import Path

import numpy as np
import pandas as pd
import pytest

from conftest import utc
from tradinglab.browser import MARKETS_VERSION, exchange_contracts, load_markets
from tradinglab.builder import indicators as I
from tradinglab.builder.strategy import build_data
from tradinglab.contracts import load_contracts
from tradinglab.home_hours import BREAK, CLOSED, OPEN, STATES, home_markets, home_times
from tradinglab.quality import gap_report
from tradinglab.sessions import classify_bars

CURATED = {k: v for k, v in load_contracts().items() if "binance" in v.sources}
M = home_markets()


def state(market: str, *when) -> str:
    return STATES[home_times(pd.DatetimeIndex([utc(*when)]), M[market]).state[0]]


@pytest.mark.parametrize("when, expected", [
    ((2026, 12, 21, 14, 29), "pre"), ((2026, 12, 21, 14, 30), "open"), ((2026, 12, 21, 20, 59), "open"), ((2026, 12, 21, 21, 0), "after"),
    ((2026, 12, 22, 0, 59), "after"), ((2026, 12, 22, 1, 0), "night"), ((2026, 12, 22, 9, 0), "pre"),
    ((2026, 7, 14, 13, 30), "open"), ((2026, 7, 14, 13, 29), "pre"),                                      # summer time: an hour earlier in UTC
    ((2026, 12, 24, 17, 59), "open"), ((2026, 12, 24, 18, 0), "after"), ((2026, 12, 24, 22, 0), "closed"),  # early close, then after-hours for 4 hours
    ((2026, 12, 25, 15, 0), "closed"), ((2026, 12, 26, 15, 0), "closed"), ((2026, 12, 28, 0, 59), "closed"), ((2026, 12, 28, 1, 0), "night"),
    ((2026, 9, 7, 15, 0), "closed"), ((2026, 9, 8, 0, 0), "night"),                                        # Labor Day; the night of Tuesday begins on Monday evening
])
def test_us_stock_hours(when, expected):
    assert state("us_stocks", *when) == expected


@pytest.mark.parametrize("market, when, expected", [
    ("hk_stocks", (2026, 12, 21, 1, 30), "open"), ("hk_stocks", (2026, 12, 21, 4, 0), "break"), ("hk_stocks", (2026, 12, 21, 5, 0), "open"),
    ("hk_stocks", (2026, 12, 21, 8, 0), "closed"), ("hk_stocks", (2026, 12, 24, 4, 0), "closed"), ("hk_stocks", (2026, 12, 24, 5, 0), "closed"),
    ("kr_stocks", (2026, 12, 21, 6, 19), "open"), ("kr_stocks", (2026, 12, 21, 6, 20), "closed"), ("tw_stocks", (2026, 12, 21, 5, 25), "closed"),
    ("cn_stocks", (2026, 12, 21, 3, 30), "break"), ("cn_stocks", (2026, 12, 25, 2, 0), "open"),            # Christmas is a working day in Shanghai
    ("metals_energy", (2026, 12, 20, 22, 59), "closed"), ("metals_energy", (2026, 12, 20, 23, 0), "open"), ("metals_energy", (2026, 12, 21, 22, 30), "break"),
    ("metals_energy", (2026, 12, 18, 22, 0), "closed"), ("metals_energy", (2026, 12, 24, 18, 45), "closed"),
    ("currencies", (2026, 12, 20, 22, 0), "open"), ("currencies", (2026, 12, 21, 22, 0), "open"), ("currencies", (2026, 12, 18, 22, 0), "closed"),
    ("currencies", (2026, 12, 25, 12, 0), "closed"),
])
def test_other_markets(market, when, expected):
    assert state(market, *when) == expected


def test_minutes_since_and_until():
    t = home_times(pd.DatetimeIndex([utc(2026, 12, 21, 14, 30), utc(2026, 12, 21, 20, 55), utc(2026, 12, 21, 21, 0), utc(2026, 12, 24, 17, 0)]), M["us_stocks"])
    assert t.since_open[:2].tolist() == [0, 385] and t.until_close[:2].tolist() == [390, 5]
    assert np.isnan(t.since_open[2]) and np.isnan(t.until_close[2]) and t.until_close[3] == 60
    # Hong Kong's midday break belongs to the trading day.
    t = home_times(pd.DatetimeIndex([utc(2026, 12, 21, 4, 30)]), M["hk_stocks"])
    assert t.state[0] == BREAK and t.since_open[0] == 180 and t.until_close[0] == 210


def test_every_session_has_its_length():
    """A whole year, minute by minute would be slow: every half hour. 251 US sessions in 2026, two of them short."""
    index = pd.date_range("2026-01-01", "2026-12-31 23:30", freq="30min", tz="UTC")
    t = home_times(index, M["us_stocks"])
    per_day = pd.Series(t.state == OPEN).groupby(t.session).sum()
    assert (per_day > 0).sum() == 251 and sorted(per_day[per_day > 0].unique()) == [7, 13]
    assert t.covered.all() and not home_times(pd.DatetimeIndex([utc(2028, 1, 3, 15)]), M["us_stocks"]).covered[0]


def test_agrees_with_binances_own_schedule():
    """Binance's trading schedule, saved on 25 December 2026. Its days begin at midnight New York time, so the first entry is cut off."""
    saved = json.loads((Path(__file__).parent / "data" / "binance_schedule.json").read_text(encoding="utf-8"))
    names = {"REGULAR": "open", "PRE_MARKET": "pre", "AFTER_MARKET": "after", "OVERNIGHT": "night", "NO_TRADING": "closed"}
    for market, sessions in saved["markets"].items():
        for start, end, kind in sessions[1:]:
            index = pd.date_range(pd.Timestamp(start, unit="s", tz="UTC"), pd.Timestamp(end, unit="s", tz="UTC"), freq="15min", inclusive="left")
            mine = np.array(STATES)[home_times(index, M[market]).state]
            mine[mine == "break"] = "open" if market == "metals_energy" else "closed"      # Binance ignores the futures' daily pause
            if market == "metals_energy":
                mine[index >= pd.Timestamp("2026-12-31 22:00", tz="UTC")] = names[kind]     # and still listed New Year's Day as open
            assert set(mine) == {names[kind]}, (market, index[0], kind, set(mine))


def test_the_interface_is_tested_with_the_same_hours():
    """frontend/src/everyMarket.data.json is written by scripts/home_hours.py --test-data; it must not fall behind."""
    root = Path(__file__).resolve().parents[1]
    copy = root / "frontend" / "src" / "everyMarket.data.json"
    if not copy.exists():
        pytest.skip("only the engine is here")
    saved = json.loads(copy.read_text(encoding="utf-8"))
    assert saved["homes"] == {name: m.to_dict() for name, m in M.items()}, "run scripts/home_hours.py --test-data"
    assert saved["schedule"] == json.loads((root / "tests" / "data" / "binance_schedule.json").read_text(encoding="utf-8"))["markets"]


# ---- the market list ---------------------------------------------------------------------------
def listing(symbol, base, quote="USDT", kind="TRADIFI_PERPETUAL", underlying="EQUITY", status="TRADING", sub=("TradFi",)):
    return {"symbol": symbol, "baseAsset": base, "quoteAsset": quote, "contractType": kind, "status": status, "underlyingType": underlying,
            "underlyingSubType": list(sub), "onboardDate": 1_769_558_400_000,
            "filters": [{"filterType": "PRICE_FILTER", "tickSize": "0.01"}, {"filterType": "LOT_SIZE", "stepSize": "0.01"}]}


def test_the_new_contracts_join_the_coins():
    info = {"symbols": [
        listing("TSLAUSDT", "TSLA"), listing("XAUUSDT", "XAU", underlying="COMMODITY"), listing("XAUUSDC", "XAU", "USDC", underlying="COMMODITY"),
        listing("EURUSDUSDC", "EURUSD", "USDC", underlying="FX"), listing("HK0700USDT", "HK0700", underlying="HK_EQUITY"),
        listing("OPENAIUSDT", "OPENAI", underlying="PREMARKET", sub=("Pre-IPO", "TradFi")), listing("OLDUSDT", "OLD", status="SETTLING"),
        listing("BTCUSDT", "BTC", kind="PERPETUAL", underlying="COIN", sub=("PoW",)), listing("BTCUSDC", "BTC", "USDC", kind="PERPETUAL", underlying="COIN"),
        listing("SOLUSDT", "SOL", kind="PERPETUAL", underlying="COIN", sub=("Layer-1", "Crypto")), listing("SOLSTOCKUSDT", "SOLSTOCK"),
    ]}
    out = exchange_contracts(info, {"TSLAUSDT": 392.9}, CURATED)
    assert set(out) == {"BTC", "ETH", "SOL", "TSLA", "XAU", "EURUSD", "HK0700", "OPENAI", "SOLSTOCK"}
    tsla = out["TSLA"]
    assert (tsla.underlying, tsla.session.home.id, tsla.tags, tsla.listed) == ("EQUITY", "us_stocks", (), date(2026, 1, 28))
    assert tsla.session.always_open and tsla.footprint_row_size > 0
    assert out["XAU"].binance_symbol == "XAUUSDT" and out["XAU"].session.home.id == "metals_energy"
    assert out["EURUSD"].binance_symbol == "EURUSDUSDC" and out["EURUSD"].session.home.id == "currencies"
    assert out["HK0700"].session.home.id == "hk_stocks"
    assert out["OPENAI"].session.home is None and out["OPENAI"].tags == ("Pre-IPO",)     # not listed anywhere: no home exchange
    assert out["SOL"].session.home is None and out["SOL"].underlying == "COIN"
    assert out["BTC"].footprint_row_size == CURATED["BTC"].footprint_row_size and out["BTC"].underlying == "COIN"


def test_a_stock_never_replaces_a_coin_with_the_same_ticker():
    info = {"symbols": [listing("META" + "USDT", "META"), {**listing("METAUSDT", "META", kind="PERPETUAL", underlying="COIN", sub=("AI",))}]}
    out = exchange_contracts(info, {}, CURATED)
    assert out["META"].underlying == "COIN" and out["META_STOCK"].underlying == "EQUITY"


def test_an_old_market_list_is_loaded_again(tmp_path, monkeypatch):
    file = tmp_path / "markets.json"
    file.write_text(json.dumps({"fetched": 1000.0, "info": {"symbols": []}, "prices": {}}), encoding="utf-8")
    asked = []

    def fetch(url):
        asked.append(url)
        return {"symbols": [listing("TSLAUSDT", "TSLA")]} if "exchangeInfo" in url else [{"symbol": "TSLAUSDT", "price": "392.9"}]

    monkeypatch.setattr("tradinglab.browser._fetch_json", fetch)
    info, prices = load_markets(file, now=1001.0)
    assert len(asked) == 2 and info["symbols"][0]["underlyingType"] == "EQUITY" and prices == {"TSLAUSDT": 392.9}
    assert json.loads(file.read_text(encoding="utf-8"))["version"] == MARKETS_VERSION
    load_markets(file, now=1002.0)
    assert len(asked) == 2


def tesla():
    return exchange_contracts({"symbols": [listing("TSLAUSDT", "TSLA")]}, {}, CURATED)["TSLA"]


def test_bars_are_labelled_by_the_home_exchange():
    index = pd.date_range(utc(2026, 12, 21, 13, 0), utc(2026, 12, 21, 22, 0), freq="30min", tz="UTC").as_unit("ns")
    out = classify_bars(index, tesla().session)
    assert out["session"].tolist() == ["eth"] * 3 + ["rth"] * 13 + ["eth"] * 3
    assert set(out["trading_day"].dt.date) == {date(2026, 12, 21)}
    # It can be traded at any time: a bar at night is neither missing nor unexpected.
    bars = pd.DataFrame({c: 1.0 for c in ("open", "high", "low", "close", "volume")}, index=index)
    report = gap_report(bars, "30m", tesla().session)
    assert report.missing == 0 and report.unexpected == 0


# ---- the Builder's measures --------------------------------------------------------------------
def days(step="30min"):
    """Two US sessions with a night between them. Prices: 100 at the first opening, 110 at its close, 121 at the next opening."""
    index = pd.date_range(utc(2026, 12, 21, 14, 0), utc(2026, 12, 22, 21, 30), freq=step, tz="UTC").as_unit("ns")
    moments = index.asi8 / 60e9 - pd.Timestamp("2026-12-21 14:30", tz="UTC").value / 60e9
    price = np.where(moments < 0, 95.0, np.where(moments < 390, 100 + 10 * np.clip(moments, 0, 360) / 360, np.where(moments < 1440, 115.0, 121.0)))
    return pd.DataFrame({"open": price, "high": price + 1, "low": price - 1, "close": price, "volume": 1.0}, index=index)


def test_home_measures_by_hand():
    bars = days()
    d = build_data(bars, tesla())
    at = lambda *when: bars.index.get_loc(pd.Timestamp(utc(2026, 12, *when)))  # noqa: E731
    flags, clock = I.compute("home_state", d, {}), I.compute("home_clock", d, {})
    assert [flags[k][at(21, 14)] for k in flags] == [0, 1, 0, 0, 0] and [flags[k][at(22, 3)] for k in flags] == [0, 0, 0, 1, 0]
    assert flags["open"].sum() == 26 and sum(flags[k] for k in flags).tolist() == [1] * len(bars)
    assert clock["since_open"][at(21, 14, 30)] == 0 and np.isnan(clock["since_open"][at(21, 14)])
    levels, move = I.compute("home_levels", d, {}), I.compute("home_move", d, {})
    assert np.isnan(levels["last_close"][at(21, 20)])                                        # no finished session yet
    assert levels["last_close"][at(21, 21)] == pytest.approx(110) and move["since_close"][at(21, 21)] == pytest.approx((115 / 110 - 1) * 100)
    assert levels["open"][at(22, 3)] == 100 and move["last_session"][at(22, 3)] == pytest.approx(10) and np.isnan(move["gap"][at(22, 3)])
    assert move["gap"][at(22, 14, 30)] == pytest.approx(10) and levels["open"][at(22, 14, 30)] == 121
    assert levels["last_close"][at(22, 20)] == pytest.approx(110) and levels["last_close"][at(22, 21)] == 121


def test_a_session_that_begins_before_the_data_has_no_opening():
    bars = days().iloc[5:]
    levels = I.compute("home_levels", build_data(bars, tesla()), {})
    assert np.isnan(levels["open"][:30]).all() and levels["open"][-1] == 121 and levels["high"][0] > 100


def test_long_candles_are_refused_and_coins_use_new_york():
    index = pd.date_range(utc(2026, 12, 1), periods=30, freq="4h", tz="UTC").as_unit("ns")
    bars = pd.DataFrame({c: 1.0 for c in ("open", "high", "low", "close", "volume")}, index=index)
    with pytest.raises(ValueError, match="1 hour or less"):
        I.compute("home_state", build_data(bars, tesla()), {})
    coin = I.compute("home_state", build_data(days(), CURATED["BTC"]), {})
    assert coin["open"].sum() == 26
    assert CLOSED == 0
