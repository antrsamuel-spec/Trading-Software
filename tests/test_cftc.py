"""CFTC positions (D-151): a report may only be used from the moment it was public."""
from datetime import date, datetime, timedelta, timezone

import numpy as np
import pandas as pd
import pytest

from tradinglab.altdata import cftc
from tradinglab.altdata.service import attach_cot
from tradinglab.data.errors import InvalidRequest


def day(d):
    return cftc.published(date.fromisoformat(d))


@pytest.mark.parametrize("report,public", [
    ("2026-03-10", "2026-03-13 19:30"),   # an ordinary Tuesday: Friday, 15:30 New York (summer time)
    ("2026-02-10", "2026-02-13 20:30"),   # in winter
    ("2026-12-14", "2026-12-16 20:30"),   # Monday report: Wednesday
    ("2026-12-16", "2026-12-18 20:30"),   # Wednesday report: Friday
    ("2026-11-24", "2026-12-01 20:30"),   # Thanksgiving: later than the real Monday, never earlier
    ("2025-09-30", "2025-11-19 20:30"),   # held back by the government shutdown
    ("2025-12-23", "2025-12-29 20:30"),
    ("2023-01-31", "2023-02-24 20:30"),   # held back after a software failure
    ("2025-11-11", "2025-12-12 20:30"),   # not in the list, but of the shutdown weeks: with the next listed one
])
def test_when_a_report_became_public(report, public):
    assert day(report).strftime("%Y-%m-%d %H:%M") == public


def test_never_before_the_published_schedule_of_2027():
    """The CFTC's release days for 2027 (read 27 December 2026): no report may be used before the day it is due."""
    schedule = """01-04 01-06 01-08 01-13 01-15 01-20 01-22 01-27 01-29 02-03 02-05 02-10 02-12 02-17 02-19 02-24 02-26 03-03 03-05
    03-10 03-12 03-17 03-19 03-24 03-26 03-31 04-02 04-07 04-09 04-14 04-16 04-21 04-23 04-28 04-30 05-05 05-07 05-12 05-14 05-19 05-21
    05-26 05-28 06-02 06-04 06-09 06-11 06-16 06-21 06-23 06-25 06-30 07-02 07-07 07-09 07-14 07-16 07-21 07-23 07-28 07-30 08-04 08-06
    08-11 08-13 08-18 08-20 08-25 08-27 09-01 09-03 09-08 09-10 09-15 09-17 09-22 09-24 09-29 10-01 10-06 10-08 10-13 10-15 10-20 10-22
    10-27 10-29 11-03 11-05 11-10 11-15 11-17 11-19 11-24 11-29 12-01 12-03 12-08 12-10 12-15 12-17 12-22 12-27 12-29""".split()
    days = [date.fromisoformat(f"2027-{d}") for d in schedule]
    report = date(2027, 1, 4)
    while report <= date(2027, 12, 20):
        if report.weekday() in (0, 2):
            due = next(d for d in days if d >= report + timedelta(days=2))
            assert cftc.published(report).date() >= due, report
            assert (cftc.published(report).date() - report).days <= 8, report
        report += timedelta(days=1)


def rows(n=60):
    out = []
    for k in range(n):
        report = date(2025, 12, 30) + timedelta(weeks=k - n + 1)
        out.append({"report_date_as_yyyy_mm_dd": f"{report}T00:00:00.000", "open_interest_all": "1000",
                    "lev_money_positions_long": str(100 + 5 * k), "lev_money_positions_short": "300",
                    "asset_mgr_positions_long": "200", "asset_mgr_positions_short": "100", "dealer_positions_long_all": "50",
                    "dealer_positions_short_all": "50", "nonrept_positions_long_all": "10", "nonrept_positions_short_all": "0"})
    return out


