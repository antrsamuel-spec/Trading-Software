"""Two-leg backtest: spot against the perpetual, with funding, margin and liquidation (D-136)."""
import hashlib
import io
import zipfile
from datetime import datetime, timezone

import numpy as np
import pandas as pd
import pytest
from fastapi.testclient import TestClient

from tradinglab.api.app import create_app
from tradinglab.backtest.ranking_data import RankingData
from tradinglab.backtest.two_legs import DAY, HOUR, TwoLegRules, liquidation_price, report, run_two_legs
from tradinglab.backtest.two_legs_data import TwoLegData, spot_frame
from tradinglab.data import binance_http
from tradinglab.data.errors import InvalidRequest
from tradinglab.data.history import HistoryStore

T0 = pd.Timestamp("2026-01-05", tz="UTC")


def candles(price, start=T0):
    price = np.asarray(price, dtype=float)
    index = pd.date_range(start, periods=len(price), freq="h")
    opens = np.concatenate([[price[0]], price[:-1]])
    return pd.DataFrame({"open": opens, "high": np.maximum(opens, price), "close": price}, index=index)


def rates(value, days, start=T0):
    return pd.Series(value, index=pd.date_range(start, periods=days * 3, freq="8h"), dtype=float)


def go(price, funding, rules=TwoLegRules(refill=0), perp=None, mark=None, **kw):
    s = candles(price)
    p = candles(perp) if perp is not None else s
    end = T0 + HOUR * len(price)
    kw = {"capital": 9000.0, "spot_cost": 0.0, "perp_cost": 0.0, **kw}
    return run_two_legs(rules, s, p, candles(mark) if mark is not None else p, funding, T0, end, **kw)


def test_liquidation_price_matches_the_lesson():
    assert liquidation_price(10_000, 0.5, 60_000, 0.01) == pytest.approx(80_000 / 1.01)


def test_the_price_cancels_out_and_only_funding_is_left():
    rng = np.random.default_rng(2)
    price = 100 * np.exp(np.cumsum(rng.normal(0, 0.002, 240)))
    r = go(price, rates(0.0001, 10))
    # Leverage 2: 6,000 of 9,000 is the notional. The payment at T0 00:00 came before the position.
    units = 6000 / price[0]
    paid = sum(units * candles(price)["open"].iloc[h] * 0.0001 for h in range(8, 240, 8))
    assert r.parts["funding"].sum() == pytest.approx(paid)
    assert r.parts["price"].sum() == pytest.approx(0, abs=1e-6)
    assert r.equity.iloc[-1] == pytest.approx(9000 + paid)
    assert [e["what"] for e in r.events] == ["opened"] and r.hours_held == 240


def test_a_widening_gap_between_the_markets_costs_money():
    flat = np.full(72, 100.0)
    perp = np.where(np.arange(72) < 30, 100.0, 102.0)
    assert go(flat, rates(0.0, 3), perp=perp).equity.iloc[-1] == pytest.approx(9000 - 60 * 2)


def test_costs_by_hand():
    flat = np.full(72, 100.0)
    r = go(flat, rates(0.0, 3), spot_cost=0.001, perp_cost=0.0005)
    units = 9000 / (100 * 1.001 + 100 * (0.5 + 0.0005))
    assert r.parts["costs"].sum() == pytest.approx(-2 * units * 100 * 0.0015)          # opening and closing
    assert r.equity.iloc[-1] == pytest.approx(9000 + r.parts.to_numpy().sum())


