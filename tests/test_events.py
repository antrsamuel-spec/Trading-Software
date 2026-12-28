"""What followed after a condition (D-147): the cases are the trades of a backtest, and the measure of luck is right."""
from __future__ import annotations

import numpy as np
import pandas as pd
import pytest

from backtest_helpers import config, wave_bars
from conftest import utc
from test_backtest_api import client_for
from tradinglab.backtest.engine import run_backtest
from tradinglab.backtest.payments import attach_payments
from tradinglab.backtest.risk import RiskConfig, RiskManaged
from tradinglab.builder.spec import empty_definition
from tradinglab.builder.strategy import make_builder_class
from tradinglab.contracts import load_contracts
from tradinglab.research.events import (Board, Loaded, case_bars, check_section, describe_section, funding_bps, interval, measure, slide, slide_sums,
                                        stops, study, thin)

CONTRACTS = load_contracts()
BTC, ES = CONTRACTS["BTC"], CONTRACTS["ES"]
FREE = config(commission_per_contract_per_side=0.0, commission_rate_per_side=0.0, slippage_ticks=0, initial_capital=1e9)


def num(v):
    return {"kind": "value", "value": v}


def ind(name, **more):
    return {"kind": "indicator", "id": name, **more}


def when(*rules, mode="all"):
    return {"mode": mode, "rules": [{"left": a, "op": op, "right": b} for a, op, b in rules]}


LOW_RSI = when((ind("rsi", params={"period": 5}), "lt", num(30)))


def prices(n=3000, seed=3, drift=0.0, start="2026-01-05", freq="1h", size=0.004):
    rng = np.random.default_rng(seed)
    close = 50_000 * np.exp(np.cumsum(rng.normal(drift, size, n)))
    open_ = np.concatenate([[close[0]], close[:-1]])
    index = pd.date_range(start, periods=n, freq=freq, tz="UTC", name="ts").as_unit("ns")
    away = np.abs(rng.normal(0, size / 2, (2, n)))
    return pd.DataFrame({"open": open_, "high": np.maximum(open_, close) * (1 + away[0]), "low": np.minimum(open_, close) * (1 - away[1]),
                         "close": close, "volume": rng.lognormal(3, 1, n)}, index=index)


def one(bars, spec=BTC, cfg=FREE, name="BTC"):
    return Loaded(name, bars, spec, cfg)


def test_one_position_at_a_time():
    assert thin(np.array([2, 3, 4, 7, 8, 20]), 5).tolist() == [2, 7, 20]
    on = np.array([0, 1, 1, 1, 0, 1, 1, 0, 0, 1], dtype=bool)
    assert case_bars(on, 1).tolist() == [1, 3, 5, 9]            # again while it stays true, one candle after the exit
    assert case_bars(on, 1, "first").tolist() == [1, 5, 9]      # only when it newly becomes true
    assert case_bars(on, 3, "first").tolist() == [1, 5, 9]
    assert case_bars(on, 5, "first").tolist() == [1, 9]


@pytest.mark.parametrize("direction", ["long", "short"])
@pytest.mark.parametrize("hold", [1, 2, 7, 24])
def test_the_cases_are_the_trades_of_a_backtest(hold, direction):
    """A Builder strategy with the same rule and a time exit makes the same trades at the same prices, with the same funding."""
    bars = prices()
    moments = pd.date_range(bars.index[0], bars.index[-1], freq="8h")
    bars = attach_payments(bars, pd.Timedelta(hours=1), pd.Series(np.random.default_rng(1).normal(1e-4, 2e-4, len(moments)), index=moments))
    defn = empty_definition("same rule")
    defn[f"{direction}_entry"] = LOW_RSI
    # "Close after N bars" is decided after N candles and filled at the next open: a holding time of h candles is N = h - 1.
    if hold > 1:
        defn["risk"]["max_bars_in_trade"] = hold - 1
    else:
        defn[f"{direction}_exit"] = when((ind("price_close"), "gt", num(0)))
    strategy = RiskManaged(make_builder_class("same", defn)(), RiskConfig(**defn["risk"]), BTC) if hold > 1 else make_builder_class("same", defn)()
    trades = run_backtest(bars, strategy, BTC, FREE).trades
    out = study([one(bars)], LOW_RSI, hold, direction="up" if direction == "long" else "down")
    assert out["cases_total"] == len(trades) > 60
    for case, trade in zip(out["cases"], trades[-len(out["cases"]):], strict=True):
        assert pd.Timestamp(case["time"]) == pd.Timestamp(trade.entry_time) and case["price"] == pytest.approx(trade.entry_price)
        result = trade.net_pnl / (trade.quantity * trade.entry_price * BTC.point_value) * 1e4
        assert case["net_bps"] == pytest.approx(result, abs=0.35)   # the exchange takes funding on the price of the moment, not of the entry


