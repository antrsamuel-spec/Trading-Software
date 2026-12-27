"""Ranking backtest and the add-only local history behind it (D-135)."""
from datetime import datetime, timezone

import numpy as np
import pandas as pd
import pytest
from fastapi.testclient import TestClient

from tradinglab.api.app import create_app
from tradinglab.backtest.ranking import DAY, RankingRules, members, rebalance_days, report, run_ranking, scores, target_weights
from tradinglab.backtest.ranking_data import RankingData
from tradinglab.data import binance_http
from tradinglab.data.history import HistoryStore, missing_spans

T0 = pd.Timestamp("2025-01-06", tz="UTC")     # a Monday


def ts(text: str) -> pd.Timestamp:
    return pd.Timestamp(text, tz="UTC")


def market(n_days=260, coins=12, seed=3):
    """Random coins: opens equal the close of the day before, so a trade at the open has no free jump."""
    rng, days = np.random.default_rng(seed), pd.date_range(T0 - DAY * 120, periods=n_days, freq="D")
    moves = rng.normal(0, 0.03, (n_days, coins))
    close = pd.DataFrame(100 * np.exp(np.cumsum(moves, axis=0)), index=days, columns=[f"C{i:02d}USDT" for i in range(coins)])
    opens = close.shift(1).fillna(100.0)
    dollars = pd.DataFrame(np.tile(np.arange(coins, 0, -1) * 1e6, (n_days, 1)), index=days, columns=close.columns)
    return opens, close, dollars


def rules(**kw):
    return RankingRules(**{"universe": 10, "picks": 3, **kw})


# ---- the rules -------------------------------------------------------------------------------
def test_members_are_the_largest_coins_known_at_that_time():
    opens, close, dollars = market()
    assert members(close, dollars, T0, 3) == ["C00USDT", "C01USDT", "C02USDT"]
    later = dollars.copy()
    later.loc[T0:, "C11USDT"] = 1e12                      # grows only from the trading day on: must not be known yet
    assert members(close, later, T0, 3) == ["C00USDT", "C01USDT", "C02USDT"]
    assert members(close, later, T0 + DAY, 3)[0] == "C11USDT"
    young = close.copy()
    young.loc[:T0 - DAY * 60, "C00USDT"] = np.nan         # 59 days old: not enough history
    assert "C00USDT" not in members(young, dollars, T0, 3)


def test_nothing_after_the_trading_moment_changes_a_decision():
    opens, close, dollars = market()
    funding = {s: pd.Series(np.linspace(-1e-3, 1e-3, 780) * (i - 6), index=pd.date_range(close.index[0], periods=780, freq="8h"))
               for i, s in enumerate(close.columns)}
    day = T0 + DAY * 30
    for score in ("return", "funding", "volatility"):
        r = rules(score=score, weighting="inverse_vol")
        picks = target_weights(r, scores(r, close, funding, list(close.columns), day), close, day)
        c2, f2 = close.copy(), {s: f.copy() for s, f in funding.items()}
        c2.loc[day:] = c2.loc[day:] ** -1                 # the future turned upside down
        for f in f2.values():
            f[f.index >= day] *= -50
        again = target_weights(r, scores(r, c2, f2, list(close.columns), day), c2, day)
        pd.testing.assert_series_equal(picks, again)


def test_rebalancing_days_do_not_depend_on_the_window():
    a, b = rebalance_days(T0, T0 + DAY * 100, 7), rebalance_days(T0 + DAY * 10, T0 + DAY * 100, 7)
    assert a[0] == T0 and all(d.day_of_week == 0 for d in a) and b == a[2:]


