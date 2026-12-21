"""High volume nodes and heavy absorption (D-142): by hand, and against the file the chart's tests use too. No network."""
import json
from pathlib import Path

import numpy as np
import pandas as pd
import pytest

from conftest import utc
from tradinglab.builder.indicators import Data, compute
from tradinglab.builder.volume_nodes import high_volume_nodes, rolling_nodes, volume_by_price
from tradinglab.orderflow.features import edge_volumes
from tradinglab.orderflow.footprint import FootprintBar, Level

GOLDEN = json.loads((Path(__file__).parents[1] / "frontend" / "src" / "chart" / "volumeNodesGolden.json").read_text(encoding="utf-8"))


def arrays(bars):
    return tuple(np.array([b[k] for b in bars], dtype="float64") for k in ("high", "low", "volume"))


def footprint_bar(b):
    levels = tuple(Level(x["price"], x["bid"], x["ask"], 0.0, x["ask"] - x["bid"], x["bid"] + x["ask"]) for x in b["levels"])
    bid, ask = sum(x.bid for x in levels), sum(x.ask for x in levels)
    return FootprintBar(pd.Timestamp(b["time"], unit="s", tz="UTC"), b["open"], b["high"], b["low"], b["close"], bid + ask, bid, ask, 0.0,
                        ask - bid, 0.0, levels[0].price, 1, True, True, levels)


def data(n, **orderflow):
    index = pd.date_range(utc(2026, 1, 14), periods=n, freq="5min", tz="UTC")
    return Data(index, *(np.ones(n) for _ in range(5)), orderflow=orderflow)


def test_every_unit_of_volume_is_counted_once():
    first, step, volume = volume_by_price(np.array([200.0, 160.0, 120.0]), np.array([100.0, 150.0, 120.0]), np.array([50.0, 30.0, 7.0]))
    assert volume.sum() == pytest.approx(87)
    prices = (first + np.arange(len(volume))) * step
    assert volume[(prices >= 150) & (prices < 160)].sum() == pytest.approx(35)   # all 30 of one bar, a tenth of another


def test_even_volume_has_no_node_and_a_flat_market_neither():
    assert high_volume_nodes(np.full(30, 200.0), np.full(30, 100.0), np.ones(30), 4) == []
    assert high_volume_nodes(np.full(30, 100.0), np.full(30, 100.0), np.ones(30), 4) == []


def test_chart_and_builder_find_the_same_nodes():
    high, low, volume = arrays(GOLDEN["bars"])
    for case in GOLDEN["nodes"]:
        n = case["candles"]
        found = sorted(high_volume_nodes(high[-n:], low[-n:], volume[-n:], case["most"]), key=lambda x: -x.peak)
        assert len(found) == len(case["expected"]) >= 1
        for x, e in zip(found, case["expected"]):
            assert (x.low, x.high, x.peak, x.share) == pytest.approx((e["from"], e["to"], e["peak"], e["share"]), rel=1e-9)


def test_outputs_say_where_the_close_is():
    high = np.array([200.0] + [122.0] * 10 + [176.0] * 10); low = np.array([100.0] + [118.0] * 10 + [170.0] * 10)
    volume = np.array([100.0] + [30.0] * 10 + [20.0] * 10); close = np.append(np.full(20, 120.0), 150.0)
    out = {k: v[-1] for k, v in rolling_nodes(high, low, close, volume, 21, 4).items()}
    assert 118 < out["below"] < 122 and 170 < out["above"] < 176 and out["inside"] == 0 and out["strongest"] == out["below"]
    close[-1] = 119.9
    assert rolling_nodes(high, low, close, volume, 21, 4)["inside"][-1] == 1
    assert np.isnan(rolling_nodes(high, low, close, volume, 21, 4)["strongest"][:20]).all()   # not enough bars yet


def test_chart_and_builder_mark_the_same_absorption():
    size = GOLDEN["row_size"]
    parts = np.array([edge_volumes(footprint_bar(b), size) for b in GOLDEN["footprint"]])
    d = data(len(parts), edge_sell=parts[:, 0], edge_buy=parts[:, 1], held_sell=parts[:, 2], held_buy=parts[:, 3])
    for case in GOLDEN["absorption"]:
        out = compute("of_absorption", d, {"period": case["before"]})
        found = [(GOLDEN["footprint"][i]["time"], side, float(out[name][i])) for i in range(len(parts))
                 for name, side in (("low", "sell"), ("high", "buy")) if out[name][i] >= case["strength"]]
        expected = [(e["time"], e["side"], e["times"]) for e in case["expected"]]
        assert len(found) == len(expected) >= 1
        for f, e in zip(found, expected):
            assert f[:2] == e[:2] and f[2] == pytest.approx(e[2], rel=1e-9)


def test_absorption_is_zero_when_the_price_gave_way_and_unknown_at_first():
    d = data(12, edge_sell=np.array([10.0] * 11 + [60.0]), edge_buy=np.full(12, 10.0), held_sell=np.zeros(12), held_buy=np.ones(12))
    out = compute("of_absorption", d, {})
    assert np.isnan(out["low"][:10]).all() and out["low"][-1] == 0 and out["high"][-1] == pytest.approx(1)
    d.orderflow["held_sell"][-1] = 1.0
    assert compute("of_absorption", d, {})["low"][-1] == pytest.approx(6)


def test_a_strategy_with_hvn_rules_runs_and_looks_only_back(tmp_path, monkeypatch):
    from backtest_helpers import wave_bars
    from test_backtest_api import body, client_for
    from tradinglab.builder.spec import empty_definition
    monkeypatch.setenv("TRADING_STRATEGIES_DIR", str(tmp_path / "strategies"))
    c = client_for(tmp_path, wave_bars(600, start=utc(2026, 1, 14, 15)))
    d = empty_definition("Nodes")
    close = {"kind": "indicator", "id": "price_close"}
    node = {"kind": "indicator", "id": "hvn", "output": "strongest", "params": {"period": 50, "most": 3}}
    d["long_entry"]["rules"] = [{"left": close, "op": "cross_above", "right": node}]
    d["long_exit"]["rules"] = [{"left": close, "op": "cross_below", "right": node}]
    slug = c.put("/api/builder/strategies", json={"definition": d}).json()["strategy"]
    result = c.post("/api/backtest", json={**body(), "strategy": slug, "params": {}}).json()
    assert result["lookahead_check"]["passed"] is True and len(result["trades"]) > 0