def test_funding_of_a_case():
    bars = prices(300)
    paid = attach_payments(bars, pd.Timedelta(hours=1), pd.Series([1e-4, 2e-4, 5e-4], index=[bars.index[10], bars.index[12] + pd.Timedelta(minutes=30), bars.index[14]]))
    f = funding_bps(paid, 4)
    # Decided at 9: held from the open of 10 to the open of 14. The payment at the open of 10 falls due before the entry, the one at the open of 14 after holding.
    assert f[9] == pytest.approx(7.0) and f[8] == pytest.approx(3.0) and f[10] == pytest.approx(7.0) and f[13] == 0.0 and f[14] == 0.0
    assert funding_bps(bars, 4).tolist() == [0.0] * 300


def test_sliding_is_what_it_says():
    rng = np.random.default_rng(5)
    for n in (97, 100):
        marks, values = rng.random(n) < 0.2, rng.normal(size=n)
        values[[3, 40]] = np.nan
        ok = np.isfinite(values)
        got = slide([marks], [values])
        m, v = (marks & ok).astype(float), np.where(ok, values, 0.0)
        by_hand = np.array([sum(v[(i + s) % n] for i in np.flatnonzero(m)) / sum(ok[(i + s) % n] for i in np.flatnonzero(m)) for s in range(n)])
        assert np.allclose(got.luck, by_hand[1:]) and got.real == pytest.approx(values[marks & ok].mean()) == pytest.approx(by_hand[0])
        assert np.allclose(slide_sums(m, v)[0], values[marks & ok].sum())
        luck = by_hand[1:]
        assert got.p == pytest.approx((1 + (np.abs(luck - luck.mean()) >= abs(by_hand[0] - luck.mean()) - 1e-9).sum()) / n)
        assert got.z == pytest.approx((by_hand[0] - luck.mean()) / luck.std())
        assert np.allclose(slide([marks], [values], 4).luck, by_hand[4::4]) and np.allclose(slide([marks], [values], 1, near=5).luck, by_hand[6:-5])
    assert slide([np.zeros(50, dtype=bool)], [np.ones(50)]) is None and slide([np.ones(50, dtype=bool)], [np.ones(50)], 7) is None


def test_the_same_market_twice_is_not_twice_the_evidence():
    bars = prices(seed=8)
    single, double = (study([one(bars, name=n) for n in names], LOW_RSI, 6)["main"]["in_sample"] for names in (["A"], ["A", "B"]))
    assert double["count"] == 2 * single["count"]
    assert double["z"] == pytest.approx(single["z"]) and double["p"] == pytest.approx(single["p"])
    assert double["low_bps"] == pytest.approx(single["low_bps"]) and double["mean_bps"] == pytest.approx(single["mean_bps"])