def test_liquidation_uses_the_high_and_takes_the_whole_margin():
    flat = np.full(96, 100.0)
    mark = candles(flat)
    limit = liquidation_price(3000, 60, 100, 0.01)                                      # 150 / 1.01 = 148.5
    assert limit == pytest.approx(148.5148, abs=1e-3)
    mark.iloc[30, mark.columns.get_loc("high")] = limit - 0.01
    s = candles(flat)
    survived = run_two_legs(TwoLegRules(refill=0), s, s, mark, rates(0, 4), T0, T0 + DAY * 4, 9000, 0, 0)
    assert survived.equity.iloc[-1] == pytest.approx(9000) and survived.nearest == pytest.approx(0.01 / limit, rel=0.01)
    mark.iloc[30, mark.columns.get_loc("high")] = limit                                # a spike within the hour, closes at 100
    hit = run_two_legs(TwoLegRules(refill=0), s, s, mark, rates(0, 4), T0, T0 + DAY * 4, 9000, 0, 0)
    assert [e["what"] for e in hit.events] == ["opened", "LIQUIDATED", "sold the coins", "opened"]
    assert hit.equity.iloc[31] == pytest.approx(6000)                                  # the margin of 3,000 is gone, the coins are left
    assert hit.equity.iloc[-1] == pytest.approx(6000)                                  # opened again the next day with what was left
    assert hit.parts["liquidation"].sum() == pytest.approx(-0.01 * 60 * limit)


def test_refilling_keeps_the_short_alive():
    up = np.linspace(100, 260, 24 * 20)
    lost = go(up, rates(0.0, 20))
    kept = go(up, rates(0.0, 20), TwoLegRules(refill=0.5))
    assert any(e["what"] == "LIQUIDATED" for e in lost.events)
    assert not any(e["what"] == "LIQUIDATED" for e in kept.events)
    assert sum(e["what"] == "refilled the margin" for e in kept.events) >= 2
    assert kept.equity.iloc[-1] == pytest.approx(9000)                                 # the same prices on both legs, no costs
    assert kept.nearest > 0


def test_signal_mode_uses_only_past_funding():
    flat = np.full(24 * 30, 100.0)
    f = pd.concat([rates(0.0, 10), rates(0.0005, 10, T0 + DAY * 10), rates(-0.0005, 10, T0 + DAY * 20)])
    rules = TwoLegRules(mode="signal", lookback=2, enter=0.2, leave=0.05, refill=0)
    r = go(flat, f, rules)
    opened, closed = (pd.Timestamp(e["time"]) for e in r.events)
    # 0.0005 x 3 x 365 = 55 % a year. The average of two days passes 20 % once 3 of its 6 payments are high:
    # those of day 10 at 00:00, 08:00 and 16:00, so on day 11 at 00:00 (the payment of that moment is not used).
    assert opened == T0 + DAY * 11 and closed == T0 + DAY * 21
    worse = f.copy()
    worse[worse.index >= T0 + DAY * 11] = -0.01
    assert pd.Timestamp(go(flat, worse, rules).events[0]["time"]) == opened             # the future changes nothing before it


def test_rules_are_checked():
    for bad in ({"leverage": 30}, {"leverage": 20, "maintenance": 0.05}, {"refill": 1}, {"mode": "signal", "enter": 0.0, "leave": 0.1}, {"lookback": 0}):
        with pytest.raises(ValueError):
            TwoLegRules(**bad)


def test_report_adds_up():
    rng = np.random.default_rng(4)
    price = 100 * np.exp(np.cumsum(rng.normal(0, 0.004, 24 * 400)))
    f, rules = rates(0.0001, 400), TwoLegRules()
    r = go(price, f, rules, spot_cost=0.001, perp_cost=0.0005)
    out = report(rules, r, "BTCUSDT", f, 9000, 0.001, 0.0005)
    assert out["metrics"]["net_pnl"] == pytest.approx(sum(out["parts"].values()))
    assert out["metrics"]["days"] == 400 and sum(y["days"] for y in out["years"]) == 400
    assert out["metrics"]["funding_yearly_pct"] == pytest.approx(0.0001 * 3 * 365 * 100)
    assert out["fingerprint"] == report(rules, go(price, f, rules, spot_cost=0.001, perp_cost=0.0005), "BTCUSDT", f, 9000, 0.001, 0.0005)["fingerprint"]


# ---- data ------------------------------------------------------------------------------------
def zipped(rows: str) -> bytes:
    out = io.BytesIO()
    with zipfile.ZipFile(out, "w") as z:
        z.writestr("x.csv", rows)
    return out.getvalue()


