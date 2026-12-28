"""The library of ideas for the scan (D-148): conditions that are often written about, each as the rules of a Builder condition.

They are not recommendations and were not picked because they work. The list is there to be tested as a whole, so that the
number of ideas tried is known. The clock times are in it on purpose: nobody expects an edge from "the candle of 03:00", and
still some of the 24 hours look good in every history. That is what luck looks like.
"""
from __future__ import annotations

from dataclasses import dataclass

from ..builder.spec import CATALOGUE


@dataclass(frozen=True)
class Idea:
    id: str
    group: str
    name: str
    section: dict
    needs: str = ""        # "", "intraday" (candles up to 1 hour), "hourly" (candles below a day), "home", "positioning"


def ind(id: str, output: str | None = None, offset: int = 0, mult: float = 1.0, **params) -> dict:
    i = CATALOGUE[id]
    out = {"kind": "indicator", "id": id, "output": output or i.outputs[0], "params": {**{p.name: p.default for p in i.params}, **params}}
    if offset:
        out["offset"] = offset
    if mult != 1.0:
        out["mult"] = mult
    return out


def num(value: float) -> dict:
    return {"kind": "value", "value": value}


def rule(left: dict, op: str, right: dict | float | None = None, bars: int | None = None) -> dict:
    out = {"left": left, "op": op}
    if right is not None:
        out["right"] = num(right) if isinstance(right, (int, float)) else right
    if bars is not None:
        out["bars"] = bars
    return out


def when(*rules: dict) -> dict:
    return {"mode": "all", "rules": list(rules)}


CLOSE, UP, DOWN = ind("price_close"), "cross_above", "cross_below"
HOURS = tuple(range(24))
DAYS = ("Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday", "Sunday")
GROUPS = ("Trend", "Pace", "Breakouts", "Swings", "Volume", "Candles", "Clock", "Home exchange", "Positioning")


