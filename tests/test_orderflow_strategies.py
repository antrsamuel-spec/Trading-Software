"""Phase 5: order-flow features and strategies. Hand-checked; no network."""
from datetime import date, timedelta

import numpy as np
import pandas as pd
import pytest
from fastapi.testclient import TestClient

from backtest_helpers import config
from conftest import FakeClock, utc
from test_orderflow import FakeTrades, trades
from tradinglab.api.app import create_app
from tradinglab.backtest.context import ORDERFLOW_COLUMNS
from tradinglab.backtest.engine import run_backtest
from tradinglab.backtest.lookahead import lookahead_violations, mirror_after
from tradinglab.backtest.orderflow_strategies import DeltaDivergence, DeltaMomentum, StackedImbalance
from tradinglab.backtest.strategy import Strategy
from tradinglab.backtest.strategies import STRATEGIES
from tradinglab.contracts import load_contracts
from tradinglab.data.cache import BarCache
from tradinglab.data.errors import InvalidRequest
from tradinglab.data.service import MarketDataService
from tradinglab.orderflow.features import features_frame, load_orderflow_bars, orderflow_days, stacked_imbalances
from tradinglab.orderflow.footprint import build_footprint
from tradinglab.orderflow.trades import TradeService

CONTRACTS = load_contracts()
BTC = CONTRACTS["BTC"]
T0 = utc(2026, 11, 14, 12)


def one_bar(rows):
    """rows: (price, size, side) all inside one 5-minute bar; footprint rows of 10."""
    data = trades([(T0 + timedelta(seconds=k), p, s, side) for k, (p, s, side) in enumerate(rows)])
    return build_footprint(data, BTC, "5m", 10.0, pd.Timestamp(T0 + timedelta(minutes=5)))[0]


# ---- stacked imbalances, by hand ---------------------------------------------------------
def test_three_stacked_buy_imbalances():
    # Rows 100, 110, 120, 130. Ask in 110/120/130 is >= 3x the bid one row lower.
    bar = one_bar([(100, 1.0, "sell"), (100, 1.0, "buy"),
                   (110, 3.0, "buy"), (110, 1.0, "sell"),
                   (120, 3.0, "buy"), (120, 0.5, "sell"),
                   (130, 1.5, "buy")])
    # 110: ask 3 >= 3 x bid(100)=1 yes; 120: 3 >= 3 x 1 yes; 130: 1.5 >= 3 x 0.5 yes. 100 is the bottom row.
    assert stacked_imbalances(bar, 10.0) == (3, 0)


def test_sell_imbalance_and_a_gap_breaks_the_run():
    # Rows 100, 110 traded, 120 empty, 130 traded.
    bar = one_bar([(100, 3.0, "sell"), (110, 1.0, "buy"), (110, 3.0, "sell"), (130, 0.1, "buy"), (130, 1.0, "sell")])
    # Sell imbalance: bid(r) >= 3 x ask(r+1). 100: 3 >= 3 x 1 yes. 110: 3 >= 3 x 0 (120 empty) yes.
    # 130 is the top row (never a sell imbalance); 120 is empty and breaks any run.
    assert stacked_imbalances(bar, 10.0) == (1, 2)


def test_features_frame_columns_and_only_exact_complete_bars():
    data = trades([(T0, 100, 1.0, "buy"), (T0 + timedelta(minutes=5), 101, 2.0, "sell")])
    bars = build_footprint(data, BTC, "5m", 10.0, pd.Timestamp(T0 + timedelta(minutes=7)))  # 2nd bar incomplete
    frame = features_frame(bars, 10.0)
    assert len(frame) == 1 and set(ORDERFLOW_COLUMNS) <= set(frame.columns)
    row = frame.iloc[0]
    assert (row.buy_volume, row.sell_volume, row.delta, row.cum_delta) == (1.0, 0.0, 1.0, 1.0)


def test_orderflow_days_are_whole_past_days():
    assert orderflow_days(date(2026, 11, 10), 2) == [date(2026, 11, 8), date(2026, 11, 9)]
    with pytest.raises(InvalidRequest):
        orderflow_days(date(2026, 11, 10), 15)


# ---- synthetic order-flow bars --------------------------------------------------------
def flow_bars(rows):
    """rows: (open, high, low, close, volume, delta, buy_stack, sell_stack)."""
    index = pd.date_range(T0, periods=len(rows), freq="5min", tz="UTC", name="time").as_unit("ns")
    f = pd.DataFrame(rows, columns=["open", "high", "low", "close", "volume", "delta", "buy_stack", "sell_stack"],
                     index=index, dtype="float64")
    f["buy_volume"] = (f["volume"] + f["delta"]) / 2
    f["sell_volume"] = (f["volume"] - f["delta"]) / 2
    f["cum_delta"] = f["delta"].cumsum()
    f["poc"] = f["close"]
    f["edge_sell"], f["edge_buy"], f["held_sell"], f["held_buy"] = 1.0, 2.0, 0.0, 1.0
    return f