def test_spot_times_in_milliseconds_and_microseconds():
    ms, us = spot_frame(b"1704067200000,1,3,0.5,2,9,0,0,0,0,0,0\n"), spot_frame(b"1735689600000000,1,3,0.5,2,9,0,0,0,0,0,0\n")
    assert ms.index[0] == pd.Timestamp("2024-01-01", tz="UTC") and us.index[0] == pd.Timestamp("2025-01-01", tz="UTC")
    assert us.iloc[0].tolist() == [1, 3, 2]


class Archive:
    """Spot files up to `last`; the file of the month before is not out yet."""
    def __init__(self, last):
        self.last, self.files, self.asked = last, {}, []

    def __call__(self, url):
        self.asked.append(url)
        name = url.rsplit("/", 1)[-1]
        if name.endswith(".CHECKSUM"):
            return (hashlib.sha256(self.files[name[:-9]]).hexdigest() + "  x").encode()
        if "NOSPOT" in name:
            return None
        part = name.split("-1h-")[1][:-4]
        first = pd.Timestamp(part if len(part) == 10 else part + "-01", tz="UTC")
        n = 24 if len(part) == 10 else first.days_in_month * 24
        if first + HOUR * n > self.last + DAY or part == "2026-03":
            return None
        rows = "".join(f"{int((first + HOUR * k).timestamp() * 1e6)},100,101,99,100,5,0,0,0,0,0,0\n" for k in range(n))
        self.files[name] = zipped(rows)
        return self.files[name]


def futures(url, params):
    start, end = (pd.Timestamp(params[k], unit="ms", tz="UTC") for k in ("startTime", "endTime"))
    if url.endswith("fundingRate"):
        return [{"fundingTime": int(t.timestamp() * 1000), "fundingRate": "0.0001"} for t in pd.date_range(start.ceil("8h"), end, freq="8h")][:1000], {}
    return [[int(t.timestamp() * 1000), "100", "101", "99", "100", "1", 0, "1", 0, "0", "0", "0"] for t in pd.date_range(start.ceil("h"), end, freq="h")][:1000], {}


def test_loading_falls_back_to_daily_files_and_runs(tmp_path, monkeypatch):
    monkeypatch.setattr(binance_http, "_paused_until", 0.0)
    clock = lambda: datetime(2026, 4, 4, 1, 30, tzinfo=timezone.utc)                    # 3 April is not published yet
    store, archive = HistoryStore(tmp_path / "h"), Archive(pd.Timestamp("2026-04-02", tz="UTC"))
    ranking = RankingData(store, futures, clock, {"from": "2024-01-01", "as_of": "2030-01-01", "months": {}})
    app = create_app(public_access=False, record_gamma=False, ranking_data=ranking, two_leg_data=TwoLegData(store, ranking, bytes_getter=archive, clock=clock))
    c = TestClient(app)
    body = {"symbol": "BTC", "days": 90}
    assert c.post("/api/two-legs", json=body).status_code >= 400
    seen = set()
    for _ in range(40):
        state = c.post("/api/two-legs/step", json=body).json()
        seen.add(state["stage"])
        if state["ready"]:
            break
    assert state["ready"]
    out = c.post("/api/two-legs", json=body).json()
    assert out["window"]["end"].startswith("2026-04-03T00") and out["window"]["start"].startswith("2026-01-04")
    assert any("monthly/klines/BTCUSDT/1h/BTCUSDT-1h-2026-03.zip" in u for u in archive.asked) and any("BTCUSDT-1h-2026-03-31.zip" in u for u in archive.asked)
    assert out["metrics"]["funding_yearly_pct"] == pytest.approx(10.95, rel=0.02) and out["metrics"]["liquidations"] == 0
    n = len(archive.asked)
    assert c.post("/api/two-legs/step", json=body).json()["ready"] and len(archive.asked) == n
    data = app.state.two_leg_data
    with pytest.raises(InvalidRequest, match="no spot market"):
        while not data.step("NOSPOTUSDT", 7, 90)["ready"]:
            pass
    assert c.post("/api/two-legs", json={**body, "symbol": "ES"}).status_code == 400
