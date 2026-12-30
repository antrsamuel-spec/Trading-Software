"""Dated futures of crypto coins (D-196): listed next to the perpetuals, with their end date and without funding."""
from datetime import date

import pandas as pd

from tradinglab.api.app import describe_symbol
from tradinglab.api.backtest_routes import with_payments
from tradinglab.browser import exchange_contracts
from tradinglab.contracts import load_contracts

CURATED = {k: v for k, v in load_contracts().items() if "binance" in v.sources}
FILTERS = [{"filterType": "PRICE_FILTER", "tickSize": "0.10"}, {"filterType": "LOT_SIZE", "stepSize": "0.001"}]


def listing(symbol, base, contract, delivery=4133404800000, quote="USDT", underlying="COIN"):
    return {"symbol": symbol, "baseAsset": base, "quoteAsset": quote, "contractType": contract, "status": "TRADING",
            "underlyingType": underlying, "onboardDate": 1_700_000_000_000, "deliveryDate": delivery, "filters": FILTERS}


def contracts():
    info = {"symbols": [
        listing("BTCUSDT_261225", "BTC", "CURRENT_QUARTER", delivery=1_798_185_600_000),
        listing("BTCUSDT", "BTC", "PERPETUAL"),
        listing("ETHUSDT_270326", "ETH", "NEXT_QUARTER", delivery=1_806_048_000_000),
        listing("BTCUSD_261225", "BTC", "CURRENT_QUARTER", quote="USD"),       # another quote: not taken
    ]}
    return exchange_contracts(info, {"BTCUSDT_261225": 90_000.0}, CURATED)


def test_dated_futures_are_listed_after_the_perpetuals():
    got = contracts()
    assert list(got) == ["BTC", "BTC_261225", "ETH_270326", "ETH"]   # ETH: curated, kept although the list lacks it
    spec = got["BTC_261225"]
    assert (spec.binance_symbol, spec.expires, spec.base_asset) == ("BTCUSDT_261225", date(2026, 12, 25), "BTC")
    assert spec.positioning_source is None and spec.options_source is None
    assert "ending 25 Dec 2026" in spec.name
    assert describe_symbol(spec)["expires"] == "2026-12-25" and describe_symbol(got["BTC"])["expires"] is None


def test_a_dated_contract_pays_no_funding():
    bars = pd.DataFrame({"close": [1.0]}, index=pd.DatetimeIndex(["2026-10-01"], tz="UTC"))
    data = object()
    assert with_payments(None, contracts()["BTC_261225"], data, bars, "1h", "binance") == (data, bars)