FLAT = (100.0, 101.0, 99.0, 100.0, 10.0, 0.0, 0.0, 0.0)


def fills(result):
    return [(f.bar_index, f.side, f.quantity, f.tag) for f in result.fills]


def test_stacked_imbalance_enters_next_bar_and_exits_after_hold():
    rows = [FLAT] * 3 + [(100.0, 101.0, 99.0, 100.0, 10.0, 4.0, 3.0, 0.0)] + [FLAT] * 5
    result = run_backtest(flow_bars(rows), StackedImbalance(stack=3, hold_bars=2), BTC, config())
    # Signal on bar 3 -> buy at bar 4's open; held 2 bars -> exit decided at bar 5? No: entered_at = 3
    # (decision bar), exit decided when index - 3 >= 2, i.e. bar 5, filled at bar 6.
    assert fills(result) == [(4, "buy", 1, "3 stacked buy imbalances"), (6, "sell", 1, "held 2 bars")]


def test_stacked_imbalance_needs_matching_delta():
    rows = [FLAT] * 3 + [(100.0, 101.0, 99.0, 100.0, 10.0, -1.0, 3.0, 0.0)] + [FLAT] * 3
    assert run_backtest(flow_bars(rows), StackedImbalance(stack=3), BTC, config()).fills == []


def test_delta_divergence_fades_a_new_high_on_selling():
    rows = [FLAT] * 5 + [(100.0, 105.0, 99.0, 104.0, 10.0, -3.0, 0.0, 0.0)] + [FLAT] * 3
    result = run_backtest(flow_bars(rows), DeltaDivergence(lookback=5, hold_bars=10), BTC, config())
    assert fills(result)[0] == (6, "sell", 1, "new high, sellers aggressive")


def test_delta_momentum_share_of_volume():
    # Last 2 bars: delta 3 + 2 = 5 over volume 20 = 25% > 20% threshold.
    rows = [FLAT] * 2 + [(100.0, 101.0, 99.0, 100.0, 10.0, 3.0, 0, 0), (100.0, 101.0, 99.0, 100.0, 10.0, 2.0, 0, 0), FLAT]
    result = run_backtest(flow_bars(rows), DeltaMomentum(lookback=2, threshold=0.2, hold_bars=50), BTC, config())
    assert fills(result)[0] == (4, "buy", 1, "net buying 25% of volume")


def test_order_flow_strategy_on_plain_bars_explains_itself():
    plain = flow_bars([FLAT] * 5)[["open", "high", "low", "close", "volume"]]
    with pytest.raises(AttributeError, match="order-flow data"):
        run_backtest(plain, StackedImbalance(), BTC, config())


# ---- look-ahead guard covers order-flow columns -----------------------------------------
def wavy_flow(n=120, seed=3):
    rng = np.random.default_rng(seed)
    close = 100 + np.cumsum(rng.integers(-3, 4, n)) * 0.5
    rows = [(c, c + 1, c - 1, c, 10.0, float(rng.integers(-5, 6)), float(rng.integers(0, 5)), float(rng.integers(0, 5)))
            for c in close]
    return flow_bars(rows)


def test_mirroring_flips_order_flow_after_the_cut():
    bars = wavy_flow(10)
    out = mirror_after(bars, 5)
    assert (out["delta"].iloc[5:] == -bars["delta"].iloc[5:]).all()
    assert (out["buy_stack"].iloc[5:].to_numpy() == bars["sell_stack"].iloc[5:].to_numpy()).all()
    assert (out["edge_buy"].iloc[5:] == 1.0).all() and (out["held_sell"].iloc[5:] == 1.0).all()
    assert (out["delta"].iloc[:5] == bars["delta"].iloc[:5]).all()


@pytest.mark.parametrize("cls", [StackedImbalance, DeltaDivergence, DeltaMomentum])
def test_example_order_flow_strategies_pass_the_lookahead_check(cls):
    assert lookahead_violations(lambda: cls(), wavy_flow(), BTC, config(), [30, 60, 90]) == []


class FutureDeltaReader(Strategy):
    """Trades on the NEXT bar's delta whenever the engine lets it see one (deliberately broken)."""

    name, label, needs_orderflow = "future_delta", "Future delta reader", True

    def __init__(self):
        self.params = {}

    def on_bar(self, ctx):
        from tradinglab.backtest.orders import BUY, SELL, market
        delta = ctx.bars.delta
        if len(delta) <= ctx.index + 1:
            return []
        nxt = delta[ctx.index + 1]
        if nxt > 0 and ctx.position <= 0:
            return [market(BUY, 1 - ctx.position)]
        if nxt < 0 and ctx.position >= 0:
            return [market(SELL, 1 + ctx.position)]
        return []