def test_weights_and_direction():
    score = pd.Series({"A": 0.3, "B": 0.1, "C": -0.1, "D": -0.4})
    r = RankingRules(universe=5, picks=2)
    assert target_weights(r, score, pd.DataFrame(), T0).to_dict() == {"A": 0.25, "B": 0.25, "C": -0.25, "D": -0.25}
    low = RankingRules(universe=5, picks=1, reverse=True)
    assert target_weights(low, score, pd.DataFrame(), T0).to_dict() == {"D": 0.5, "A": -0.5}
    assert target_weights(RankingRules(universe=5, picks=1, side="long"), score, pd.DataFrame(), T0).to_dict() == {"A": 1.0}
    assert target_weights(RankingRules(universe=8, picks=3), score, pd.DataFrame(), T0).empty      # too few coins
    for bad in ({"picks": 20}, {"lookback": 1}, {"skip": 30}, {"hold": 0}, {"universe": 60}):
        with pytest.raises(ValueError):
            rules(**bad)


# ---- the money -------------------------------------------------------------------------------
def test_profit_by_hand_with_costs_and_funding():
    days = pd.date_range(T0 - DAY * 100, periods=108, freq="D")
    close = pd.DataFrame({f"{c}USDT": 100.0 for c in "ABCDE"}, index=days)
    close.loc[T0 - DAY * 5:, "AUSDT"] = 110.0              # the strongest before the trade
    close.loc[T0 - DAY * 5:, "BUSDT"] = 90.0               # the weakest
    opens = close.shift(1).bfill()
    opens.loc[T0 + DAY * 3:, "AUSDT"] = close.loc[T0 + DAY * 3:, "AUSDT"] = 121.0      # +10 % while held
    opens.loc[T0 + DAY * 3:, "BUSDT"] = close.loc[T0 + DAY * 3:, "BUSDT"] = 99.0       # +10 % against the short
    dollars = close * 1e6
    rate = pd.Series([0.001, 0.002, 0.004], index=[T0, T0 + pd.Timedelta(hours=8), T0 + DAY])
    end = T0 + DAY * 6                                     # one holding period of 7 days
    r = RankingRules(universe=5, picks=1, lookback=21)
    out = run_ranking(r, opens, close, dollars, {"AUSDT": rate}, T0, end, capital=1000.0, cost=0.001)
    # 500 long A at 110, 500 short B at 90. The payment at T0 00:00 falls on whoever held before: not us.
    assert [t["long"] + t["short"] for t in out.trades] == [["AUSDT", "BUSDT"]]
    assert out.parts["long"].sum() == pytest.approx(50.0) and out.parts["short"].sum() == pytest.approx(-50.0)
    assert out.parts["funding"].sum() == pytest.approx(-500 * 0.006)
    assert out.parts["costs"].sum() == pytest.approx(-0.001 * (500 + 500 + 550 + 550))     # opening and closing
    assert out.equity.iloc[-1] == pytest.approx(1000 + out.parts.to_numpy().sum())
    assert out.by_coin.sum() == pytest.approx(out.parts.to_numpy().sum())


def test_a_delisted_coin_is_sold_at_its_last_price_and_stays_in_the_test():
    opens, close, dollars = market()
    gone = T0 + DAY * 10
    for f in (opens, close, dollars):
        f.loc[gone:, "C00USDT"] = np.nan
    close.loc[gone - DAY, "C00USDT"] *= 0.1                # collapses on its last day
    for f in (opens, close):
        f.loc[T0 + DAY * 2:gone - DAY * 2, "C00USDT"] *= 3  # certainly among the strongest when it is ranked on day 7
    r = rules(side="long", picks=5)
    out = run_ranking(r, opens, close, dollars, {}, T0 + DAY * 7, T0 + DAY * 60, cost=0.0)
    assert "C00USDT" in out.trades[0]["long"]
    assert out.delisted == ["C00USDT"] and out.by_coin["C00USDT"] < -0.5 * 20_000
    held = [t for t in out.trades if t["day"] >= gone]
    assert held and all("C00USDT" not in t["long"] for t in held)


