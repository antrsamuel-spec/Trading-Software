"""Phase 7: strategy builder. Every indicator causal; rules, saving, API. No network."""
import math

import numpy as np
import pandas as pd
import pytest

from backtest_helpers import config, wave_bars
from conftest import utc
from test_backtest_api import body, client_for
from tradinglab.backtest.engine import run_backtest
from tradinglab.backtest.lookahead import lookahead_violations
from tradinglab.builder import indicators as I
from tradinglab.builder.spec import apply_overrides, empty_definition, tunables, validate
from tradinglab.builder.strategy import build_data, make_builder_class, rule_values
from tradinglab.contracts import load_contracts

ES = load_contracts()["ES"]


@pytest.fixture(autouse=True)
def strategies_dir(tmp_path, monkeypatch):
    monkeypatch.setenv("TRADING_STRATEGIES_DIR", str(tmp_path / "strategies"))


def market(n=400, seed=5):
    bars = wave_bars(n, seed=seed)
    rng = np.random.default_rng(seed)
    bars["volume"] = rng.integers(10, 200, n).astype("float64")
    bars["delta"] = rng.integers(-50, 51, n).astype("float64")
    bars["buy_volume"] = (bars["volume"] + bars["delta"]) / 2
    bars["sell_volume"] = (bars["volume"] - bars["delta"]) / 2
    bars["cum_delta"] = bars["delta"].cumsum()
    bars["poc"] = bars["close"]
    bars["buy_stack"] = rng.integers(0, 4, n).astype("float64")
    bars["sell_stack"] = rng.integers(0, 4, n).astype("float64")
    for side in ("sell", "buy"):
        bars[f"edge_{side}"] = rng.integers(1, 40, n).astype("float64")
        bars[f"held_{side}"] = rng.integers(0, 2, n).astype("float64")
    # Positioning columns (Phase 9), with a missing stretch like a real data gap.
    walk = lambda start, step: start + np.cumsum(rng.normal(0, step, n))  # noqa: E731
    bars["alt_oi"] = walk(90_000, 50); bars["alt_oi_value"] = bars["alt_oi"] * bars["close"]
    bars["alt_top_account_ls"] = np.abs(walk(2.5, 0.02)); bars["alt_top_position_ls"] = np.abs(walk(1.8, 0.02))
    bars["alt_account_ls"] = np.abs(walk(2.0, 0.02)); bars["alt_taker_ls"] = np.abs(1 + rng.normal(0, 0.2, n))
    bars["alt_funding"] = rng.normal(0.0001, 0.00005, n); bars["alt_funding_hours"] = 8.0
    bars["alt_dvol"] = np.abs(walk(50, 0.3))
    bars.iloc[100:120, bars.columns.get_loc("alt_oi")] = np.nan
    bars["other:BTC"] = walk(5_000, 3)   # another market that a rule looks at (D-150)
    for column in ("spec", "inst", "dealer", "small", "spec_chg", "spec_z"):   # CFTC positions (D-151)
        bars[f"cot:BTC:{column}"] = walk(0, 0.5)
    bars["spot:close"] = bars["close"] * (1 + rng.normal(0, 0.001, n))   # the spot market (D-152)
    bars["spot:volume"] = rng.integers(10, 200, n).astype("float64"); bars["spot:buy"] = bars["spot:volume"] * rng.uniform(0.3, 0.7, n)
    for column in ("net", "tga", "rrp", "fear", "wiki:BTC"):   # liquidity, mood, attention (D-153 to D-155)
        bars[f"money:{column}"] = walk(500, 1.0)
    return bars