def test_a_planted_effect_is_found_and_noise_is_not():
    bars = prices(6000, seed=21)
    on = np.flatnonzero(Board([one(bars)]).use(LOW_RSI).on[0])
    lifted = np.zeros(len(bars))
    for i in case_bars(Board([one(bars)]).use(LOW_RSI).on[0], 6).tolist():
        lifted[i + 1:i + 7] += 0.0008                             # 48 basis points over the six candles after a case
    assert len(on) > 300
    up = bars.copy()
    path = np.exp(np.cumsum(lifted))
    up["close"] = bars["close"] * path
    up["open"] = np.concatenate([[bars["open"].iloc[0]], up["close"].to_numpy()[:-1]])
    up["high"], up["low"] = np.maximum(up["high"] * path, up[["open", "close"]].max(axis=1)), np.minimum(up["low"] * path, up[["open", "close"]].min(axis=1))
    found, nothing = study([one(up)], LOW_RSI, 6), study([one(bars)], LOW_RSI, 6)
    assert found["verdict"]["level"] == "promising" and found["direction"] == "up" and found["main"]["in_sample"]["p"] < 0.01
    assert nothing["verdict"]["level"] == "noise"
    assert study([one(up)], LOW_RSI, 6, direction="down")["verdict"]["level"] == "opposite"
    assert study([one(up, cfg=config(commission_rate_per_side=0.01))], LOW_RSI, 6)["verdict"]["level"] == "too_small"
    # So many rules tried before that this one is no longer a surprise.
    assert study([one(up)], LOW_RSI, 6, trials=100_000)["verdict"]["level"] == "noise"


def test_noise_raises_a_false_alarm_in_one_of_twenty():
    """Large moves come in bunches here, and the price rises: both fool an ordinary t-test."""
    p, plain = [], []
    for seed in range(160):
        rng = np.random.default_rng(seed)
        size = np.exp(pd.Series(rng.normal(0, 0.35, 2000)).ewm(alpha=0.03).mean().to_numpy() * 6)
        close = 100 * np.exp(np.cumsum(0.0004 + 0.003 * size * rng.standard_normal(2000)))
        open_ = np.concatenate([[close[0]], close[:-1]])
        bars = pd.DataFrame({"open": open_, "high": np.maximum(open_, close), "low": np.minimum(open_, close), "close": close, "volume": 1.0},
                            index=pd.date_range("2026-01-01", periods=2000, freq="1h", tz="UTC").as_unit("ns"))
        board = Board([one(bars)]).use(LOW_RSI)
        row, _ = measure(board, 6, "every", "in_sample", board.cases(6, "every"), board.funding(6), full=False)
        p.append(row["p"])
        plain.append(row["mean_bps"] / (row["sd_bps"] / row["count"] ** 0.5) >= 1.96)
    assert 0.01 <= np.mean(np.array(p) <= 0.05) <= 0.10
    assert np.mean(plain) > 0.12


def test_an_hour_effect_is_not_credited_to_the_condition():
    """Every day the price rises after 14:00, when the volume is high as well. The volume adds nothing to the clock."""
    rng = np.random.default_rng(4)
    n = 24 * 250
    step = rng.normal(0, 0.002, n)
    index = pd.date_range("2026-01-01", periods=n, freq="1h", tz="UTC").as_unit("ns")
    step[index.hour == 15] += 0.004
    close = 100 * np.exp(np.cumsum(step))
    open_ = np.concatenate([[close[0]], close[:-1]])
    bars = pd.DataFrame({"open": open_, "high": np.maximum(open_, close), "low": np.minimum(open_, close), "close": close, "volume": 1.0 + 9 * (index.hour == 14) * (rng.random(n) < 0.7)}, index=index)
    busy = when((ind("price_volume"), "gt", num(5)))
    naive, fair = study([one(bars)], busy, 1), study([one(bars)], busy, 1, compare="hour")
    assert naive["verdict"]["level"] == "promising" and naive["main"]["in_sample"]["z"] > 4
    assert fair["verdict"]["level"] == "noise" and abs(fair["main"]["in_sample"]["diff_bps"]) < 5


def test_the_first_part_never_sees_the_rest():
    bars = prices(3000, seed=9)
    cut = int(3000 * 0.7)
    changed = bars.copy()
    changed.iloc[cut:, :4] *= 1.5
    a, b = study([one(bars)], LOW_RSI, 12), study([one(changed)], LOW_RSI, 12)
    assert a["main"]["in_sample"]["count"] == b["main"]["in_sample"]["count"]
    for key in ("mean_bps", "z", "p", "low_bps", "any_bps"):
        assert a["main"]["in_sample"][key] == pytest.approx(b["main"]["in_sample"][key])
    assert a["window"]["split"] == bars.index[cut].isoformat()


