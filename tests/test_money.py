"""Money, mood and attention (D-153 to D-155): when each figure may be used, and what the measures make of it."""
from __future__ import annotations

import datetime as dt

import numpy as np
import pandas as pd
import pytest

from tradinglab.altdata import money
from tradinglab.altdata.service import attach_money
from tradinglab.builder.indicators import CATALOGUE, Data, compute
from tradinglab.builder.spec import empty_definition, uses_money
from tradinglab.data.errors import DataLimitExceeded, InvalidRequest, ProviderError

UTC = dt.timezone.utc


def at(text: str) -> pd.Timestamp:
    return pd.Timestamp(text, tz="UTC")


def getter(url: str, who: str):
    if "soma" in url:
        return {"soma": {"summary": [{"asOfDate": d, "total": str(v)} for d, v in (("2025-11-19", 6.5e12), ("2025-11-26", 6.4e12))]}}
    if "fiscaldata" in url:
        return {"data": [{"record_date": "2025-11-19", "open_today_bal": "900000"}, {"record_date": "2025-11-20", "open_today_bal": "null"},
                         {"record_date": "2025-11-26", "open_today_bal": "800000"}]}
    if "reverserepo" in url:
        return {"repo": {"operations": [{"operationDate": "2025-11-19", "totalAmtAccepted": 4e9}, {"operationDate": "2025-11-19", "totalAmtAccepted": 1e9},
                                        {"operationDate": "2025-11-26", "totalAmtAccepted": 2e9}]}}
    raise AssertionError(url)


def test_liquidity_is_stamped_late_and_netted():
    out = money.liquidity(getter, today=dt.date(2025, 12, 5))
    assert money.business_days_after(dt.date(2025, 11, 19), 3) == dt.datetime(2025, 11, 24, tzinfo=UTC), "Wednesday: the figure is used from Monday"
    assert money.business_days_after(dt.date(2025, 11, 26), 3) == dt.datetime(2025, 12, 2, tzinfo=UTC), "Thanksgiving is not a business day"
    assert out.index[0] == at("2025-11-24"), "a row only once all three figures are there"
    assert out.loc[at("2025-11-24")].to_dict() == pytest.approx({"soma": 6500.0, "tga": 900.0, "rrp": 5.0, "net": 5595.0})
    assert out.loc[at("2025-11-27")].to_dict() == pytest.approx({"soma": 6500.0, "tga": 900.0, "rrp": 2.0, "net": 5598.0}), "the reverse repo of a day is used the next day"
    assert out.loc[at("2025-12-02")].to_dict() == pytest.approx({"soma": 6400.0, "tga": 800.0, "rrp": 2.0, "net": 5598.0})


def test_fear_and_attention_wait_before_they_are_used():
    stamp = int(at("2026-03-02").timestamp())
    fear = money.fear(lambda url, who: {"data": [{"value": "20", "timestamp": str(stamp)}]})
    assert fear.index[0] == at("2026-03-02 06:00") and fear.iloc[0, 0] == 20

    asked = []

    def wiki(url, who):
        asked.append(url)
        if "Ripple" in url:
            return {"items": [{"timestamp": "2026030100", "views": 5}]}
        return {"items": [{"timestamp": "2026030100", "views": 100}, {"timestamp": "2026030200", "views": 120}]}

    views = money.attention("xrp", wiki, today=dt.date(2026, 3, 4))
    assert len(asked) == 2 and "XRP_Ledger" in asked[0], "a renamed article is asked under both names"
    assert list(views.index) == [at("2026-03-03"), at("2026-03-04")] and list(views.views) == [105, 120]
    with pytest.raises(InvalidRequest, match="BTC, ETH"):
        money.attention("PEPE", wiki)
    with pytest.raises(ProviderError):
        money.attention("BTC", lambda url, who: None)


def test_a_refused_request_is_named(monkeypatch):
    import urllib.error

    def refuse(*a, **k):
        raise urllib.error.HTTPError("u", 429, "slow down", {}, None)

    monkeypatch.setattr(money.urllib.request, "urlopen", refuse)
    with pytest.raises(DataLimitExceeded, match="pause"):
        money._get("https://example.com/x", "Wikipedia")


def bars(n: int, freq: str = "1D", start: str = "2026-01-01") -> pd.DataFrame:
    index = pd.date_range(start, periods=n, freq=freq, tz="UTC").as_unit("ns")
    return pd.DataFrame({"open": 1.0, "high": 1.0, "low": 1.0, "close": 1.0, "volume": 1.0}, index=index)