def test_random_coins_give_no_edge_and_costs_only_take():
    opens, close, dollars = market(n_days=1500, coins=20, seed=11)
    end = close.index[-1]
    free = run_ranking(rules(universe=20, picks=5), opens, close, dollars, {}, T0, end, cost=0.0)
    paid = run_ranking(rules(universe=20, picks=5), opens, close, dollars, {}, T0, end, cost=0.001)
    data = report(rules(), free, 100_000, 0.0)
    assert abs(data["metrics"]["t"]) < 2.5
    assert paid.equity.iloc[-1] < free.equity.iloc[-1]
    assert data["fingerprint"] == report(rules(), run_ranking(rules(universe=20, picks=5), opens, close, dollars, {}, T0, end, cost=0.0), 100_000, 0.0)["fingerprint"]
    assert sum(y["days"] for y in data["years"]) == data["metrics"]["days"] and len(data["halves"]) == 2


def test_a_real_edge_is_found():
    """Positive control: coins with steady trends must make a momentum ranking earn money."""
    opens, close, dollars = market(n_days=500, coins=12, seed=5)
    drift = np.linspace(0.01, -0.01, 12)
    trend = np.exp(np.outer(np.arange(500), drift))
    close, opens = close * trend, (close * trend).shift(1).bfill()
    out = report(rules(), run_ranking(rules(), opens, close, dollars, {}, T0, close.index[-1]), 100_000, 0.0007)
    assert out["metrics"]["t"] > 3 and out["parts"]["long"] > 0 and out["parts"]["short"] > 0


# ---- history and loading ---------------------------------------------------------------------
def test_history_adds_and_never_overwrites(tmp_path):
    store = HistoryStore(tmp_path)
    index = pd.DatetimeIndex([T0, T0 + DAY])
    store.add("funding", "BTCUSDT", pd.DataFrame({"rate": [1.0, 2.0]}, index=index), (T0, T0 + DAY * 2))
    store.add("funding", "BTCUSDT", pd.DataFrame({"rate": [2.5, 3.0]}, index=index + DAY), (T0 + DAY, T0 + DAY * 3))
    again = HistoryStore(tmp_path).read("funding", "BTCUSDT")           # from disk
    assert again.frame["rate"].tolist() == [1.0, 2.0, 3.0] and again.conflicts == 1
    assert again.covered == [(T0, T0 + DAY * 3)]
    assert missing_spans(again.covered, T0 - DAY, T0 + DAY * 5) == [(T0 - DAY, T0), (T0 + DAY * 3, T0 + DAY * 5)]
    # Asked for and empty is remembered as well; the period in between stays open.
    store.add("funding", "BTCUSDT", pd.DataFrame(), (T0 + DAY * 8, T0 + DAY * 9))
    assert HistoryStore(tmp_path).missing("funding", "BTCUSDT", T0, T0 + DAY * 9) == [(T0 + DAY * 3, T0 + DAY * 8)]
    store.path("funding", "BTCUSDT").write_bytes(b"damaged")
    with pytest.raises(OSError, match="cannot be read"):
        HistoryStore(tmp_path).add("funding", "BTCUSDT", pd.DataFrame(), None)


class FakeBinance:
    def __init__(self, coins):
        self.coins, self.calls = coins, []

    def __call__(self, url, params):
        self.calls.append(url.rsplit("/", 1)[-1])
        if url.endswith("24hr"):
            return [{"symbol": "NEWUSDT", "quoteVolume": "9e9"}], {}
        start, end = pd.Timestamp(params["startTime"], unit="ms", tz="UTC"), pd.Timestamp(params["endTime"], unit="ms", tz="UTC")
        k = self.coins.index(params["symbol"]) if params["symbol"] in self.coins else 99
        if url.endswith("klines"):
            days = [d for d in pd.date_range(start.ceil("D"), end, freq="D") if d >= ts("2024-01-01")][:params["limit"]]
            rows = []
            for d in days:
                n = (d - ts("2024-01-01")).days
                price = 100 * np.exp(0.002 * (k - 3) * n)
                rows.append([int(d.timestamp() * 1000), str(price), "0", "0", str(price * np.exp(0.002 * (k - 3))), "0", 0, str(1e6 * (k + 1)), 0, "0", "0", "0"])
            return rows, {}
        times = pd.date_range(start.ceil("8h"), end, freq="8h")[:params["limit"]]
        return [{"fundingTime": int(t.timestamp() * 1000) + 3, "fundingRate": "0.0001"} for t in times], {}