def test_warm_up_does_not_count_as_a_moment_without_the_condition():
    bars = prices(1000, seed=2)
    board = Board([one(bars)]).use(when((ind("price_close"), "gt", ind("sma", params={"period": 200}))))
    assert board.ready == [199]
    row, _ = measure(board, 5, "every", "all", board.cases(5, "every"), board.funding(5))
    moves = bars["open"].shift(-6) / bars["open"].shift(-1) - 1
    assert row["any_bps"] == pytest.approx(moves.iloc[199:].mean() * 1e4)


def test_what_the_report_says():
    out = study([one(prices(4000, seed=5), cfg=config(commission_rate_per_side=0.0005))], LOW_RSI, 12)
    main, net_ = out["main"]["all"], [c["net_bps"] for c in out["cases"]]
    assert out["condition"] == "RSI(5) is below 30" and out["cost_bps"] > 9.9
    assert out["cases_total"] == main["count"] and np.mean(net_) == pytest.approx(main["net_bps"])
    assert sum(c["unseen"] for c in out["cases"]) >= out["main"]["out_of_sample"]["count"]
    assert out["outliers"]["net_bps"] < main["net_bps"]
    assert [h["hold"] for h in out["holds"]] == [2, 3, 6, 12, 24, 48]
    for g in out["groups"]:
        assert sum(r["count"] for r in g["rows"]) == (main["count"] if g["name"] not in ("Trend", "Size of the swings") else sum(r["count"] for r in g["rows"]))
    assert {g["name"] for g in out["groups"]} >= {"Period", "Trend", "Weekday", "Time of day (UTC)"}
    zero = out["path"]["offsets"].index(0)
    assert out["path"]["mean"][zero] == 0 and out["path"]["mean"][out["path"]["offsets"].index(12)] == pytest.approx(main["mean_bps"], abs=0.5)
    assert sum(out["chance"]["shares"]) == pytest.approx(1) and sum(out["outcomes"]["cases"]) == pytest.approx(1)
    assert all(c["worst_bps"] <= 0 for c in out["cases"])
    levels = [s["stop_bps"] for s in out["excursions"]["stops"]]
    assert levels == sorted(levels) and out["excursions"]["stops"][0]["hit_share"] > out["excursions"]["stops"][-1]["hit_share"]


def test_a_stop_changes_the_results_it_touches():
    rows = stops(np.array([50.0, -80.0, 10.0, 30.0]), np.array([-10.0, -90.0, -40.0, -20.0]), np.zeros(4))
    by = {r["stop_bps"]: r for r in rows}
    level = rows[-1]["stop_bps"]
    assert by[level]["hit_share"] == pytest.approx(np.mean(np.array([10, 90, 40, 20]) >= level))
    assert by[level]["net_bps"] == pytest.approx(np.where(np.array([10, 90, 40, 20]) >= level, -level, [50, -80, 10, 30]).mean())


def test_the_interval_draws_whole_days():
    values = np.repeat([1.0, -1.0], 50)
    apart, together = interval(values, np.arange(100)), interval(values, np.repeat(np.arange(10), 10))
    assert together[1] - together[0] > 2 * (apart[1] - apart[0])
    assert interval(values, np.zeros(100)) == (None, None)


def test_bad_requests_are_explained():
    with pytest.raises(ValueError, match="at least one rule"):
        check_section({"mode": "all", "rules": []})
    with pytest.raises(ValueError, match="Condition, rule 1"):
        check_section({"mode": "all", "rules": [{"left": ind("nothing"), "op": "gt", "right": num(1)}]})
    with pytest.raises(ValueError, match="longer period"):
        study([one(prices(300))], when((ind("price_close"), "gt", ind("sma", params={"period": 900}))), 5)
    few = study([one(prices(400))], when((ind("rsi", params={"period": 14}), "lt", num(12))), 5)
    assert few["verdict"]["level"] == "few"
    assert describe_section(when((ind("rsi", params={"period": 14}), "lt", num(30)), (ind("price_close"), "gt", num(5)), mode="any")) == "RSI(14) is below 30 or PRICE_CLOSE is above 5"