# ---- every indicator is causal ---------------------------------------------------------------
@pytest.mark.parametrize("ind_id", sorted(I.CATALOGUE))
def test_every_indicator_is_causal(ind_id):
    """Values for bars 0..k-1 must not change when bars from k on are removed or replaced."""
    full = market(1200)  # long enough for the longest default windows (500 bars)
    k = 800
    other = full.copy()
    other.iloc[k:, :] = market(1200, seed=99).iloc[k:, :].to_numpy()  # a different future
    if any(p.name == "days" for p in I.CATALOGUE[ind_id].params):   # measures over calendar days need months of candles
        spread = pd.date_range(full.index[0], periods=len(full), freq="4h").as_unit(full.index.unit)
        full.index = other.index = spread
    a = I.compute(ind_id, build_data(full, ES), {})
    b = I.compute(ind_id, build_data(full.iloc[:k], ES), {})
    c = I.compute(ind_id, build_data(other, ES), {})
    for output in I.CATALOGUE[ind_id].outputs:
        np.testing.assert_allclose(a[output][:k], b[output], rtol=1e-9, atol=1e-9, equal_nan=True,
                                   err_msg=f"{ind_id}.{output} changed when the future was removed")
        np.testing.assert_allclose(a[output][:k], c[output][:k], rtol=1e-9, atol=1e-9, equal_nan=True,
                                   err_msg=f"{ind_id}.{output} changed when the future was replaced")
        assert np.isfinite(a[output]).sum() > 0, f"{ind_id}.{output} produced no values"


def test_catalogue_size():
    assert len(I.CATALOGUE) >= 120 and I.choice_count() >= 160


# ---- hand-checked values ---------------------------------------------------------------------
def tiny(closes):
    idx = pd.date_range(utc(2026, 1, 14, 15), periods=len(closes), freq="5min", tz="UTC").as_unit("ns")
    c = np.asarray(closes, dtype="float64")
    return pd.DataFrame({"open": c, "high": c + 1, "low": c - 1, "close": c, "volume": np.ones(len(c))}, index=idx)


def test_sma_ema_rsi_by_hand():
    d = build_data(tiny([1, 2, 3, 4, 5, 6]), ES)
    assert I.compute("sma", d, {"period": 3})["value"][2:].tolist() == [2, 3, 4, 5]
    ema = I.compute("ema", d, {"period": 3})["value"]  # alpha 0.5 from the first value: 1, 1.5, 2.25, ...
    assert ema[2] == pytest.approx(2.25) and ema[3] == pytest.approx(3.125)
    rsi = I.compute("rsi", build_data(tiny([10, 11, 12, 11, 12]), ES), {"period": 2})["value"]
    # Wilder, alpha 1/2: gains 1,1,0,1 / losses 0,0,1,0 -> after bar 4: up 0.75, down 0.25 -> RSI 75
    assert rsi[4] == pytest.approx(75.0)


def test_bollinger_by_hand():
    d = build_data(tiny([1, 2, 3]), ES)
    bb = I.compute("bbands", d, {"period": 3, "mult": 2})
    sd = math.sqrt(2 / 3)  # population standard deviation of 1, 2, 3
    assert bb["middle"][2] == 2 and bb["upper"][2] == pytest.approx(2 + 2 * sd)


def test_cross_between_rising():
    d = build_data(tiny([1, 2, 3, 2, 1, 2, 3]), ES)
    val = lambda v: {"kind": "value", "value": v}  # noqa: E731
    close = {"kind": "indicator", "id": "price_close"}
    cache = {}
    up = rule_values({"left": close, "op": "cross_above", "right": val(2.5)}, d, cache)
    assert up.tolist() == [False, False, True, False, False, False, True]
    between = rule_values({"left": close, "op": "between", "right": val(1.5), "right2": val(2.5)}, d, cache)
    assert between.tolist() == [False, True, False, True, False, True, False]
    rising = rule_values({"left": close, "op": "rising", "bars": 2}, d, cache)
    assert rising.tolist() == [False, False, True, False, False, False, True]


def test_offset_and_multiplier():
    d = build_data(tiny([1, 2, 3, 4]), ES)
    r = rule_values({"left": {"kind": "indicator", "id": "price_close"}, "op": "gt",
                     "right": {"kind": "indicator", "id": "price_close", "offset": 1, "mult": 1.4}}, d, {})
    # close > 1.4 x previous close: 2 > 1.4 yes, 3 > 2.8 yes, 4 > 4.2 no
    assert r.tolist() == [False, True, True, False]


# ---- definitions -----------------------------------------------------------------------------
def rsi_definition():
    d = empty_definition("RSI dip")
    d["long_entry"]["rules"] = [{"left": {"kind": "indicator", "id": "rsi", "params": {"period": 14}}, "op": "lt",
                                 "right": {"kind": "value", "value": 30}}]
    d["long_exit"]["rules"] = [{"left": {"kind": "indicator", "id": "rsi", "params": {"period": 14}}, "op": "gt",
                                "right": {"kind": "value", "value": 60}}]
    return d