def test_the_table_is_net_percent_in_order_of_publication():
    frame = cftc.table(rows(), "financial")
    assert frame.index.is_monotonic_increasing and frame["report"].is_monotonic_increasing
    assert (frame.index > frame["report"]).all()
    assert frame["spec"].iloc[-1] == pytest.approx(100 * (100 + 5 * 59 - 300) / 1000)
    assert frame["spec_chg"].iloc[-1] == pytest.approx(0.5) and frame["inst"].iloc[-1] == pytest.approx(10)
    assert frame["spec_z"].iloc[-1] > 1.5 and np.isnan(frame["spec_z"].iloc[0])
    assert cftc.table([{**rows(1)[0], "report_date_as_yyyy_mm_dd": "2022-12-27T00:00:00.000"}], "financial").empty


def test_a_candle_sees_a_report_only_after_it_was_public_and_only_while_it_is_young():
    frame = cftc.table(rows(), "financial")
    public = frame.index[-1]
    hours = pd.date_range(public - pd.Timedelta(hours=3), periods=6, freq="1h")
    bars = pd.DataFrame({"close": 1.0}, index=hours.floor("1h"))
    out = attach_cot(bars, "1h", "BTC", frame)
    seen = out["cot:BTC:spec"].to_numpy()
    closes = out.index + pd.Timedelta(hours=1)
    np.testing.assert_allclose(seen[closes <= public], frame["spec"].iloc[-2])
    np.testing.assert_allclose(seen[closes > public], frame["spec"].iloc[-1])
    late = attach_cot(pd.DataFrame({"close": 1.0}, index=[public + pd.Timedelta(days=20)]), "1h", "BTC", frame)
    assert np.isnan(late["cot:BTC:spec"].iloc[0])


def test_only_known_markets():
    with pytest.raises(InvalidRequest, match="offered for BTC"):
        cftc.market("DOGE")


def test_the_request_asks_the_right_report(monkeypatch):
    asked = []
    cftc.load("XAU", getter=lambda url: asked.append(url) or [])
    assert "72hh-3qpy.json" in asked[0] and "088691" in asked[0] and "2023-01-01" in asked[0]


def test_spot_candles_come_in_the_contracts_units():
    from tradinglab.altdata import spot
    assert spot.spot_symbol("BTCUSDT") == ("BTCUSDT", 1.0)
    assert spot.spot_symbol("1000PEPEUSDT") == ("PEPEUSDT", 1000.0) and spot.spot_symbol("1MBABYDOGEUSDT") == ("BABYDOGEUSDT", 1_000_000.0)
    start = pd.Timestamp("2026-01-01", tz="UTC")
    candle = [int(start.timestamp() * 1000), "1", "1", "1", "0.000004", "5000", 0, "0", 1, "2000", "0", "0"]
    asked = []
    out = spot.load("1000PEPEUSDT", "1h", start, start + pd.Timedelta(hours=5), getter=lambda url: asked.append(url) or [candle])
    assert "symbol=PEPEUSDT" in asked[0] and len(asked) == 1
    assert out.iloc[0].to_dict() == pytest.approx({"close": 0.004, "volume": 5.0, "buy": 2.0}) and out.index[0] == start


def test_a_market_without_spot_is_recognised_when_its_answer_cannot_be_read():
    from tradinglab.altdata import spot
    from tradinglab.data.errors import InvalidRequest, ProviderError
    start, end = pd.Timestamp("2026-01-01", tz="UTC"), pd.Timestamp("2026-01-02", tz="UTC")

    def browser(url):                       # in a web page the refusal arrives as a failed connection
        if "ticker" in url:
            return [{"symbol": "BTCUSDT"}]
        raise ProviderError("could not be reached")

    with pytest.raises(InvalidRequest, match="no spot market"):
        spot.load("TSLAUSDT", "1h", start, end, getter=browser)
    with pytest.raises(ProviderError):      # a market that exists: the connection is the problem
        spot.load("BTCUSDT", "1h", start, end, getter=browser)

    def offline(url):
        raise ProviderError("could not be reached")

    with pytest.raises(ProviderError):      # without the list nothing is claimed
        spot.load("TSLAUSDT", "1h", start, end, getter=offline)
