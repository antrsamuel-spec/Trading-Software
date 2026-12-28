"""Many ideas at once, and what luck alone would have shown (D-148)."""
from __future__ import annotations

from dataclasses import replace

import numpy as np
import pandas as pd
import pytest

from backtest_helpers import wave_bars
from conftest import utc
from test_backtest_api import client_for
from test_events import CONTRACTS, FREE, ind, num, one, prices, when
from tradinglab.builder.spec import empty_definition, validate
from tradinglab.home_hours import home_markets
from tradinglab.research.events import study
from tradinglab.research.ideas import GROUPS, IDEAS, Idea, usable
from tradinglab.research.scan import false_discovery, scan


def test_every_idea_is_a_valid_condition_with_its_own_name():
    assert len(IDEAS) > 110 and len({i.id for i in IDEAS}) == len({i.name for i in IDEAS}) == len(IDEAS)
    assert {i.group for i in IDEAS} == set(GROUPS)
    for i in IDEAS:
        assert validate({**empty_definition(), "long_entry": i.section})["long_entry"]["rules"], i.name


def test_which_ideas_fit_the_candles():
    fits = lambda minutes, home=False, pos=False: {i.group for i in IDEAS if usable(i, minutes, home, pos)}  # noqa: E731
    assert "Home exchange" in fits(5, home=True) and "Home exchange" not in fits(1440, home=True) and "Home exchange" not in fits(5)
    assert "Positioning" in fits(60, pos=True) and "Positioning" not in fits(60)
    assert sum(usable(i, 1440, True, False) for i in IDEAS if i.group == "Clock") == 9      # weekdays and the turn of the month, no hours


def test_false_discovery_by_hand():
    # K = 4: 0.01*4/1, 0.02*4/2, 0.04*4/3, 0.5*4/4 -> 0.04, 0.04, 0.0533, 0.5
    assert false_discovery(np.array([0.5, 0.01, 0.04, 0.02])).tolist() == pytest.approx([0.5, 0.04, 0.16 / 3, 0.04])
    assert false_discovery(np.array([0.9, 0.8])).tolist() == pytest.approx([0.9, 0.9])


def test_each_row_is_the_single_condition():
    bars = prices(3000, seed=31)
    out = scan([one(bars)], [6], groups=["Pace"])
    row = next(r for r in out["rows"] if r["name"] == "RSI crosses 50 upwards")
    alone = study([one(bars)], row["section"], 6)["main"]
    assert row["z"] == pytest.approx(alone["in_sample"]["z"]) and row["p"] == pytest.approx(alone["in_sample"]["p"])
    assert row["count"] == alone["in_sample"]["count"] and row["unseen_diff_bps"] == pytest.approx(alone["out_of_sample"]["diff_bps"])
    assert row["net_bps"] == pytest.approx(alone["in_sample"]["net_bps"])
    rows = scan([one(bars)], [6])["rows"]     # every group: what is true at the newest candle is what the single condition says
    true, false = [r for r in rows if r["now"]], [r for r in rows if not r["now"]]
    assert true and false
    for r in true[:4] + false[:4]:
        assert r["now"] == [n["market"] for n in study([one(bars)], r["section"], 6)["now"] if n["on"]], r["name"]


def test_luck_alone_rarely_stands_out():
    alarms, passed = 0, []
    for seed in range(20):
        out = scan([one(prices(2500, seed=100 + seed))], [6], groups=["Pace", "Candles", "Breakouts"])
        alarms += out["found"]["stand_out"] > 0
        passed.append(out["found"]["passed"] / out["tests"])
        assert out["found"]["luck_mean"] == pytest.approx(0.05 * out["tests"], rel=0.05)
    assert alarms <= 4 and 0.02 < np.mean(passed) < 0.10       # one world in twenty has a false alarm; a few more by chance