def test_validation_messages():
    with pytest.raises(ValueError, match="at least one long or short entry"):
        validate(empty_definition())
    bad = rsi_definition(); bad["long_entry"]["rules"][0]["left"]["params"]["period"] = 0
    with pytest.raises(ValueError, match="period must be between"):
        validate(bad)
    bad = rsi_definition(); bad["long_entry"]["rules"][0]["op"] = "near"
    with pytest.raises(ValueError, match="unknown operator"):
        validate(bad)


def test_tunables_and_overrides():
    names = [t["name"] for t in tunables(validate(rsi_definition()))]
    assert names == ["le1.left.period", "le1.right", "lx1.left.period", "lx1.right", "quantity"]
    changed = apply_overrides(validate(rsi_definition()), {"le1.right": 25, "le1.left.period": 7})
    assert changed["long_entry"]["rules"][0]["right"]["value"] == 25.0
    assert changed["long_entry"]["rules"][0]["left"]["params"]["period"] == 7
    with pytest.raises(ValueError, match="unknown setting"):
        apply_overrides(validate(rsi_definition()), {"le9.right": 1})


def test_builder_strategy_trades_and_passes_lookahead():
    cls = make_builder_class("rsi-dip", rsi_definition())
    bars = wave_bars(600)
    result = run_backtest(bars, cls(), ES, config())
    assert result.trades and all(t.direction == "long" for t in result.trades)
    assert {f.tag for f in result.fills} <= {"long entry", "exit rule"}
    assert lookahead_violations(lambda: cls(), bars, ES, config(), [150, 300, 450]) == []


def test_lookahead_check_catches_a_non_causal_indicator(monkeypatch):
    """Negative control: an indicator reading the next bar must make the check fail."""
    def peeks(d):
        nxt = np.roll(d.close, -1); nxt[-1] = np.nan
        return {"value": nxt}
    monkeypatch.setitem(I.CATALOGUE, "peek", I.Indicator("peek", "Next close (broken)", "Test", (), ("value",), "price", peeks))
    d = empty_definition("cheat")
    d["long_entry"]["rules"] = [{"left": {"kind": "indicator", "id": "peek"}, "op": "gt", "right": {"kind": "indicator", "id": "price_close"}}]
    d["short_entry"]["rules"] = [{"left": {"kind": "indicator", "id": "peek"}, "op": "lt", "right": {"kind": "indicator", "id": "price_close"}}]
    cls = make_builder_class("cheat", d)
    bars = wave_bars(600)
    assert run_backtest(bars, cls(), ES, config()).metrics.net_pnl > 0  # cheating "works"...
    assert lookahead_violations(lambda: cls(), bars, ES, config(), [150, 300, 450])  # ...and is caught


def test_trailing_stop_by_hand():
    # Enter long at bar 2's open (100); highs rise to 106, then price falls: stop trails 3 points below the high.
    rows = [(100, 101, 99, 100)] * 2 + [(100, 102, 99.5, 101), (101, 106, 100.5, 105), (105, 105.5, 100, 101), (101, 101, 99, 100)]
    idx = pd.date_range(utc(2026, 1, 14, 15), periods=len(rows), freq="5min", tz="UTC").as_unit("ns")
    bars = pd.DataFrame(rows, columns=["open", "high", "low", "close"], index=idx, dtype="float64"); bars["volume"] = 1.0
    d = empty_definition("trail")
    d["long_entry"]["rules"] = [{"left": {"kind": "indicator", "id": "bar_of_day"}, "op": "eq", "right": {"kind": "value", "value": 1}}]
    d["exits"]["trailing"] = {"mode": "points", "value": 3.0, "atr_period": 14}
    result = run_backtest(bars, make_builder_class("trail", d)(), ES, config(slippage_ticks=0))
    exit_fill = result.fills[-1]
    # Highest high seen when the stop is placed at bar 3's close is 106 -> stop 103, hit on bar 4 (low 100).
    assert exit_fill.tag == "trailing stop" and exit_fill.price == 103.0 and exit_fill.bar_index == 4