def test_lookahead_check_catches_leaked_future_order_flow(monkeypatch):
    """Negative control: an engine that leaked future delta must be caught (same leak as test_lookahead)."""
    import tradinglab.backtest.engine as engine
    import tradinglab.backtest.lookahead as lookahead
    from tradinglab.backtest.context import BarView

    class LeakyBarView(BarView):
        def __init__(self, arrays, length):
            super().__init__(arrays, len(arrays["close"]))

    class LeakyContext(engine.Context):
        @property
        def index(self):
            return self._true_index

    def leaky_context(bars, position, average, stop_level, equity, params):
        ctx = LeakyContext(bars, position, average, stop_level, equity, params)
        object.__setattr__(ctx, "_true_index", leaky_context.counter)
        leaky_context.counter += 1
        return ctx

    original_run = engine.run_backtest

    def run_with_leak(*args, **kwargs):
        leaky_context.counter = 0
        return original_run(*args, **kwargs)

    monkeypatch.setattr(engine, "BarView", LeakyBarView)
    monkeypatch.setattr(engine, "Context", leaky_context)
    monkeypatch.setattr(lookahead, "run_backtest", run_with_leak)
    bars = wavy_flow()
    assert run_with_leak(bars, FutureDeltaReader(), BTC, config()).trades, "the leak must actually be used"
    assert lookahead_violations(lambda: FutureDeltaReader(), bars, BTC, config(), [30, 60, 90])


def test_engine_hides_future_order_flow():
    seen = []

    class Probe(Strategy):
        name, label = "probe", "probe"

        def __init__(self):
            self.params = {}

        def on_bar(self, ctx):
            seen.append(len(ctx.bars.delta))
            with pytest.raises(IndexError):
                ctx.bars.delta[len(ctx.bars)]
            return []

    run_backtest(wavy_flow(5), Probe(), BTC, config())
    assert seen == [1, 2, 3, 4, 5]


def test_registry_marks_order_flow_strategies():
    assert {n for n, c in STRATEGIES.items() if c.needs_orderflow} == {"stacked_imbalance", "delta_divergence", "delta_momentum"}
    assert STRATEGIES["stacked_imbalance"].describe()["needs_orderflow"] is True


