"""Another market as a measure (D-150): it is loaded over the same window, known at the same close, and checked for look-ahead."""
import numpy as np
import pandas as pd
import pytest
from fastapi.testclient import TestClient

from backtest_helpers import wave_bars
from conftest import FakeAdapter, FakeClock, utc
from tradinglab.api.app import create_app
from tradinglab.backtest.lookahead import mirror_after
from tradinglab.builder.spec import empty_definition, tunables, uses_markets, validate
from tradinglab.contracts import load_contracts
from tradinglab.data.cache import BarCache
from tradinglab.data.service import MarketDataService

START = utc(2026, 1, 14, 15)
NOW = utc(2026, 1, 16, 21, 0)
OWN, THEIRS = wave_bars(600, start=START, seed=1), wave_bars(600, start=START, seed=9)


@pytest.fixture(autouse=True)
def strategies_dir(tmp_path, monkeypatch):
    monkeypatch.setenv("TRADING_STRATEGIES_DIR", str(tmp_path / "strategies"))


def client(tmp_path, theirs=THEIRS):
    adapter = FakeAdapter({"ES=F": OWN, "NQ=F": theirs})
    adapter.name = "yfinance"
    clock = FakeClock(NOW)
    svc = MarketDataService(load_contracts(), {"yfinance": adapter}, BarCache(tmp_path / "cache", clock=clock), clock=clock)
    return TestClient(create_app(svc, web_dir=tmp_path / "no-dist"))


def rising_other(market="NQ"):
    d = empty_definition()
    d["name"] = "Other rose"
    d["long_entry"]["rules"] = [{"left": {"kind": "indicator", "id": "other_change", "params": {"market": market, "period": 1}},
                                 "op": "gt", "right": {"kind": "value", "value": 0}}]
    d["exits"]["opposite_signal"] = False
    d["long_exit"]["rules"] = [{"left": {"kind": "indicator", "id": "other_change", "params": {"market": market, "period": 1}},
                                "op": "lt", "right": {"kind": "value", "value": 0}}]
    return d


def run(c, definition):
    saved = c.put("/api/builder/strategies", json={"definition": definition})
    assert saved.status_code == 200, saved.text
    return c.post("/api/backtest", json={"symbol": "ES", "interval": "5m", "days": 3, "strategy": saved.json()["strategy"], "params": {}})


def test_a_rule_names_its_markets_and_the_name_is_not_a_number_to_vary():
    d = validate(rising_other())
    assert uses_markets(d) == {"NQ"}
    assert not any("market" in t["name"] for t in tunables(d))
    for bad in ("nq", "N Q", "../x", "", 5):
        with pytest.raises(ValueError, match="name of a market"):
            validate(rising_other(bad))


def test_the_backtest_buys_when_the_other_market_rose(tmp_path):
    out = run(client(tmp_path), rising_other())
    assert out.status_code == 200, out.text
    data = out.json()
    assert data["metrics"]["trades"] > 10 and data["lookahead_check"]["passed"]
    change = THEIRS["close"].diff()
    for trade in data["trades"]:
        entry = pd.Timestamp(trade["entry_time"])
        decided = OWN.index[OWN.index.get_loc(entry) - 1]      # bought at the opening after the close that decided
        assert change[decided] > 0, trade


def test_missing_candles_of_the_other_market_are_said_and_an_unknown_one_stops(tmp_path):
    c = client(tmp_path, theirs=THEIRS.drop(THEIRS.index[300:340]))
    data = run(c, rising_other()).json()
    assert any(w.startswith("NQ has no candle for 40 of these") for w in data["warnings"])
    bad = run(c, rising_other("NOPE"))
    assert bad.status_code == 400 and "NOPE" in bad.json()["message"]


def test_the_look_ahead_check_turns_the_other_market_round_too():
    bars = OWN.astype({"volume": "float64"}).assign(**{"other:NQ": THEIRS["close"].to_numpy()})
    mirrored = mirror_after(bars, 100)
    assert np.allclose(mirrored["other:NQ"].iloc[100:], 2 * bars["other:NQ"].iloc[99] - bars["other:NQ"].iloc[100:])
    assert mirrored["other:NQ"].iloc[:100].equals(bars["other:NQ"].iloc[:100])


def test_the_condition_lab_takes_another_market(tmp_path):
    body = {"symbol": "ES", "interval": "5m", "days": 3, "strategy": "sma_crossover", "params": {}, "hold": 6,
            "section": rising_other()["long_entry"]}
    out = client(tmp_path).post("/api/events", json=body)
    assert out.status_code == 200, out.text
    assert out.json()["cases_total"] > 10


def test_a_rule_on_cftc_positions_runs_and_the_page_gets_the_reports(tmp_path, monkeypatch):
    from tradinglab.altdata import cftc
    from test_cftc import rows
    weekly = [{**r, "report_date_as_yyyy_mm_dd": f"{pd.Timestamp('2026-01-13') - pd.Timedelta(weeks=59 - k):%Y-%m-%d}"} for k, r in enumerate(rows())]
    monkeypatch.setattr(cftc, "load", lambda name: cftc.table(weekly, "financial"))
    d = rising_other()
    d["long_entry"]["rules"] = [{"left": {"kind": "indicator", "id": "cot_spec", "params": {"market": "BTC"}}, "op": "lt", "right": {"kind": "value", "value": 100}}]
    d["long_exit"]["rules"] = []
    d["long_entry"]["rules"] += rising_other()["long_entry"]["rules"]
    c = client(tmp_path)
    out = run(c, d)
    assert out.status_code == 200, out.text
    assert out.json()["metrics"]["trades"] > 0 and out.json()["lookahead_check"]["passed"]
    page = c.get("/api/cot/BTC").json()
    assert page["title"] == "Bitcoin (CME)" and len(page["rows"]) == 60 and page["rows"][-1]["published"] > 0
    assert c.get("/api/cot/DOGE").status_code == 400
    assert len(c.get("/api/cot").json()["markets"]) == len(cftc.MARKETS)