def data(frame: pd.DataFrame, **columns) -> Data:
    return Data(frame.index, *(frame[c].to_numpy() for c in ("open", "high", "low", "close", "volume")), money=columns)


def test_a_candle_only_sees_what_could_be_used_before_it_closed():
    frame = pd.DataFrame({"fear": [10.0, 80.0]}, index=pd.DatetimeIndex([at("2026-01-02 06:00"), at("2026-01-03 00:00")]).as_unit("ns"))
    out = attach_money(bars(6), "1d", "fear", frame)["money:fear"].to_numpy()
    assert np.isnan(out[0]), "nothing before the first figure"
    assert out[1] == 10, "usable at 06:00, before the candle of the 2nd closed"
    assert out[2] == 80 and out[3] == 80 and out[4] == 80 and np.isnan(out[5]), "and after three days the value says nothing any more"


def test_the_changes_look_back_in_days_not_candles():
    frame = bars(8 * 24, "1h")
    net = 100.0 + np.arange(len(frame))                              # one billion more each hour
    out = compute("liq_net_change", data(frame, net=net), {"days": 2})["value"]
    assert np.isnan(out[47]) and out[48] == pytest.approx((148 / 100 - 1) * 100)
    tga = compute("liq_tga_change", data(frame, tga=net), {"days": 1})["value"]
    assert tga[24] == 24 and np.isnan(tga[23])
    with pytest.raises(ValueError, match="not loaded"):
        compute("fear_greed", data(frame), {})


def test_attention_compares_a_week_with_the_weeks_before():
    frame = bars(60)
    views = np.full(60, 100.0)
    views[-7:] = 200.0
    out = compute("wiki_attention", data(frame, **{"wiki:BTC": views}), {"market": "BTC", "days": 30})["value"]
    assert np.isnan(out[29]) and out[30] == pytest.approx(0.0), "no verdict before there are 30 days"
    assert out[-1] == pytest.approx((200 / ((23 * 100 + 7 * 200) / 30) - 1) * 100)


def test_a_definition_says_which_figures_it_needs():
    defn = empty_definition()
    defn["long_entry"]["rules"] = [
        {"left": {"kind": "indicator", "id": "wiki_attention", "output": "value", "params": {"market": "ETH"}}, "op": "gt", "right": {"kind": "value", "value": 50}},
        {"left": {"kind": "indicator", "id": "liq_rrp", "output": "value", "params": {}}, "op": "lt", "right": {"kind": "indicator", "id": "fear_greed", "output": "value", "params": {}}}]
    assert uses_money(defn) == {"wiki:ETH", "liquidity", "fear"}
    assert {CATALOGUE[i].money for i in ("liq_net_change", "fear_greed_change", "wiki_attention")} == {"liquidity", "fear", "wiki"}


@pytest.mark.parametrize("ind_id", ["liq_net_change", "liq_tga_change", "fear_greed_change", "wiki_attention"])
def test_the_measures_over_days_never_look_ahead(ind_id):
    rng = np.random.default_rng(4)
    frame = bars(2000, "1h")
    values = {k: 100 + np.cumsum(rng.normal(0, 1, 2000)) for k in ("net", "tga", "fear", "wiki:BTC")}
    later = {k: np.concatenate([v[:1500], v[1500:] * 3]) for k, v in values.items()}
    params = {"days": 14}
    full = compute(ind_id, data(frame, **values), params)["value"]
    assert np.isfinite(full[1000:1500]).all(), "the check needs real values"
    np.testing.assert_allclose(full[:1500], compute(ind_id, data(frame.iloc[:1500], **{k: v[:1500] for k, v in values.items()}), params)["value"], equal_nan=True)
    np.testing.assert_allclose(full[:1500], compute(ind_id, data(frame, **later), params)["value"][:1500], equal_nan=True)


def test_a_rule_about_the_mood_runs_through_the_app(monkeypatch):
    from tradinglab.altdata.service import AltDataService
    from tradinglab.api import research_routes

    frame = pd.DataFrame({"fear": [10.0, 90.0]}, index=pd.DatetimeIndex([at("2026-01-01 06:00"), at("2099-01-01")]).as_unit("ns"))
    monkeypatch.setattr(AltDataService, "money", lambda self, key: frame)
    assert research_routes.money is money
    state = __import__("types").SimpleNamespace(alt_service=AltDataService.__new__(AltDataService))
    data, out = __import__("tradinglab.api.backtest_routes", fromlist=["with_money"]).with_money(
        state, __import__("types").SimpleNamespace(warnings=[]), bars(6), "1d", {"fear"})
    assert out["money:fear"].iloc[1] == 10 and "candles there is no fear and greed value" in data.warnings[0]
