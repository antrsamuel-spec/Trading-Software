"""Stock splits: older prices converted, sizes too, and later splits recognised in the candles (D-146)."""
from __future__ import annotations

from datetime import timedelta, timezone

import numpy as np
import pandas as pd
import pytest

from tradinglab import splits as module
from tradinglab.contracts import load_contracts
from tradinglab.data.adapters.binance_adapter import BinanceBarAdapter
from tradinglab.data.cache import BarCache
from tradinglab.data.service import MarketDataService
from tradinglab.home_hours import home_markets
from tradinglab.splits import Split, SplitBook, adjust_bars, adjust_sizes, adjust_trades, factors, find_split, load_splits, nearest_ratio

AT = pd.Timestamp("2026-11-20 02:45", tz="UTC")
EIGHT = Split("SNDKUSDT", AT, 8, 1)


def candles(start: str, freq: str, closes, volumes=None) -> pd.DataFrame:
    index = pd.date_range(start, periods=len(closes), freq=freq, tz="UTC").as_unit("ns")
    index.name = "ts"
    c = np.asarray(closes, dtype="float64")
    o = np.concatenate([[c[0]], c[:-1]])
    return pd.DataFrame({"open": o, "high": np.maximum(o, c), "low": np.minimum(o, c), "close": c,
                         "volume": np.asarray(volumes if volumes is not None else np.full(len(c), 10.0), dtype="float64")}, index=index)