def test_a_locked_test_counts_only_what_came_after():
    """D-156: cases decided after the lock, in the locked direction, against any moment of that same later time."""
    bars, lock = prices(3000, seed=12, drift=0.0004), 2400
    out = study([one(bars, cfg=config())], LOW_RSI, 6, direction="up", since=bars.index[lock].isoformat())
    got = out["forward"]
    on = study([one(bars, cfg=config())], LOW_RSI, 6, direction="up")
    assert on["forward"] is None and on["main"] == out["main"]                   # the lock changes nothing else
    later = [c for c in out["cases"] if pd.Timestamp(c["time"]) > bars.index[lock + 1]]      # entered after the next candle: decided after the lock
    assert got["count"] == len(later) > 20 and got["candles"] == len(bars) - lock - 1
    assert [c["time"] for c in got["cases"]] == [c["time"] for c in later][-100:]
    assert got["mean_bps"] == pytest.approx(np.mean([c["move_bps"] for c in later]))
    assert got["net_bps"] == pytest.approx(np.mean([c["net_bps"] for c in later]))
    opens = bars["open"].to_numpy()[lock + 1:]
    assert got["any_bps"] == pytest.approx(np.mean(opens[7:] / opens[1:-6] - 1) * 1e4)      # any moment of the later time only
    assert got["diff_bps"] == pytest.approx(got["mean_bps"] - got["any_bps"])
    assert got["low_bps"] < got["diff_bps"] < got["high_bps"]
    # Prices that arrive later add cases; they never change the ones already counted.
    early = study([one(bars.iloc[:2700], cfg=config())], LOW_RSI, 6, direction="up", since=bars.index[lock].isoformat())["forward"]
    moves = lambda f: [(c["time"], c["price"], c["move_bps"]) for c in f["cases"]]     # costs follow the typical price of the data, so not them
    assert 0 < early["count"] < got["count"] <= 100 and moves(got)[: early["count"]] == moves(early)


def test_a_lock_at_the_newest_candle_has_nothing_yet_and_needs_a_direction():
    bars = prices(1000, seed=4)
    got = study([one(bars)], LOW_RSI, 6, direction="down", since=bars.index[-1].isoformat())["forward"]
    assert got["count"] == 0 and got["running"] == 0 and got["candles"] == 0 and got["diff_bps"] is None and got["net_bps"] is None and got["cases"] == []
    with pytest.raises(ValueError, match="direction"):
        study([one(bars)], LOW_RSI, 6, since=bars.index[-1].isoformat())
    with pytest.raises(ValueError, match="not a date"):
        study([one(bars)], LOW_RSI, 6, direction="up", since="yesterday-ish")


def test_the_endpoint(tmp_path):
    client = client_for(tmp_path, wave_bars(1500, start=utc(2026, 1, 5, 15)))
    body = {"symbol": "ES", "interval": "5m", "days": 10, "section": when((ind("rsi", params={"period": 7}), "lt", num(40))), "hold": 6}
    got = client.post("/api/events", json=body)
    assert got.status_code == 200, got.text
    out = got.json()
    assert out["symbol"] == "ES" and out["markets"] == ["ES"] and out["main"]["all"]["count"] == out["cases_total"]
    # A further market that cannot be loaded is named, and the rest is still answered.
    two = client.post("/api/events", json={**body, "symbols": ["NQ", "ES"]}).json()
    assert two["markets"] == ["ES"] and any(w.startswith("NQ is left out") for w in two["warnings"])
    assert client.post("/api/events", json={**body, "section": {"mode": "all", "rules": []}}).status_code == 400
    assert client.post("/api/events", json={**body, "hold": 0}).status_code == 422
    locked = client.post("/api/events", json={**body, "direction": "up", "since": out["window"]["split"]}).json()
    assert locked["forward"]["count"] > 0 and out["forward"] is None
    assert client.post("/api/events", json={**body, "since": out["window"]["split"]}).status_code == 400