def client(tmp_path, fake, clock):
    universe = {"from": "2024-01-01", "as_of": "2025-06-30", "not_coins": [], "months": {f"{y}-{m:02d}": fake.coins for y in (2024, 2025) for m in range(1, 13)}}
    data = RankingData(HistoryStore(tmp_path / "history"), fake, lambda: clock, universe)
    app = create_app(public_access=False, record_gamma=False, ranking_data=data)
    return TestClient(app), data


def test_loading_in_steps_then_running(tmp_path, monkeypatch):
    monkeypatch.setattr(binance_http, "_paused_until", 0.0)
    monkeypatch.setattr(binance_http, "_refused_until", 0.0)
    fake = FakeBinance([f"{c}USDT" for c in "ABCDEFGH"])
    c, data = client(tmp_path, fake, datetime(2025, 6, 20, 12, tzinfo=timezone.utc))
    body = {"universe": 8, "picks": 2, "days": 120, "lookback": 21}
    early = c.post("/api/ranking", json=body)
    assert early.status_code >= 400 and "not complete" in early.json()["message"]
    clock = iter(range(10_000))
    data._timer = lambda: next(clock)                      # every look at the clock is a second later: one request per step
    states = [c.post("/api/ranking/step", json=body).json()]
    while not states[-1]["ready"]:
        states.append(c.post("/api/ranking/step", json=body).json())
        assert len(states) < 60
    assert {s["stage"] for s in states} == {"candles", "funding"} and len(states) > 8
    out = c.post("/api/ranking", json=body).json()
    assert out["metrics"]["days"] == 120 and out["window"]["end"].startswith("2025-06-20")
    assert out["rebalancings"][-1]["long"] == ["GUSDT", "HUSDT"][::-1] and sorted(out["rebalancings"][-1]["short"]) == ["AUSDT", "BUSDT"]
    assert out["parts"]["long"] > 0 and out["parts"]["funding"] == pytest.approx(0, abs=200)
    assert any("Only 120 days" in w for w in out["warnings"])
    n = len(fake.calls)
    assert c.post("/api/ranking/step", json=body).json()["ready"] and len(fake.calls) == n      # nothing is asked twice
    assert c.post("/api/ranking", json=body).json()["fingerprint"] == out["fingerprint"]
    bad = c.post("/api/ranking", json={**body, "picks": 5})
    assert bad.status_code == 400 and "half" in bad.json()["message"]


def test_newest_coins_are_added_after_the_list_ends(tmp_path):
    fake = FakeBinance(["AUSDT", "BUSDT"])
    _, data = client(tmp_path, fake, datetime(2025, 8, 5, 12, tzinfo=timezone.utc))
    assert data.candidates(ts("2025-06-01"), ts("2025-08-04")) == ["AUSDT", "BUSDT", "NEWUSDT"]
    data._recent, data.other_markets = None, lambda: {"NEWUSDT"}        # a contract on a stock is not a coin (D-145)
    assert data.candidates(ts("2025-06-01"), ts("2025-08-04")) == ["AUSDT", "BUSDT"]
    assert data.last_day() == ts("2025-08-04")


def test_funding_requests_stay_under_the_limit(tmp_path):
    data = RankingData(HistoryStore(tmp_path), None, timer=lambda: 1000.0, universe={})
    data._funding_calls.extend([900.0] * 450)
    assert data._wait() == pytest.approx(201.0)
    data._timer = lambda: 1201.0
    assert data._wait() == 0.0


def test_the_list_of_coins_is_plausible():
    data = RankingData(HistoryStore("unused"))
    months = data.universe["months"]
    assert len(months) >= 73 and all("BTCUSDT" in m and 50 <= len(m) <= 150 for m in months.values())
    assert "LUNAUSDT" in months["2022-04"] and "LUNAUSDT" not in months["2022-12"]             # delisted after its collapse
    assert not set(data.universe["not_coins"]) & set().union(*months.values())