def sandisk(minutes: int = 5) -> pd.DataFrame:
    """What the exchange shows around the split: 01:00 last trade, a pause, 02:45 the new price."""
    f = candles("2026-11-20 00:00", f"{minutes}min", np.full(300 // minutes, 736.0))
    pause = (f.index >= AT - pd.Timedelta(minutes=100)) & (f.index < AT)
    f.loc[pause, "volume"] = 0.0
    after = f.index >= AT
    f.loc[after, ["open", "high", "low", "close"]] = [[91.0, 93.0, 90.0, 92.0]] * after.sum()
    return f


def test_table_is_readable_and_every_split_names_its_source():
    known, checked = load_splits()
    assert {s: [(x.new, x.old) for x in v] for s, v in known.items()} == {
        "CRWDUSDT": [(4, 1)], "KORUUSDT": [(20, 1)], "BITOUSDT": [(1, 2)], "SNDKUSDT": [(8, 1)], "SNXXUSDT": [(1, 8)], "CYPHUSDT": [(1, 10)]}
    assert all(x.source and x.at < checked for v in known.values() for x in v)
    assert known["SNDKUSDT"][0].factor == 1 / 8 and known["CYPHUSDT"][0].factor == 10


def test_candles_before_the_split_are_converted_and_money_stays_the_same():
    raw = sandisk()
    out = adjust_bars(raw, pd.Timedelta(minutes=5), (EIGHT,))
    before = raw.index + pd.Timedelta(minutes=5) <= AT
    assert np.allclose(out.loc[before, "close"], 92.0) and np.allclose(out.loc[~before, "close"], raw.loc[~before, "close"])
    assert np.allclose(out["close"] * out["volume"], raw["close"] * raw["volume"])
    assert out["close"].pct_change().abs().max() < 0.03          # no crash any more
    assert raw["close"].iloc[0] == 736.0                         # the stored candles are not touched


def test_nothing_is_copied_when_nothing_has_to_change():
    later = candles("2026-11-21", "5min", [90, 91, 92])
    assert adjust_bars(later, pd.Timedelta(minutes=5), (EIGHT,)) is later
    assert adjust_bars(later, pd.Timedelta(minutes=5), ()) is later


def test_the_candle_that_holds_the_first_new_price_is_new():
    hours = candles("2026-11-20 00:00", "1h", [736, 736, 92, 92], [5, 5, 5, 5])
    assert factors(hours.index + pd.Timedelta(hours=1), (EIGHT,)).tolist() == [1 / 8, 1 / 8, 1.0, 1.0]
    funds = Split("BITOUSDT", pd.Timestamp("2026-11-19 02:18", tz="UTC"), 1, 2)        # not on a five-minute mark
    five = pd.date_range("2026-11-19 02:05", periods=4, freq="5min", tz="UTC")
    assert factors(five + pd.Timedelta(minutes=5), (funds,)).tolist() == [2.0, 2.0, 1.0, 1.0]


def test_two_splits_multiply():
    other = Split("SNDKUSDT", AT + pd.Timedelta(days=30), 1, 2)
    at = pd.DatetimeIndex([AT - pd.Timedelta(days=1), AT + pd.Timedelta(days=1), AT + pd.Timedelta(days=40)])
    assert factors(at, (EIGHT, other)).tolist() == [2 / 8, 2.0, 1.0]


def test_single_trades_and_open_interest():
    trades = pd.DataFrame({"ts": pd.DatetimeIndex([AT - pd.Timedelta(minutes=105), AT, AT + pd.Timedelta(seconds=1)]).as_unit("ns"),
                           "price": [736.0, 92.0, 93.0], "size": [1.0, 8.0, 2.0]})
    out = adjust_trades(trades, (EIGHT,))
    assert out["price"].tolist() == [92.0, 92.0, 93.0] and out["size"].tolist() == [8.0, 8.0, 2.0]
    assert adjust_trades(trades.iloc[1:], (EIGHT,)) is not None and trades["price"].iloc[0] == 736.0
    oi = pd.DataFrame({"alt_oi": [100.0, 800.0]}, index=pd.DatetimeIndex([AT - pd.Timedelta(hours=2), AT + pd.Timedelta(hours=1)]))
    assert adjust_sizes(oi, "alt_oi", (EIGHT,))["alt_oi"].tolist() == [800.0, 800.0]


@pytest.mark.parametrize("jump,expected", [(91.74 / 736.99, (8, 1)), (192.95 / 773.1, (4, 1)), (22.68 / 481.11, (20, 1)), (17.17 / 2.063, (1, 8)),
                                           (16.65 / 8.43, (1, 2)), (11.732 / 1.173, (1, 10)), (1.0, None), (0.8, None), (1.3, None), (0.0, None)])
def test_ratios_of_the_real_splits_are_recognised(jump, expected):
    assert nearest_ratio(jump) == expected


def test_a_split_is_recognised_only_after_a_pause():
    raw = sandisk()
    found = find_split("SNDKUSDT", raw)
    assert found and (found.new, found.old, found.at, found.found) == (8, 1, AT, True)
    busy = raw.assign(volume=10.0)
    assert find_split("SNDKUSDT", busy) is None           # a crash with trades is a crash
    assert find_split("X", candles("2026-11-20", "5min", [100, 99, 60, 58])) is None


def test_the_book_remembers_new_splits_and_leaves_old_dates_alone():
    book = SplitBook({}, AT - pd.Timedelta(days=1))
    assert book.look("SNDKUSDT", sandisk()).factor == 1 / 8 and book.look("SNDKUSDT", sandisk()) is None
    assert [s.found for s in book.of("SNDKUSDT")] == [True] and len(book.all()) == 1
    checked = SplitBook({}, AT + pd.Timedelta(days=1))
    assert checked.look("SNDKUSDT", sandisk()) is None    # those days were looked at by hand


def test_an_hour_without_a_quiet_candle_asks_for_finer_ones():
    hours = candles("2026-11-20 00:00", "1h", [736, 736, 92, 92], [5, 5, 5, 5])
    hours["open"] = [736.0, 736.0, 91.0, 92.0]
    asked = []
    book = SplitBook({}, AT - pd.Timedelta(days=1))
    assert book.look("SNDKUSDT", hours) is None
    found = book.look("SNDKUSDT", hours, lambda a, b: asked.append((a, b)) or sandisk())
    assert found and found.at == AT and len(asked) == 1 and asked[0][0] <= AT <= asked[0][1]


class Exchange:
    """Answers with the raw candles of Sandisk."""

    def __init__(self):
        self.calls = []

    def __call__(self, url, params):
        self.calls.append(params)
        f = sandisk({"5m": 5, "15m": 15, "1h": 60}[params["interval"]]) if params["interval"] != "1h" else None
        if f is None:
            f = candles("2026-11-20 00:00", "1h", [736, 736, 92, 92, 92], [5, 5, 5, 5, 5])
            f.iloc[2, 0] = 91.0
        rows = [[int(t.timestamp() * 1000), str(r.open), str(r.high), str(r.low), str(r.close), str(r.volume), 0, "0", 1, "0", "0", "0"] for t, r in f.iterrows()]
        return [r for r in rows if params["startTime"] <= r[0] <= params["endTime"]], {}


@pytest.fixture
def service(tmp_path, monkeypatch):
    from dataclasses import replace
    spec = load_contracts()["BTC"]
    stock = replace(spec, symbol="SNDK", binance_symbol="SNDKUSDT", session=replace(spec.session, home=home_markets()["us_stocks"]))
    clock = lambda: pd.Timestamp("2026-11-20 05:00", tz="UTC").to_pydatetime().astimezone(timezone.utc)  # noqa: E731
    exchange = Exchange()
    made = MarketDataService({"SNDK": stock, "BTC": replace(spec, binance_symbol="SNDKUSDT")}, {"binance": BinanceBarAdapter(exchange)}, BarCache(tmp_path, clock=clock), clock=clock)
    monkeypatch.setattr(module, "_shared", None)
    return made, clock()


@pytest.mark.parametrize("interval", ["5m", "15m", "1h"])
def test_every_request_for_candles_is_converted(service, interval):
    svc, now = service
    got = svc.get_bars("SNDK", interval, "binance", now - timedelta(hours=5), now)
    assert got.bars["close"].max() < 100 and got.bars["close"].pct_change().abs().max() < 0.05
    assert any("8 new for 1 old" in w for w in got.warnings)
    coin = svc.get_bars("BTC", interval, "binance", now - timedelta(hours=5), now)
    assert coin.bars["close"].max() == 736.0            # coins have no shares


def test_a_split_nobody_entered_is_found_while_loading(service, monkeypatch):
    svc, now = service
    monkeypatch.setattr(module, "_shared", SplitBook({}, AT - pd.Timedelta(days=2)))
    got = svc.get_bars("SNDK", "1h", "binance", now - timedelta(hours=5), now)
    assert got.bars["close"].max() < 100 and any("recognised in the candles" in w for w in got.warnings)