# ---- saving and the API ----------------------------------------------------------------------
def test_save_backtest_optimize_and_robustness_through_the_api(tmp_path):
    c = client_for(tmp_path, wave_bars(600, start=utc(2026, 1, 14, 15)))
    cat = c.get("/api/builder/catalogue").json()
    assert cat["choices"] >= 160 and any(o["id"] == "cross_above" for o in cat["operators"])
    saved = c.put("/api/builder/strategies", json={"definition": rsi_definition()}).json()
    assert saved["slug"] == "rsi-dip" and saved["strategy"] == "builder:rsi-dip"
    assert saved["summary"]["long_entry"] == ["RSI(14) is below 30"]
    listed = c.get("/api/strategies").json()["strategies"]
    entry = next(s for s in listed if s["name"] == "builder:rsi-dip")
    assert [p["name"] for p in entry["parameters"]][:2] == ["le1.left.period", "le1.right"]
    # The version changes with the rules, not with the name (D-134: another rule is another try).
    from tradinglab.api.backtest_routes import content_version
    first = rsi_definition()
    assert content_version(first) == content_version({**first, "name": "Other", "description": "x"})
    assert entry["version"] and content_version(first) != content_version({**first, "short_entry": first["long_entry"]})

    bt = c.post("/api/backtest", json={**body(), "strategy": "builder:rsi-dip", "params": {}}).json()
    assert bt["lookahead_check"]["passed"] is True and len(bt["lookahead_check"]["cuts"]) == 3
    tweaked = c.post("/api/backtest", json={**body(), "strategy": "builder:rsi-dip", "params": {"le1.right": 40}}).json()
    assert tweaked["fingerprint"] != bt["fingerprint"]

    opt = c.post("/api/optimize", json={**body(), "strategy": "builder:rsi-dip", "params": {},
                                        "grid": {"le1.right": [25, 30, 35], "lx1.right": [55, 65]}}).json()
    assert len(opt["rows"]) == 6
    rb = c.post("/api/robustness", json={**body(), "strategy": "builder:rsi-dip", "params": {}, "runs": 200}).json()
    assert len(rb["stress"]) == 5

    # Editing the saved definition changes the fingerprint even with identical parameters.
    edited = rsi_definition(); edited["long_exit"]["rules"][0]["right"]["value"] = 70
    c.put("/api/builder/strategies", json={"definition": edited, "slug": "rsi-dip"})
    again = c.post("/api/backtest", json={**body(), "strategy": "builder:rsi-dip", "params": {}}).json()
    assert again["fingerprint"] != bt["fingerprint"]

    assert c.delete("/api/builder/strategies/rsi-dip").json() == {"deleted": "rsi-dip"}
    assert c.get("/api/builder/strategies/rsi-dip").status_code == 404


def test_invalid_definitions_and_ids_are_refused(tmp_path):
    c = client_for(tmp_path, wave_bars(100))
    assert c.put("/api/builder/strategies", json={"definition": empty_definition()}).status_code == 400
    assert c.put("/api/builder/strategies", json={"definition": rsi_definition(), "slug": "../evil"}).status_code == 400


def test_signals_for_alerts_are_the_backtests_own_entry_rules(tmp_path):
    bars = wave_bars(600, start=utc(2026, 1, 14, 15))
    c = client_for(tmp_path, bars)
    c.put("/api/builder/strategies", json={"definition": rsi_definition()})
    ask = {**body(), "strategy": "builder:rsi-dip", "params": {}}
    got = c.post("/api/signals", json=ask).json()["signals"]
    assert got and {s["side"] for s in got} == {"long"}
    cls = make_builder_class("rsi-dip", rsi_definition())
    strategy = cls()
    strategy.prepare(bars, ES)
    step = bars.index[1] - bars.index[0]
    closes = [int((t + step).timestamp() * 1000) for t, on in zip(bars.index, strategy.long_entry) if on]
    assert [s["time"] for s in got] == [t for t in closes if t <= got[-1]["time"]][-len(got):]
    assert len(got) <= 20
    assert c.post("/api/signals", json={**ask, "strategy": "sma_crossover"}).status_code == 400