def test_a_real_effect_among_many_ideas_is_found():
    """Volume spikes with a rising candle, each followed by six candles that rise a little: the scan has to put this idea first."""
    rng = np.random.default_rng(33)
    n = 6000
    step, volume = rng.normal(0, 0.004, n), np.full(n, 10.0)
    for i in (np.arange(60, n - 20, 41) + rng.integers(0, 20, len(range(60, n - 20, 41)))).tolist():
        step[i], volume[i] = abs(step[i]) + 0.0005, 100.0
        step[i + 1:i + 7] += 0.0012
    close = 50_000 * np.exp(np.cumsum(step))
    open_ = np.concatenate([[close[0]], close[:-1]])
    bars = pd.DataFrame({"open": open_, "high": np.maximum(open_, close) * 1.0005, "low": np.minimum(open_, close) * 0.9995, "close": close, "volume": volume},
                        index=pd.date_range("2026-01-01", periods=n, freq="1h", tz="UTC").as_unit("ns"))
    out = scan([one(bars)], [6])
    best = out["rows"][0]
    assert best["name"] == "Three times the usual volume, candle up" and best["direction"] == "up"
    assert best["stands_out"] and best["kept"] and best["q"] < 0.05 and best["unseen_net_bps"] > 0
    assert out["best_p"] <= 0.05 and out["needed_z"] < out["needed_z_plain"] + 0.3
    real, high = out["luck"]["real"], out["luck"]["high"]
    assert len(real) == len(high) == out["tests"] and real == sorted(real, reverse=True) and real[0] > high[0]


def test_ideas_that_cannot_be_judged_are_named():
    never = Idea("x01", "Pace", "Never true", when((ind("rsi", params={"period": 14}), "gt", num(100))))
    slow = Idea("x02", "Trend", "Too long", when((ind("price_close"), "gt", ind("sma", params={"period": 1000}))))
    fine = Idea("x03", "Pace", "Fine", when((ind("rsi", params={"period": 14}), "gt", num(55))))
    out = scan([one(prices(900))], [4], ideas=[never, slow, fine])
    assert [r["name"] for r in out["rows"]] == ["Fine"] and {s["name"] for s in out["skipped"]} == {"Never true", "Too long"}
    with pytest.raises(ValueError, match="enough cases"):
        scan([one(prices(900))], [4], ideas=[never])
    with pytest.raises(ValueError, match="At most"):
        scan([one(prices(900))], [1, 2, 3], ideas=[fine] * 200)


def test_stocks_get_the_ideas_about_their_exchange():
    spec = CONTRACTS["BTC"]
    stock = replace(spec, session=replace(spec.session, home=home_markets()["us_stocks"]))
    out = scan([one(prices(3000, freq="30min"), spec=stock)], [4], groups=["Home exchange"], minutes=30)
    names = [r["name"] for r in out["rows"]] + [s["name"] for s in out["skipped"]]
    assert "The exchange opens" in names and "The exchange has closed" in names
    with pytest.raises(ValueError, match="None of these ideas"):
        scan([one(prices(900), cfg=FREE)], [4], groups=["Home exchange"])


def test_the_endpoints(tmp_path):
    client = client_for(tmp_path, wave_bars(3000, start=utc(2026, 1, 5, 15)))
    known = client.get("/api/scan/ideas").json()
    assert known["groups"] == list(GROUPS) and len(known["ideas"]) == len(IDEAS)
    got = client.post("/api/scan", json={"symbol": "ES", "interval": "5m", "days": 12, "holds": [6], "groups": ["Pace", "Volume"]})
    assert got.status_code == 200, got.text
    out = got.json()
    assert {r["group"] for r in out["rows"]} <= {"Pace", "Volume"} and out["tests"] == len(out["rows"])
    assert client.post("/api/scan", json={"symbol": "ES", "interval": "5m", "holds": [6], "groups": ["Magic"]}).status_code == 400


def test_markets_are_loaded_one_by_one_and_a_missing_one_is_named(tmp_path):
    client = client_for(tmp_path, wave_bars(1500, start=utc(2026, 1, 5, 15)))
    got = client.post("/api/study/load", json={"symbol": "ES", "interval": "5m", "days": 10})
    assert got.status_code == 200 and got.json()["symbol"] == "ES" and got.json()["bars"] > 1000
    assert client.post("/api/study/load", json={"symbol": "NOPE", "interval": "5m", "days": 10}).status_code in (400, 404)
    # A further market that cannot be loaded is left out and named; without the main one there is no test.
    ask = {"symbol": "ES", "interval": "5m", "days": 10, "holds": [6], "groups": ["Pace"]}
    out = client.post("/api/scan", json={**ask, "symbols": ["NQ"]}).json()
    assert out["markets"] == ["ES"] and any(w.startswith("NQ is left out") for w in out["warnings"])
    assert client.post("/api/scan", json={**ask, "symbol": "NOPE"}).status_code in (400, 404)