def library() -> list[Idea]:
    out: list[Idea] = []

    def add(group: str, name: str, *rules: dict, needs: str = "") -> None:
        id_ = f"{group[:3].lower()}{sum(i.group == group for i in out) + 1:02d}"
        out.append(Idea(id_, group, name, when(*rules), needs))

    green, red = rule(ind("body"), "gt", 0), rule(ind("body"), "lt", 0)

    for n in (20, 50, 200):
        add("Trend", f"Closes above the {n}-candle average", rule(CLOSE, UP, ind("sma", period=n)))
        add("Trend", f"Closes below the {n}-candle average", rule(CLOSE, DOWN, ind("sma", period=n)))
    add("Trend", "Short average (20) crosses above the long one (50)", rule(ind("ema", period=20), UP, ind("ema", period=50)))
    add("Trend", "Short average (20) crosses below the long one (50)", rule(ind("ema", period=20), DOWN, ind("ema", period=50)))
    add("Trend", "Golden cross: 50 above 200", rule(ind("sma", period=50), UP, ind("sma", period=200)))
    add("Trend", "Death cross: 50 below 200", rule(ind("sma", period=50), DOWN, ind("sma", period=200)))
    add("Trend", "MACD crosses above its signal line", rule(ind("macd", "line"), UP, ind("macd", "signal")))
    add("Trend", "MACD crosses below its signal line", rule(ind("macd", "line"), DOWN, ind("macd", "signal")))
    add("Trend", "Supertrend turns up", rule(ind("supertrend", "direction"), UP, 0))
    add("Trend", "Supertrend turns down", rule(ind("supertrend", "direction"), DOWN, 0))
    add("Trend", "Strong trend up (ADX above 25, buyers ahead)", rule(ind("adx", "adx"), UP, 25), rule(ind("adx", "plus_di"), "gt", ind("adx", "minus_di")))
    add("Trend", "Strong trend down (ADX above 25, sellers ahead)", rule(ind("adx", "adx"), UP, 25), rule(ind("adx", "minus_di"), "gt", ind("adx", "plus_di")))
    add("Trend", "Pullback in an uptrend: above the 200-average, RSI below 40", rule(CLOSE, "gt", ind("sma", period=200)), rule(ind("rsi"), DOWN, 40))
    add("Trend", "Bounce in a downtrend: below the 200-average, RSI above 60", rule(CLOSE, "lt", ind("sma", period=200)), rule(ind("rsi"), UP, 60))

    add("Pace", "RSI falls below 30", rule(ind("rsi"), DOWN, 30))
    add("Pace", "RSI rises above 70", rule(ind("rsi"), UP, 70))
    add("Pace", "RSI comes back above 30", rule(ind("rsi"), UP, 30))
    add("Pace", "RSI comes back below 70", rule(ind("rsi"), DOWN, 70))
    add("Pace", "RSI crosses 50 upwards", rule(ind("rsi"), UP, 50))
    add("Pace", "RSI crosses 50 downwards", rule(ind("rsi"), DOWN, 50))
    add("Pace", "Two-candle RSI below 5", rule(ind("rsi", period=2), DOWN, 5))
    add("Pace", "Two-candle RSI above 95", rule(ind("rsi", period=2), UP, 95))
    add("Pace", "Stochastic turns up below 20", rule(ind("stoch", "k"), UP, ind("stoch", "d")), rule(ind("stoch", "k"), "lt", 20))
    add("Pace", "Stochastic turns down above 80", rule(ind("stoch", "k"), DOWN, ind("stoch", "d")), rule(ind("stoch", "k"), "gt", 80))
    add("Pace", "CCI below -200", rule(ind("cci"), DOWN, -200))
    add("Pace", "CCI above 200", rule(ind("cci"), UP, 200))
    add("Pace", "Money flow index below 20", rule(ind("mfi"), DOWN, 20))
    add("Pace", "Money flow index above 80", rule(ind("mfi"), UP, 80))
    add("Pace", "Far below its 50-average (2.5 standard deviations)", rule(ind("zscore", period=50), DOWN, -2.5))
    add("Pace", "Far above its 50-average (2.5 standard deviations)", rule(ind("zscore", period=50), UP, 2.5))

    for n in (20, 55, 200):
        add("Breakouts", f"New high of {n} candles", rule(CLOSE, UP, ind("donchian", "upper", offset=1, period=n)))
        add("Breakouts", f"New low of {n} candles", rule(CLOSE, DOWN, ind("donchian", "lower", offset=1, period=n)))
    add("Breakouts", "Closes above yesterday's high", rule(CLOSE, UP, ind("prev_day", "high")), needs="hourly")
    add("Breakouts", "Closes below yesterday's low", rule(CLOSE, DOWN, ind("prev_day", "low")), needs="hourly")
    add("Breakouts", "Failed breakout: new 20-candle high, but closes below it", rule(ind("price_high"), "gt", ind("donchian", "upper", offset=1)), rule(CLOSE, "lt", ind("donchian", "upper", offset=1)), red)
    add("Breakouts", "Failed breakdown: new 20-candle low, but closes above it", rule(ind("price_low"), "lt", ind("donchian", "lower", offset=1)), rule(CLOSE, "gt", ind("donchian", "lower", offset=1)), green)
    add("Breakouts", "Crosses the busiest price level upwards", rule(CLOSE, UP, ind("hvn", "strongest")))
    add("Breakouts", "Crosses the busiest price level downwards", rule(CLOSE, DOWN, ind("hvn", "strongest")))

    add("Swings", "Closes below the lower Bollinger band", rule(CLOSE, DOWN, ind("bbands", "lower")))
    add("Swings", "Closes above the upper Bollinger band", rule(CLOSE, UP, ind("bbands", "upper")))
    add("Swings", "Comes back above the lower Bollinger band", rule(CLOSE, UP, ind("bbands", "lower")))
    add("Swings", "Comes back below the upper Bollinger band", rule(CLOSE, DOWN, ind("bbands", "upper")))
    add("Swings", "Squeeze ends with the price above its average", rule(ind("bb_squeeze"), DOWN, 0.5), rule(CLOSE, "gt", ind("sma")))
    add("Swings", "Squeeze ends with the price below its average", rule(ind("bb_squeeze"), DOWN, 0.5), rule(CLOSE, "lt", ind("sma")))
    add("Swings", "Swings explode (short range 1.8 times the long one)", rule(ind("atr_ratio"), UP, 1.8))
    add("Swings", "Swings dry up (short range 0.6 times the long one)", rule(ind("atr_ratio"), DOWN, 0.6))
    add("Swings", "Giant candle up (3 times the usual range)", rule(ind("true_range"), "gt", ind("atr", offset=1, mult=3.0)), green)
    add("Swings", "Giant candle down (3 times the usual range)", rule(ind("true_range"), "gt", ind("atr", offset=1, mult=3.0)), red)

    add("Volume", "Three times the usual volume, candle up", rule(ind("rel_volume"), "gt", 3), green)
    add("Volume", "Three times the usual volume, candle down", rule(ind("rel_volume"), "gt", 3), red)
    add("Volume", "Hardly any volume (30 % of the usual)", rule(ind("rel_volume"), DOWN, 0.3))
    add("Volume", "Money flows in (Chaikin above 0.25)", rule(ind("cmf"), UP, 0.25))
    add("Volume", "Money flows out (Chaikin below -0.25)", rule(ind("cmf"), DOWN, -0.25))
    add("Volume", "Crosses the average price of the day upwards", rule(CLOSE, UP, ind("vwap")), needs="hourly")
    add("Volume", "Crosses the average price of the day downwards", rule(CLOSE, DOWN, ind("vwap")), needs="hourly")
    add("Volume", "Big volume without a move (3 times the volume, small body)", rule(ind("rel_volume"), "gt", 3), rule(ind("body_pct"), "lt", 20))

    for name, id_ in (("Bullish engulfing", "bull_engulfing"), ("Bearish engulfing", "bear_engulfing"), ("Hammer", "hammer"), ("Shooting star", "shooting_star"),
                      ("Doji", "doji"), ("Inside candle", "inside_bar"), ("Outside candle", "outside_bar"), ("Narrowest of seven", "nr7")):
        add("Candles", name, rule(ind(id_), "eq", 1))
    for n in (4, 6):
        add("Candles", f"{n} closes in a row up", rule(ind("consecutive"), "eq", n))
        add("Candles", f"{n} closes in a row down", rule(ind("consecutive"), "eq", -n))
    add("Candles", "Closes at the very top of a wide candle", rule(ind("close_location"), "gt", 95), rule(ind("true_range"), "gt", ind("atr", offset=1, mult=1.5)))
    add("Candles", "Closes at the very bottom of a wide candle", rule(ind("close_location"), "lt", 5), rule(ind("true_range"), "gt", ind("atr", offset=1, mult=1.5)))

    for h in HOURS:
        add("Clock", f"The candle of {h:02d}:00", rule(ind("minute_of_day"), "eq", h * 60), needs="intraday")
    for d, name in enumerate(DAYS):
        add("Clock", f"{name} begins", rule(ind("weekday"), "eq", d), rule(ind("bar_of_day"), "eq", 0))
    add("Clock", "The 30th or 31st of the month begins", rule(ind("day_of_month"), "ge", 30), rule(ind("bar_of_day"), "eq", 0))
    add("Clock", "The month begins", rule(ind("day_of_month"), "eq", 1), rule(ind("bar_of_day"), "eq", 0))

    closes = rule(ind("home_state", "open"), DOWN, 0.5)
    first = rule(ind("home_state", "open"), UP, 0.5)
    add("Home exchange", "The exchange opens", first, needs="home")
    add("Home exchange", "The exchange opens at least 1 % higher", first, rule(ind("home_move", "gap"), "gt", 1), needs="home")
    add("Home exchange", "The exchange opens at least 1 % lower", first, rule(ind("home_move", "gap"), "lt", -1), needs="home")
    add("Home exchange", "The exchange has closed", closes, needs="home")
    add("Home exchange", "Closed after a session of +2 % or more", closes, rule(ind("home_move", "last_session"), "gt", 2), needs="home")
    add("Home exchange", "Closed after a session of -2 % or worse", closes, rule(ind("home_move", "last_session"), "lt", -2), needs="home")
    add("Home exchange", "While closed: 2 % above the last close", rule(ind("home_move", "since_close"), UP, 2), rule(ind("home_state", "open"), "eq", 0), needs="home")
    add("Home exchange", "While closed: 2 % below the last close", rule(ind("home_move", "since_close"), DOWN, -2), rule(ind("home_state", "open"), "eq", 0), needs="home")

    add("Positioning", "Funding above 30 % a year", rule(ind("alt_funding_annual"), UP, 30), needs="positioning")
    add("Positioning", "Funding below zero", rule(ind("alt_funding_annual"), DOWN, 0), needs="positioning")
    add("Positioning", "Open interest jumps while the price rises", rule(ind("alt_oi_zscore"), UP, 2.5), rule(ind("pct_change", bars=12), "gt", 0), needs="positioning")
    add("Positioning", "Open interest jumps while the price falls", rule(ind("alt_oi_zscore"), UP, 2.5), rule(ind("pct_change", bars=12), "lt", 0), needs="positioning")
    add("Positioning", "Open interest collapses while the price falls", rule(ind("alt_oi_zscore"), DOWN, -2.5), rule(ind("pct_change", bars=12), "lt", 0), needs="positioning")
    add("Positioning", "The crowd is unusually long", rule(ind("alt_ls_zscore"), UP, 2), needs="positioning")
    add("Positioning", "The crowd is unusually short", rule(ind("alt_ls_zscore"), DOWN, -2), needs="positioning")
    add("Positioning", "Buyers at market unusually strong", rule(ind("alt_taker_ls_avg"), UP, 1.2), needs="positioning")
    add("Positioning", "Sellers at market unusually strong", rule(ind("alt_taker_ls_avg"), DOWN, 0.83), needs="positioning")
    add("Positioning", "Options far dearer than the real swings", rule(ind("alt_vol_premium"), UP, 20), needs="positioning")
    return out


IDEAS = library()


def usable(idea: Idea, minutes: float, home: bool, positioning: bool) -> bool:
    if idea.needs == "intraday":
        return minutes <= 60
    if idea.needs == "hourly":
        return minutes < 1440
    if idea.needs == "home":
        return home and minutes <= 60
    if idea.needs == "positioning":
        return positioning
    return True