# ---- loading and the API ----------------------------------------------------------------
def day_of_trades(day):
    start = utc(day.year, day.month, day.day)
    rows = []
    for m in range(0, 24 * 60, 5):
        t = start + timedelta(minutes=m)
        price = 100.0 + (m // 5) % 7 * 10
        rows += [(t + timedelta(seconds=10), price, 0.3, "buy"), (t + timedelta(seconds=20), price + 10, 0.1, "sell")]
    return trades(rows)


def fake_service(tmp_path, days):
    data = pd.concat([day_of_trades(d) for d in days], ignore_index=True)
    data["trade_id"] = np.arange(1, len(data) + 1)
    return TradeService({"binance": FakeTrades(data, published_days=set(days))}, tmp_path / "trades",
                        clock=FakeClock(utc(2026, 11, 12, 9)))


def test_load_orderflow_bars_whole_days(tmp_path):
    days = [date(2026, 11, 10), date(2026, 11, 11)]
    bars, warnings = load_orderflow_bars(fake_service(tmp_path, days), BTC, "15m", days)
    assert len(bars) == 2 * 96 and warnings == []
    # A 15m bar holds three 5-minute blocks, each 0.3 bought and 0.1 sold: delta 3 x 0.2.
    assert bars["delta"].iloc[0] == pytest.approx(0.6)
    # cumulative delta restarts at UTC midnight
    assert bars["cum_delta"].loc[pd.Timestamp("2026-11-11T00:00Z")] == bars["delta"].loc[pd.Timestamp("2026-11-11T00:00Z")]


def client(tmp_path):
    days = [date(2026, 11, 9), date(2026, 11, 10), date(2026, 11, 11)]
    clock = FakeClock(utc(2026, 11, 12, 9))
    svc = MarketDataService(CONTRACTS, {}, BarCache(tmp_path, clock=clock), clock=clock)
    return TestClient(create_app(svc, web_dir=tmp_path / "none", trade_service=fake_service(tmp_path, days)))


def test_orderflow_backtest_endpoint(tmp_path):
    response = client(tmp_path).post("/api/backtest", json={
        "symbol": "BTC", "interval": "15m", "source": "binance", "days": 3,
        "strategy": "delta_momentum", "params": {"lookback": 4, "threshold": 0.05, "hold_bars": 3}})
    data = response.json()
    assert response.status_code == 200, data
    assert data["orderflow"] is True and data["data_window"]["bars"] == 3 * 96
    assert data["warnings"][0].startswith("Order-flow data: exact Binance trade files for 2026-11-09 to 2026-11-11")


def test_orderflow_strategy_on_es_says_trade_data_not_configured(tmp_path):
    response = client(tmp_path).post("/api/backtest", json={"symbol": "ES", "interval": "5m", "strategy": "stacked_imbalance"})
    assert response.status_code == 503 and response.json()["error"] == "trade_data_not_configured"


def test_orderflow_optimize_endpoint(tmp_path):
    response = client(tmp_path).post("/api/optimize", json={
        "symbol": "BTC", "interval": "15m", "source": "binance", "days": 3, "strategy": "delta_divergence",
        "grid": {"lookback": [4, 8], "hold_bars": [2, 4]}})
    assert response.status_code == 200, response.json()
    assert len(response.json()["rows"]) == 4


def test_orderflow_rerun_on_a_pinned_window_repeats_exactly(tmp_path):
    c = client(tmp_path)
    body = {"symbol": "BTC", "interval": "15m", "source": "binance", "days": 2, "strategy": "delta_momentum"}
    first = c.post("/api/backtest", json=body).json()
    pinned = {**body, "start": first["data_window"]["start"], "end": first["data_window"]["end"]}
    again = c.post("/api/backtest", json=pinned).json()
    assert again["fingerprint"] == first["fingerprint"] and again["data_window"] == first["data_window"]
    today = {**body, "start": "2026-11-11T00:00:00Z", "end": "2026-11-12T06:00:00Z"}
    assert c.post("/api/backtest", json=today).status_code == 400


def test_unpublished_latest_day_shifts_the_window_back(tmp_path):
    # Early on 12 Nov (UTC) the 11 Nov file is not out yet: the 2-day window becomes 9-10 Nov (F-036).
    days = [date(2026, 11, 9), date(2026, 11, 10), date(2026, 11, 11)]
    data = pd.concat([day_of_trades(d) for d in days], ignore_index=True)
    data["trade_id"] = np.arange(1, len(data) + 1)

    class Unpublished(FakeTrades):
        def day_published(self, symbol, day):
            return day in self.published

    fake = Unpublished(data, published_days={date(2026, 11, 9), date(2026, 11, 10)})
    clock = FakeClock(utc(2026, 11, 12, 5))

    def client_of(folder, trades, clock):
        svc = MarketDataService(CONTRACTS, {}, BarCache(folder, clock=clock), clock=clock)
        return TestClient(create_app(svc, web_dir=folder / "none", trade_service=TradeService({"binance": trades}, folder / "trades", clock=clock)))

    c = client_of(tmp_path, fake, clock)
    data = c.post("/api/backtest", json={"symbol": "BTC", "interval": "15m", "source": "binance", "days": 2,
                                         "strategy": "delta_momentum"}).json()
    assert data["data_window"]["start"].startswith("2026-11-09") and data["data_window"]["end"].startswith("2026-11-11T00")
    assert "has not published 2026-11-11" in data["warnings"][1] and not fake.live_calls
    pinned = c.post("/api/backtest", json={"symbol": "BTC", "interval": "15m", "source": "binance", "strategy": "delta_momentum",
                                           "start": "2026-11-11T00:00:00Z", "end": "2026-11-12T00:00:00Z"})
    assert pinned.status_code == 400 and "not published" in pinned.json()["message"]
    # Two days missing, as in December 2026 (F-079): the window ends on the newest published day.
    fake.published = {date(2026, 11, 9)}
    late = client_of(tmp_path / "late", fake, clock)
    one = late.post("/api/backtest", json={"symbol": "BTC", "interval": "15m", "source": "binance", "days": 1, "strategy": "delta_momentum"}).json()
    assert one["data_window"]["start"].startswith("2026-11-09") and "ends on 2026-11-09" in one["warnings"][1]
    # A past-day footprint names the newest complete day instead of talking about the live feed.
    chart = late.get("/api/footprint", params={"symbol": "BTC", "interval": "15m", "date": "2026-11-11", "start_hour": 13, "hours": 3})
    assert chart.status_code == 400 and "The newest complete day is 2026-11-09" in chart.json()["message"]
    fake.published = set()
    none = client_of(tmp_path / "none2", fake, clock).post("/api/backtest", json={"symbol": "BTC", "interval": "15m", "source": "binance", "days": 1, "strategy": "delta_momentum"})
    assert none.status_code == 400 and "not published" in none.json()["message"]
    assert not fake.live_calls
