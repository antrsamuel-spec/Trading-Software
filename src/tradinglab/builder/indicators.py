"""Indicator catalogue for the strategy builder. Every indicator is CAUSAL.

Causal means the value at bar i uses bars 0..i only. Every entry is checked by
tests/test_builder.py: computed on all bars and on the first k bars, the overlap
must agree exactly. Indicators that are usually drawn shifted into the future
(Ichimoku spans, Chikou, centred DPO) are offered only in their un-shifted form.

Each function takes a Data object and its parameters and returns {output: array}.
Values are NaN during warm-up; a rule with a NaN operand is simply false.
Smoothing conventions: "Wilder" = exponential with alpha 1/period (RSI, ATR, ADX),
EMA = alpha 2/(period+1), both started from the first value (pandas adjust=False).
"""
from __future__ import annotations

from dataclasses import dataclass, field
from functools import cached_property
from typing import Callable

import re

import numpy as np
import pandas as pd

from ..home_hours import AFTER, NIGHT, OPEN, PRE, HomeMarket, HomeTimes, home_markets, home_times
from .volume_nodes import rolling_nodes

SOURCES = ("close", "open", "high", "low", "hl2", "hlc3", "ohlc4", "volume")


@dataclass
class Data:
    index: pd.DatetimeIndex
    open: np.ndarray
    high: np.ndarray
    low: np.ndarray
    close: np.ndarray
    volume: np.ndarray
    timezone: str = "UTC"
    trading_day: np.ndarray | None = None      # per-bar trading-day label (session aware)
    orderflow: dict[str, np.ndarray] = field(default_factory=dict)
    alt: dict[str, np.ndarray] = field(default_factory=dict)        # positioning data (Phase 9)
    home: HomeMarket | None = None                                  # the exchange behind the contract (D-145); None: New York
    others: dict[str, np.ndarray] = field(default_factory=dict)     # closing prices of further markets, by name (D-150)
    cot: dict[str, np.ndarray] = field(default_factory=dict)        # CFTC positions as published, keys "BTC:spec" (D-151)
    spot: dict[str, np.ndarray] = field(default_factory=dict)       # the spot market: close, volume, buy (D-152)
    money: dict[str, np.ndarray] = field(default_factory=dict)      # liquidity, mood, attention: "net", "fear", "wiki:BTC" (D-153)

    @cached_property
    def home_times(self) -> HomeTimes:
        """What the home exchange did when each bar opened."""
        if len(self.index) > 1 and self.step_minutes > 60:
            raise ValueError("the home exchange's hours need candles of 1 hour or less")
        return home_times(self.index, self.home or home_markets()["us_stocks"])

    @cached_property
    def step_minutes(self) -> float:
        return float(np.median(np.diff(self.index.as_unit("ns").asi8))) / 60e9 if len(self.index) > 1 else 0.0

    def source(self, name: str) -> np.ndarray:
        if name in ("close", "open", "high", "low", "volume"):
            return getattr(self, name)
        if name == "hl2":
            return (self.high + self.low) / 2
        if name == "hlc3":
            return (self.high + self.low + self.close) / 3
        if name == "ohlc4":
            return (self.open + self.high + self.low + self.close) / 4
        raise ValueError(f"unknown source {name!r}")


@dataclass(frozen=True)
class P:
    """A parameter: kind 'int', 'float', 'source' or 'market' (the name of another market, D-150)."""
    name: str
    kind: str
    default: float | str
    minimum: float = 1
    maximum: float = 1000
    label: str = ""

    def to_dict(self) -> dict:
        return {"name": self.name, "kind": self.kind, "default": self.default, "minimum": self.minimum,
                "maximum": self.maximum, "label": self.label or self.name}


@dataclass(frozen=True)
class Indicator:
    id: str
    label: str
    category: str
    params: tuple[P, ...]
    outputs: tuple[str, ...]
    scale: str            # price, oscillator, unbounded, volume, time, flag
    fn: Callable
    description: str = ""
    orderflow: bool = False
    alt: tuple[str, ...] = ()   # positioning sources it needs: metrics, funding, dvol
    other: bool = False         # it looks at another market, named by its "market" setting
    cot: bool = False           # it looks at the CFTC report of the market named by its "market" setting
    spot: bool = False          # it needs the spot candles of the market itself
    money: str = ""             # it needs outside figures: "liquidity", "fear" or "wiki" (the last for its "market" setting)

    def to_dict(self) -> dict:
        return {"id": self.id, "label": self.label, "category": self.category, "scale": self.scale,
                "params": [p.to_dict() for p in self.params], "outputs": list(self.outputs),
                "description": self.description, "orderflow": self.orderflow, "alt": bool(self.alt), "other": self.other, "cot": self.cot, "spot": self.spot, "money": self.money}


CATALOGUE: dict[str, Indicator] = {}

SRC = P("source", "source", "close", label="source")
MARKET = P("market", "market", "BTC", label="market")
MARKET_NAME = re.compile(r"[A-Z0-9]{1,20}")


def per(default=14, lo=1, hi=1000, name="period"):
    return P(name, "int", default, lo, hi)


def num(name, default, lo, hi):
    return P(name, "float", default, lo, hi)


def register(id, label, category, params=(), outputs=("value",), scale="price", description="", orderflow=False, alt=(), other=False, cot=False, spot=False, money=""):
    def wrap(fn):
        CATALOGUE[id] = Indicator(id, label, category, tuple(params), tuple(outputs), scale, fn, description, orderflow, alt, other, cot, spot, money)
        return fn
    return wrap


# ---- building blocks (all causal) ----------------------------------------------------------
def s(x) -> pd.Series:
    return pd.Series(np.asarray(x, dtype="float64"))


def sma(x, n):
    return s(x).rolling(int(n), min_periods=int(n)).mean().to_numpy()


def ema(x, n):
    out = s(x).ewm(span=int(n), adjust=False, min_periods=int(n)).mean().to_numpy()
    return out


def rma(x, n):  # Wilder smoothing
    return s(x).ewm(alpha=1.0 / int(n), adjust=False, min_periods=int(n)).mean().to_numpy()


def wma(x, n):
    n = int(n)
    weights = np.arange(1, n + 1, dtype="float64")
    return s(x).rolling(n, min_periods=n).apply(lambda w: np.dot(w, weights) / weights.sum(), raw=True).to_numpy()


def stdev(x, n):
    return s(x).rolling(int(n), min_periods=int(n)).std(ddof=0).to_numpy()


def highest(x, n):
    return s(x).rolling(int(n), min_periods=int(n)).max().to_numpy()


def lowest(x, n):
    return s(x).rolling(int(n), min_periods=int(n)).min().to_numpy()


def shift(x, k=1):
    out = np.full(len(x), np.nan)
    if k < len(x):
        out[k:] = np.asarray(x, dtype="float64")[: len(x) - k]
    return out


def true_range(d: Data):
    prev = shift(d.close)
    tr = np.maximum(d.high - d.low, np.maximum(np.abs(d.high - prev), np.abs(d.low - prev)))
    tr[0] = d.high[0] - d.low[0]
    return tr


def linreg(x, n):
    """Rolling least-squares line over the last n values: (end value, slope, r squared)."""
    n = int(n)
    t = np.arange(n, dtype="float64")
    tm, tvar = t.mean(), ((t - t.mean()) ** 2).sum()

    def fit(w):
        slope = ((t - tm) * (w - w.mean())).sum() / tvar
        return slope

    roll = s(x).rolling(n, min_periods=n)
    slope = roll.apply(fit, raw=True).to_numpy()
    mean = roll.mean().to_numpy()
    end = mean + slope * (n - 1 - tm)
    corr = s(x).rolling(n, min_periods=n).corr(s(np.arange(len(x), dtype="float64"))).to_numpy()
    return end, slope, corr ** 2


def safe_div(a, b):
    with np.errstate(divide="ignore", invalid="ignore"):
        out = np.asarray(a, dtype="float64") / np.asarray(b, dtype="float64")
    out[~np.isfinite(out)] = np.nan
    return out


def local(d: Data) -> pd.DatetimeIndex:
    return d.index.tz_convert(d.timezone)


# ---- price ----------------------------------------------------------------------------------
for _src in SOURCES:
    register(f"price_{_src}", {"hl2": "Median price (H+L)/2", "hlc3": "Typical price (H+L+C)/3",
                               "ohlc4": "Average price (O+H+L+C)/4"}.get(_src, _src.capitalize()),
             "Price", scale="volume" if _src == "volume" else "price")(lambda d, _s=_src: {"value": d.source(_s)})
register("range", "Bar range (high - low)", "Price", scale="unbounded")(lambda d: {"value": d.high - d.low})
register("body", "Candle body (close - open)", "Price", scale="unbounded")(lambda d: {"value": d.close - d.open})
register("body_pct", "Body as % of range", "Price", scale="oscillator")(
    lambda d: {"value": safe_div(np.abs(d.close - d.open), d.high - d.low) * 100})
register("upper_wick", "Upper wick", "Price", scale="unbounded")(lambda d: {"value": d.high - np.maximum(d.open, d.close)})
register("lower_wick", "Lower wick", "Price", scale="unbounded")(lambda d: {"value": np.minimum(d.open, d.close) - d.low})
register("gap", "Gap (open - previous close)", "Price", scale="unbounded")(lambda d: {"value": d.open - shift(d.close)})
register("change", "Change (points)", "Price", [SRC, per(1, name="bars")], scale="unbounded")(
    lambda d, source, bars: {"value": d.source(source) - shift(d.source(source), int(bars))})
register("pct_change", "Change (%)", "Price", [SRC, per(1, name="bars")], scale="unbounded")(
    lambda d, source, bars: {"value": safe_div(d.source(source) - shift(d.source(source), int(bars)), shift(d.source(source), int(bars))) * 100})
register("close_location", "Close location in bar (0 = low, 100 = high)", "Price", scale="oscillator")(
    lambda d: {"value": safe_div(d.close - d.low, d.high - d.low) * 100})

# ---- moving averages ------------------------------------------------------------------------
register("sma", "SMA - simple moving average", "Moving averages", [SRC, per(20)])(lambda d, source, period: {"value": sma(d.source(source), period)})
register("ema", "EMA - exponential moving average", "Moving averages", [SRC, per(20)])(lambda d, source, period: {"value": ema(d.source(source), period)})
register("wma", "WMA - weighted moving average", "Moving averages", [SRC, per(20)])(lambda d, source, period: {"value": wma(d.source(source), period)})
register("rma", "RMA / SMMA - Wilder's moving average", "Moving averages", [SRC, per(14)])(lambda d, source, period: {"value": rma(d.source(source), period)})


@register("hma", "HMA - Hull moving average", "Moving averages", [SRC, per(20, 2)])
def _hma(d, source, period):
    x, n = d.source(source), int(period)
    return {"value": wma(2 * wma(x, max(n // 2, 1)) - wma(x, n), max(int(np.sqrt(n)), 1))}


@register("dema", "DEMA - double EMA", "Moving averages", [SRC, per(20)])
def _dema(d, source, period):
    e1 = ema(d.source(source), period)
    return {"value": 2 * e1 - ema(e1, period)}


@register("tema", "TEMA - triple EMA", "Moving averages", [SRC, per(20)])
def _tema(d, source, period):
    e1 = ema(d.source(source), period); e2 = ema(e1, period); e3 = ema(e2, period)
    return {"value": 3 * e1 - 3 * e2 + e3}


@register("trima", "TRIMA - triangular moving average", "Moving averages", [SRC, per(20, 2)])
def _trima(d, source, period):
    n = int(period)
    return {"value": sma(sma(d.source(source), (n + 1) // 2), n // 2 + 1)}


@register("zlema", "ZLEMA - zero-lag EMA", "Moving averages", [SRC, per(20, 2)])
def _zlema(d, source, period):
    x = d.source(source); lag = (int(period) - 1) // 2
    return {"value": ema(x + (x - shift(x, lag)), period)}


@register("vwma", "VWMA - volume-weighted moving average", "Moving averages", [SRC, per(20)])
def _vwma(d, source, period):
    x = d.source(source)
    return {"value": safe_div(sma(x * d.volume, period), sma(d.volume, period))}


@register("kama", "KAMA - Kaufman adaptive moving average", "Moving averages",
          [SRC, per(10, 2, name="er_period"), per(2, 1, 100, "fast"), per(30, 2, 500, "slow")])
def _kama(d, source, er_period, fast, slow):
    x = d.source(source); n = int(er_period)
    change = np.abs(x - shift(x, n))
    vol = s(np.abs(x - shift(x))).rolling(n, min_periods=n).sum().to_numpy()
    er = np.nan_to_num(safe_div(change, vol))
    sc = (er * (2 / (fast + 1) - 2 / (slow + 1)) + 2 / (slow + 1)) ** 2
    out = np.full(len(x), np.nan)
    for i in range(n, len(x)):
        prev = x[i - 1] if np.isnan(out[i - 1]) else out[i - 1]
        out[i] = prev + sc[i] * (x[i] - prev)
    return {"value": out}


@register("alma", "ALMA - Arnaud Legoux moving average", "Moving averages",
          [SRC, per(9, 2), num("offset", 0.85, 0, 1), num("sigma", 6, 0.5, 20)])
def _alma(d, source, period, offset, sigma):
    n = int(period); m = offset * (n - 1); sd = n / sigma
    w = np.exp(-((np.arange(n) - m) ** 2) / (2 * sd * sd)); w /= w.sum()
    return {"value": s(d.source(source)).rolling(n, min_periods=n).apply(lambda v: np.dot(v, w), raw=True).to_numpy()}


register("lsma", "LSMA - least-squares moving average", "Moving averages", [SRC, per(25, 2)])(
    lambda d, source, period: {"value": linreg(d.source(source), period)[0]})


@register("mcginley", "McGinley dynamic", "Moving averages", [SRC, per(14, 2)])
def _mcginley(d, source, period):
    x = d.source(source); out = np.full(len(x), np.nan); out[0] = x[0]
    for i in range(1, len(x)):
        prev = out[i - 1]
        out[i] = prev + (x[i] - prev) / (period * (x[i] / prev) ** 4) if prev else x[i]
    return {"value": out}


# ---- bands and channels ---------------------------------------------------------------------
@register("bbands", "Bollinger Bands", "Bands and channels", [SRC, per(20, 2), num("mult", 2.0, 0.1, 10)],
          ("upper", "middle", "lower", "percent_b", "width"))
def _bb(d, source, period, mult):
    x = d.source(source); mid = sma(x, period); dev = stdev(x, period) * mult
    up, lo = mid + dev, mid - dev
    return {"upper": up, "middle": mid, "lower": lo, "percent_b": safe_div(x - lo, up - lo),
            "width": safe_div(up - lo, mid) * 100}


@register("keltner", "Keltner Channels", "Bands and channels", [per(20, 2), num("mult", 2.0, 0.1, 10), per(10, 1, 500, "atr_period")],
          ("upper", "middle", "lower"))
def _keltner(d, period, mult, atr_period):
    mid = ema(d.close, period); band = rma(true_range(d), atr_period) * mult
    return {"upper": mid + band, "middle": mid, "lower": mid - band}


@register("donchian", "Donchian Channels", "Bands and channels", [per(20)], ("upper", "lower", "middle"))
def _donchian(d, period):
    up, lo = highest(d.high, period), lowest(d.low, period)
    return {"upper": up, "lower": lo, "middle": (up + lo) / 2}


@register("envelope", "Moving-average envelope", "Bands and channels", [SRC, per(20), num("percent", 2.0, 0.01, 50)], ("upper", "lower"))
def _env(d, source, period, percent):
    mid = sma(d.source(source), period)
    return {"upper": mid * (1 + percent / 100), "lower": mid * (1 - percent / 100)}


@register("std_channel", "Standard-deviation channel (linear regression)", "Bands and channels",
          [SRC, per(50, 3), num("mult", 2.0, 0.1, 10)], ("upper", "middle", "lower"))
def _stdc(d, source, period, mult):
    x = d.source(source); mid = linreg(x, period)[0]; dev = stdev(x, period) * mult
    return {"upper": mid + dev, "middle": mid, "lower": mid - dev}


# ---- momentum / oscillators -----------------------------------------------------------------
def _rsi(x, n):
    delta = np.diff(x, prepend=np.nan)
    # Smoothing starts at the first real change; bar 0 has none and must not count as a zero.
    gains = np.where(np.isnan(delta), np.nan, np.where(delta > 0, delta, 0.0))
    losses = np.where(np.isnan(delta), np.nan, np.where(delta < 0, -delta, 0.0))
    up = rma(gains, n); down = rma(losses, n)
    rs = safe_div(up, down)
    out = 100 - 100 / (1 + rs)
    out[(down == 0) & (up > 0)] = 100.0
    return out


register("rsi", "RSI - relative strength index", "Momentum", [SRC, per(14, 2)], scale="oscillator")(
    lambda d, source, period: {"value": _rsi(d.source(source), period)})


@register("stoch", "Stochastic oscillator", "Momentum", [per(14, name="k_period"), per(3, name="k_smooth"), per(3, name="d_period")],
          ("k", "d"), "oscillator")
def _stoch(d, k_period, k_smooth, d_period):
    raw = safe_div(d.close - lowest(d.low, k_period), highest(d.high, k_period) - lowest(d.low, k_period)) * 100
    k = sma(raw, k_smooth)
    return {"k": k, "d": sma(k, d_period)}


@register("stochrsi", "Stochastic RSI", "Momentum", [per(14, 2, name="rsi_period"), per(14, name="stoch_period"),
                                                     per(3, name="k_smooth"), per(3, name="d_period")], ("k", "d"), "oscillator")
def _stochrsi(d, rsi_period, stoch_period, k_smooth, d_period):
    r = _rsi(d.close, rsi_period)
    raw = safe_div(r - lowest(r, stoch_period), highest(r, stoch_period) - lowest(r, stoch_period)) * 100
    k = sma(raw, k_smooth)
    return {"k": k, "d": sma(k, d_period)}


@register("macd", "MACD", "Momentum", [SRC, per(12, name="fast"), per(26, name="slow"), per(9, name="signal")],
          ("line", "signal", "histogram"), "unbounded")
def _macd(d, source, fast, slow, signal):
    x = d.source(source); line = ema(x, fast) - ema(x, slow); sig = ema(line, signal)
    return {"line": line, "signal": sig, "histogram": line - sig}


@register("ppo", "PPO - percentage price oscillator", "Momentum", [SRC, per(12, name="fast"), per(26, name="slow"), per(9, name="signal")],
          ("line", "signal", "histogram"), "unbounded")
def _ppo(d, source, fast, slow, signal):
    x = d.source(source); slow_ma = ema(x, slow); line = safe_div(ema(x, fast) - slow_ma, slow_ma) * 100; sig = ema(line, signal)
    return {"line": line, "signal": sig, "histogram": line - sig}


register("roc", "ROC - rate of change (%)", "Momentum", [SRC, per(10)], scale="unbounded")(
    lambda d, source, period: {"value": safe_div(d.source(source) - shift(d.source(source), int(period)), shift(d.source(source), int(period))) * 100})
register("momentum", "Momentum (points)", "Momentum", [SRC, per(10)], scale="unbounded")(
    lambda d, source, period: {"value": d.source(source) - shift(d.source(source), int(period))})


@register("cci", "CCI - commodity channel index", "Momentum", [per(20, 2)], scale="unbounded")
def _cci(d, period):
    tp = d.source("hlc3"); m = sma(tp, period)
    mad = s(tp).rolling(int(period), min_periods=int(period)).apply(lambda w: np.abs(w - w.mean()).mean(), raw=True).to_numpy()
    return {"value": safe_div(tp - m, 0.015 * mad)}


register("williams_r", "Williams %R", "Momentum", [per(14)], scale="oscillator")(
    lambda d, period: {"value": safe_div(highest(d.high, period) - d.close, highest(d.high, period) - lowest(d.low, period)) * -100})


@register("cmo", "CMO - Chande momentum oscillator", "Momentum", [SRC, per(14, 2)], scale="unbounded")
def _cmo(d, source, period):
    delta = np.diff(d.source(source), prepend=np.nan)
    up = s(np.where(delta > 0, delta, 0.0)).rolling(int(period), min_periods=int(period)).sum().to_numpy()
    dn = s(np.where(delta < 0, -delta, 0.0)).rolling(int(period), min_periods=int(period)).sum().to_numpy()
    return {"value": safe_div(up - dn, up + dn) * 100}


@register("tsi", "TSI - true strength index", "Momentum", [SRC, per(25, name="long"), per(13, name="short"), per(7, name="signal")],
          ("line", "signal"), "unbounded")
def _tsi(d, source, long, short, signal):
    m = np.diff(d.source(source), prepend=np.nan); m[0] = 0.0
    line = safe_div(ema(ema(m, long), short), ema(ema(np.abs(m), long), short)) * 100
    return {"line": line, "signal": ema(line, signal)}


@register("ultimate", "Ultimate oscillator", "Momentum", [per(7, name="short"), per(14, name="medium"), per(28, name="long")], scale="oscillator")
def _uo(d, short, medium, long):
    prev = shift(d.close); prev[0] = d.close[0]
    bp = d.close - np.minimum(d.low, prev); tr = np.maximum(d.high, prev) - np.minimum(d.low, prev)

    def avg(n):
        return safe_div(s(bp).rolling(int(n)).sum().to_numpy(), s(tr).rolling(int(n)).sum().to_numpy())
    return {"value": 100 * (4 * avg(short) + 2 * avg(medium) + avg(long)) / 7}


register("awesome", "Awesome oscillator", "Momentum", [per(5, name="fast"), per(34, name="slow")], scale="unbounded")(
    lambda d, fast, slow: {"value": sma(d.source("hl2"), fast) - sma(d.source("hl2"), slow)})


@register("trix", "TRIX", "Momentum", [SRC, per(15, 2)], scale="unbounded")
def _trix(d, source, period):
    e = ema(ema(ema(d.source(source), period), period), period)
    return {"value": safe_div(e - shift(e), shift(e)) * 10000}


@register("fisher", "Fisher transform", "Momentum", [per(10, 2)], ("value", "trigger"), "unbounded")
def _fisher(d, period):
    hl = d.source("hl2"); hi, lo = highest(hl, period), lowest(hl, period)
    raw = np.clip(np.nan_to_num(2 * (safe_div(hl - lo, hi - lo) - 0.5)), -0.999, 0.999)
    out = np.full(len(hl), np.nan); v = 0.0; f = 0.0
    for i in range(len(hl)):
        if np.isnan(hi[i]):
            continue
        v = np.clip(0.33 * raw[i] * 2 + 0.67 * v, -0.999, 0.999)
        f = 0.5 * np.log((1 + v) / (1 - v)) + 0.5 * f
        out[i] = f
    return {"value": out, "trigger": shift(out)}


@register("rvi", "RVI - relative vigour index", "Momentum", [per(10, 2)], ("value", "signal"), "unbounded")
def _rvi(d, period):
    num_ = d.close - d.open; den = d.high - d.low
    w = lambda x: (x + 2 * shift(x) + 2 * shift(x, 2) + shift(x, 3)) / 6  # noqa: E731
    line = safe_div(sma(w(num_), period), sma(w(den), period))
    return {"value": line, "signal": w(line)}


@register("coppock", "Coppock curve", "Momentum", [per(10, name="wma_period"), per(14, name="long_roc"), per(11, name="short_roc")], scale="unbounded")
def _coppock(d, wma_period, long_roc, short_roc):
    c = d.close
    roc = lambda n: safe_div(c - shift(c, int(n)), shift(c, int(n))) * 100  # noqa: E731
    return {"value": wma(roc(long_roc) + roc(short_roc), wma_period)}


@register("connors_rsi", "Connors RSI", "Momentum", [per(3, 2, name="rsi_period"), per(2, 2, name="streak_period"), per(100, 2, name="rank_period")],
          scale="oscillator")
def _crsi(d, rsi_period, streak_period, rank_period):
    c = d.close; streak = np.zeros(len(c))
    for i in range(1, len(c)):
        if c[i] > c[i - 1]:
            streak[i] = streak[i - 1] + 1 if streak[i - 1] > 0 else 1
        elif c[i] < c[i - 1]:
            streak[i] = streak[i - 1] - 1 if streak[i - 1] < 0 else -1
    roc1 = safe_div(c - shift(c), shift(c))
    rank = s(roc1).rolling(int(rank_period), min_periods=int(rank_period)).apply(lambda w: (w[:-1] < w[-1]).mean() * 100, raw=True).to_numpy()
    return {"value": (_rsi(c, rsi_period) + _rsi(streak, streak_period) + rank) / 3}


# ---- trend ----------------------------------------------------------------------------------
@register("adx", "ADX / DMI", "Trend", [per(14, 2)], ("adx", "plus_di", "minus_di"), "oscillator")
def _adx(d, period):
    up = d.high - shift(d.high); dn = shift(d.low) - d.low
    plus = np.where((up > dn) & (up > 0), up, 0.0); minus = np.where((dn > up) & (dn > 0), dn, 0.0)
    atr = rma(true_range(d), period)
    pdi = safe_div(rma(plus, period), atr) * 100; mdi = safe_div(rma(minus, period), atr) * 100
    dx = safe_div(np.abs(pdi - mdi), pdi + mdi) * 100
    return {"adx": rma(np.nan_to_num(dx), period), "plus_di": pdi, "minus_di": mdi}


@register("aroon", "Aroon", "Trend", [per(25)], ("up", "down", "oscillator"), "oscillator")
def _aroon(d, period):
    n = int(period)
    up = s(d.high).rolling(n + 1, min_periods=n + 1).apply(lambda w: np.argmax(w) / n * 100, raw=True).to_numpy()
    dn = s(d.low).rolling(n + 1, min_periods=n + 1).apply(lambda w: np.argmin(w) / n * 100, raw=True).to_numpy()
    return {"up": up, "down": dn, "oscillator": up - dn}


@register("supertrend", "Supertrend", "Trend", [per(10, name="atr_period"), num("mult", 3.0, 0.1, 20)], ("line", "direction"))
def _supertrend(d, atr_period, mult):
    atr = rma(true_range(d), atr_period); hl2 = d.source("hl2")
    upper, lower = hl2 + mult * atr, hl2 - mult * atr
    line = np.full(len(hl2), np.nan); direction = np.full(len(hl2), np.nan)
    fu, fl, dirn = np.nan, np.nan, 1.0
    for i in range(len(hl2)):
        if np.isnan(atr[i]) or i == 0:  # i == 0: close[i - 1] would wrap to the LAST bar
            continue
        fu = upper[i] if np.isnan(fu) or upper[i] < fu or d.close[i - 1] > fu else fu
        fl = lower[i] if np.isnan(fl) or lower[i] > fl or d.close[i - 1] < fl else fl
        if d.close[i] > fu:
            dirn = 1.0
        elif d.close[i] < fl:
            dirn = -1.0
        line[i] = fl if dirn > 0 else fu
        direction[i] = dirn
    return {"line": line, "direction": direction}


@register("psar", "Parabolic SAR", "Trend", [num("step", 0.02, 0.001, 0.5), num("maximum", 0.2, 0.01, 1)], ("value", "direction"))
def _psar(d, step, maximum):
    n = len(d.close); sar = np.full(n, np.nan); direction = np.full(n, np.nan)
    if n < 2:
        return {"value": sar, "direction": direction}
    long = d.close[1] >= d.close[0]; af = step
    ep = d.high[0] if long else d.low[0]; cur = d.low[0] if long else d.high[0]
    for i in range(1, n):
        cur = cur + af * (ep - cur)
        if long:
            cur = min(cur, d.low[i - 1], d.low[i - 2] if i > 1 else d.low[i - 1])
            if d.low[i] < cur:
                long, cur, ep, af = False, ep, d.low[i], step
            elif d.high[i] > ep:
                ep, af = d.high[i], min(af + step, maximum)
        else:
            cur = max(cur, d.high[i - 1], d.high[i - 2] if i > 1 else d.high[i - 1])
            if d.high[i] > cur:
                long, cur, ep, af = True, ep, d.high[i], step
            elif d.low[i] < ep:
                ep, af = d.low[i], min(af + step, maximum)
        sar[i] = cur; direction[i] = 1.0 if long else -1.0
    return {"value": sar, "direction": direction}


@register("vortex", "Vortex indicator", "Trend", [per(14, 2)], ("plus", "minus"), "unbounded")
def _vortex(d, period):
    vp = np.abs(d.high - shift(d.low)); vm = np.abs(d.low - shift(d.high)); tr = true_range(d)
    sum_ = lambda x: s(x).rolling(int(period), min_periods=int(period)).sum().to_numpy()  # noqa: E731
    return {"plus": safe_div(sum_(vp), sum_(tr)), "minus": safe_div(sum_(vm), sum_(tr))}


@register("ichimoku", "Ichimoku (un-shifted, causal)", "Trend", [per(9, name="tenkan"), per(26, name="kijun"), per(52, name="senkou")],
          ("tenkan", "kijun", "span_a", "span_b"))
def _ichimoku(d, tenkan, kijun, senkou):
    mid = lambda n: (highest(d.high, n) + lowest(d.low, n)) / 2  # noqa: E731
    t, k = mid(tenkan), mid(kijun)
    return {"tenkan": t, "kijun": k, "span_a": (t + k) / 2, "span_b": mid(senkou)}


register("linreg_slope", "Linear regression slope", "Trend", [SRC, per(20, 3)], scale="unbounded")(
    lambda d, source, period: {"value": linreg(d.source(source), period)[1]})
register("linreg_r2", "Linear regression R squared (trend strength)", "Trend", [SRC, per(20, 3)], scale="oscillator")(
    lambda d, source, period: {"value": linreg(d.source(source), period)[2]})


@register("efficiency_ratio", "Efficiency ratio (Kaufman)", "Trend", [SRC, per(10, 2)], scale="oscillator")
def _er(d, source, period):
    x = d.source(source); n = int(period)
    vol = s(np.abs(x - shift(x))).rolling(n, min_periods=n).sum().to_numpy()
    return {"value": safe_div(np.abs(x - shift(x, n)), vol)}


@register("ma_slope", "Moving-average slope (% per bar)", "Trend", [SRC, per(20), per(5, name="bars")], scale="unbounded")
def _mas(d, source, period, bars):
    m = ema(d.source(source), period)
    return {"value": safe_div(m - shift(m, int(bars)), shift(m, int(bars))) * 100 / bars}


# ---- volatility -----------------------------------------------------------------------------
register("atr", "ATR - average true range", "Volatility", [per(14)], scale="unbounded")(lambda d, period: {"value": rma(true_range(d), period)})
register("natr", "NATR - ATR as % of price", "Volatility", [per(14)], scale="unbounded")(
    lambda d, period: {"value": safe_div(rma(true_range(d), period), d.close) * 100})
register("true_range", "True range", "Volatility", scale="unbounded")(lambda d: {"value": true_range(d)})
register("stdev", "Standard deviation", "Volatility", [SRC, per(20, 2)], scale="unbounded")(
    lambda d, source, period: {"value": stdev(d.source(source), period)})
register("zscore", "Z-score (distance from mean in std devs)", "Volatility", [SRC, per(20, 2)], scale="unbounded")(
    lambda d, source, period: {"value": safe_div(d.source(source) - sma(d.source(source), period), stdev(d.source(source), period))})


@register("hist_vol", "Historical volatility (annualised %, per bar)", "Volatility", [per(20, 2), per(252, 1, 100000, "bars_per_year")], scale="unbounded")
def _hv(d, period, bars_per_year):
    r = np.log(safe_div(d.close, shift(d.close)))
    return {"value": s(r).rolling(int(period), min_periods=int(period)).std().to_numpy() * np.sqrt(bars_per_year) * 100}


@register("chop", "Choppiness index", "Volatility", [per(14, 2)], scale="oscillator")
def _chop(d, period):
    n = int(period)
    atr_sum = s(true_range(d)).rolling(n, min_periods=n).sum().to_numpy()
    return {"value": 100 * np.log10(safe_div(atr_sum, highest(d.high, n) - lowest(d.low, n))) / np.log10(n)}


@register("ulcer", "Ulcer index", "Volatility", [per(14, 2)], scale="unbounded")
def _ulcer(d, period):
    dd = safe_div(d.close - highest(d.close, period), highest(d.close, period)) * 100
    return {"value": np.sqrt(sma(dd ** 2, period))}


@register("atr_ratio", "Volatility ratio (short ATR / long ATR)", "Volatility", [per(5, name="short"), per(50, name="long")], scale="unbounded")
def _atrr(d, short, long):
    tr = true_range(d)
    return {"value": safe_div(rma(tr, short), rma(tr, long))}


@register("bb_squeeze", "Squeeze (Bollinger inside Keltner: 1 = yes)", "Volatility", [per(20, 2), num("bb_mult", 2.0, 0.1, 10), num("kc_mult", 1.5, 0.1, 10)], scale="flag")
def _sq(d, period, bb_mult, kc_mult):
    bb = _bb(d, "close", period, bb_mult); kc = _keltner(d, period, kc_mult, period)
    flag = ((bb["upper"] < kc["upper"]) & (bb["lower"] > kc["lower"])).astype(float)
    flag[np.isnan(bb["upper"]) | np.isnan(kc["upper"])] = np.nan
    return {"value": flag}


# ---- volume ---------------------------------------------------------------------------------
@register("obv", "OBV - on-balance volume", "Volume", scale="unbounded")
def _obv(d):
    sign = np.sign(np.diff(d.close, prepend=d.close[0]))
    return {"value": np.cumsum(sign * d.volume)}


register("volume_sma", "Volume moving average", "Volume", [per(20)], scale="volume")(lambda d, period: {"value": sma(d.volume, period)})
register("rel_volume", "Relative volume (volume / its average)", "Volume", [per(20)], scale="unbounded")(
    lambda d, period: {"value": safe_div(d.volume, sma(d.volume, period))})


@register("vwap", "VWAP (resets each trading day)", "Volume", outputs=("value", "distance_pct"))
def _vwap(d):
    tp = d.source("hlc3"); day = d.trading_day if d.trading_day is not None else local(d).date
    frame = pd.DataFrame({"pv": tp * d.volume, "v": d.volume, "day": day})
    cum = frame.groupby("day", sort=False)[["pv", "v"]].cumsum()
    v = safe_div(cum["pv"].to_numpy(), cum["v"].to_numpy())
    return {"value": v, "distance_pct": safe_div(d.close - v, v) * 100}


@register("hvn", "HVN - high volume nodes of the last N bars", "Volume", [per(300, 20, 1000), P("most", "int", 4, 1, 10)],
          outputs=("strongest", "above", "below", "inside"),
          description="Prices where most of the volume traded. Estimated: a bar's volume is spread evenly from its low to its high. "
                      "above / below: the nearest such price above or below the close (none: the rule is false). inside: 1 when the close is in such an area.")
def _hvn(d, period, most):
    return rolling_nodes(d.high, d.low, d.close, d.volume, period, most)


@register("mfi", "MFI - money flow index", "Volume", [per(14, 2)], scale="oscillator")
def _mfi(d, period):
    tp = d.source("hlc3"); flow = tp * d.volume; up = tp > shift(tp); dn = tp < shift(tp)
    pos = s(np.where(up, flow, 0.0)).rolling(int(period), min_periods=int(period)).sum().to_numpy()
    neg = s(np.where(dn, flow, 0.0)).rolling(int(period), min_periods=int(period)).sum().to_numpy()
    return {"value": 100 - 100 / (1 + safe_div(pos, neg))}


def _clv(d):
    return np.nan_to_num(safe_div((d.close - d.low) - (d.high - d.close), d.high - d.low))


register("cmf", "CMF - Chaikin money flow", "Volume", [per(20, 2)], scale="unbounded")(
    lambda d, period: {"value": safe_div(s(_clv(d) * d.volume).rolling(int(period)).sum().to_numpy(), s(d.volume).rolling(int(period)).sum().to_numpy())})
register("ad_line", "Accumulation / distribution line", "Volume", scale="unbounded")(lambda d: {"value": np.cumsum(_clv(d) * d.volume)})
register("adosc", "Chaikin oscillator", "Volume", [per(3, name="fast"), per(10, name="slow")], scale="unbounded")(
    lambda d, fast, slow: {"value": ema(np.cumsum(_clv(d) * d.volume), fast) - ema(np.cumsum(_clv(d) * d.volume), slow)})
register("force", "Force index", "Volume", [per(13)], scale="unbounded")(
    lambda d, period: {"value": ema(np.nan_to_num((d.close - shift(d.close))) * d.volume, period)})


@register("eom", "Ease of movement", "Volume", [per(14)], scale="unbounded")
def _eom(d, period):
    move = d.source("hl2") - shift(d.source("hl2"))
    box = safe_div(d.volume / 1e6, d.high - d.low)
    return {"value": sma(safe_div(move, box), period)}


@register("pvt", "Price-volume trend", "Volume", scale="unbounded")
def _pvt(d):
    return {"value": np.cumsum(np.nan_to_num(safe_div(d.close - shift(d.close), shift(d.close))) * d.volume)}


# ---- levels, statistics ---------------------------------------------------------------------
register("highest", "Highest value of last N bars", "Levels", [P("source", "source", "high"), per(20)])(
    lambda d, source, period: {"value": highest(d.source(source), period)})
register("lowest", "Lowest value of last N bars", "Levels", [P("source", "source", "low"), per(20)])(
    lambda d, source, period: {"value": lowest(d.source(source), period)})
register("median", "Rolling median", "Levels", [SRC, per(20)])(
    lambda d, source, period: {"value": s(d.source(source)).rolling(int(period), min_periods=int(period)).median().to_numpy()})


@register("percentile_rank", "Percentile rank of value (0-100)", "Levels", [SRC, per(100, 2)], scale="oscillator")
def _prank(d, source, period):
    return {"value": s(d.source(source)).rolling(int(period), min_periods=int(period)).apply(lambda w: (w[:-1] < w[-1]).mean() * 100, raw=True).to_numpy()}


def _days(d: Data):
    return d.trading_day if d.trading_day is not None else np.asarray(local(d).date)


def _day_stats(d: Data):
    frame = pd.DataFrame({"day": _days(d), "o": d.open, "h": d.high, "l": d.low, "c": d.close})
    g = frame.groupby("day", sort=False)
    per_day = g.agg(h=("h", "max"), l=("l", "min"), c=("c", "last"))
    prev = per_day.shift(1)
    return frame, g, prev


@register("prev_day", "Previous day high / low / close", "Levels", outputs=("high", "low", "close"))
def _prev_day(d):
    frame, _, prev = _day_stats(d)
    m = frame["day"].map
    return {"high": m(prev["h"]).to_numpy(dtype="float64"), "low": m(prev["l"]).to_numpy(dtype="float64"),
            "close": m(prev["c"]).to_numpy(dtype="float64")}


@register("day_so_far", "Today so far: open / high / low", "Levels", outputs=("open", "high", "low"))
def _today(d):
    frame, g, _ = _day_stats(d)
    return {"open": g["o"].transform("first").to_numpy(), "high": g["h"].cummax().to_numpy(), "low": g["l"].cummin().to_numpy()}


@register("pivots", "Classic pivot points (from previous day)", "Levels", outputs=("pivot", "r1", "s1", "r2", "s2"))
def _pivots(d):
    p = _prev_day(d); h, l, c = p["high"], p["low"], p["close"]
    pv = (h + l + c) / 3
    return {"pivot": pv, "r1": 2 * pv - l, "s1": 2 * pv - h, "r2": pv + (h - l), "s2": pv - (h - l)}


@register("opening_range", "Opening range high / low (first N bars of the day)", "Levels", [per(6, 1, 500, "bars")], ("high", "low"))
def _orb(d, bars):
    day = _days(d); n = int(bars)
    frame = pd.DataFrame({"day": day, "h": d.high, "l": d.low})
    pos = frame.groupby("day", sort=False).cumcount().to_numpy()
    h = frame["h"].where(pos < n); l = frame["l"].where(pos < n)
    hh = h.groupby(frame["day"]).cummax().groupby(frame["day"]).ffill().to_numpy(dtype="float64", copy=True)
    ll = l.groupby(frame["day"]).cummin().groupby(frame["day"]).ffill().to_numpy(dtype="float64", copy=True)
    hh[pos < n - 1] = np.nan; ll[pos < n - 1] = np.nan  # complete only once the range has finished forming
    return {"high": hh, "low": ll}


@register("bars_since_high", "Bars since highest high of last N", "Levels", [per(20)], scale="unbounded")
def _bsh(d, period):
    return {"value": s(d.high).rolling(int(period), min_periods=int(period)).apply(lambda w: len(w) - 1 - np.argmax(w), raw=True).to_numpy()}


@register("bars_since_low", "Bars since lowest low of last N", "Levels", [per(20)], scale="unbounded")
def _bsl(d, period):
    return {"value": s(d.low).rolling(int(period), min_periods=int(period)).apply(lambda w: len(w) - 1 - np.argmin(w), raw=True).to_numpy()}


@register("consecutive", "Consecutive up (+) or down (-) closes", "Levels", scale="unbounded")
def _consec(d):
    out = np.zeros(len(d.close))
    for i in range(1, len(d.close)):
        if d.close[i] > d.close[i - 1]:
            out[i] = out[i - 1] + 1 if out[i - 1] > 0 else 1
        elif d.close[i] < d.close[i - 1]:
            out[i] = out[i - 1] - 1 if out[i - 1] < 0 else -1
    return {"value": out}


# ---- candlestick patterns (1 = pattern on this bar) -----------------------------------------
def _flag(mask):
    return mask.astype(float)


register("doji", "Doji (body under 10% of range)", "Candle patterns", scale="flag")(
    lambda d: {"value": _flag(np.abs(d.close - d.open) <= 0.1 * (d.high - d.low))})
register("bull_engulfing", "Bullish engulfing", "Candle patterns", scale="flag")(
    lambda d: {"value": _flag((d.close > d.open) & (shift(d.close) < shift(d.open)) & (d.close >= shift(d.open)) & (d.open <= shift(d.close)))})
register("bear_engulfing", "Bearish engulfing", "Candle patterns", scale="flag")(
    lambda d: {"value": _flag((d.close < d.open) & (shift(d.close) > shift(d.open)) & (d.close <= shift(d.open)) & (d.open >= shift(d.close)))})
register("hammer", "Hammer (long lower wick)", "Candle patterns", scale="flag")(
    lambda d: {"value": _flag((np.minimum(d.open, d.close) - d.low >= 2 * np.abs(d.close - d.open)) & (d.high - np.maximum(d.open, d.close) <= np.abs(d.close - d.open)))})
register("shooting_star", "Shooting star (long upper wick)", "Candle patterns", scale="flag")(
    lambda d: {"value": _flag((d.high - np.maximum(d.open, d.close) >= 2 * np.abs(d.close - d.open)) & (np.minimum(d.open, d.close) - d.low <= np.abs(d.close - d.open)))})
register("inside_bar", "Inside bar", "Candle patterns", scale="flag")(
    lambda d: {"value": _flag((d.high < shift(d.high)) & (d.low > shift(d.low)))})
register("outside_bar", "Outside bar", "Candle patterns", scale="flag")(
    lambda d: {"value": _flag((d.high > shift(d.high)) & (d.low < shift(d.low)))})
register("nr7", "NR7 (narrowest range of 7 bars)", "Candle patterns", scale="flag")(
    lambda d: {"value": _flag((d.high - d.low) <= lowest(d.high - d.low, 7))})

# ---- time -----------------------------------------------------------------------------------
register("hour", "Hour of day (exchange time)", "Time", scale="time")(lambda d: {"value": local(d).hour.to_numpy(dtype="float64")})
register("minute_of_day", "Minute of day (exchange time)", "Time", scale="time")(
    lambda d: {"value": (local(d).hour * 60 + local(d).minute).to_numpy(dtype="float64")})
register("weekday", "Weekday (0 = Monday)", "Time", scale="time")(lambda d: {"value": local(d).day_of_week.to_numpy(dtype="float64")})
register("day_of_month", "Day of month", "Time", scale="time")(lambda d: {"value": local(d).day.to_numpy(dtype="float64")})
register("month", "Month (1-12)", "Time", scale="time")(lambda d: {"value": local(d).month.to_numpy(dtype="float64")})


@register("bar_of_day", "Bar number within the trading day (0 = first)", "Time", scale="time")
def _bod(d):
    return {"value": pd.Series(_days(d)).groupby(_days(d), sort=False).cumcount().to_numpy(dtype="float64")}


# ---- the home exchange (D-145) ----------------------------------------------------------------
# Contracts on stocks, metals and currencies trade around the clock, the market they follow does not. For coins the
# "home exchange" is New York's: its hours matter for coins too. A bar belongs to the time at which it opens.
HOME = "Home exchange"
_HOME_NOTE = " The market the contract follows; for coins the New York stock exchange. Needs candles of 1 hour or less."


@register("home_state", "Home exchange: open, before, after, night or closed (1 = yes)", HOME,
          outputs=("open", "before_open", "after_close", "night", "closed"), scale="flag",
          description="Which part of the day it is." + _HOME_NOTE + " Closed: weekend, holiday or midday break. Before, after and night exist for US stocks only.")
def _home_state(d):
    t = d.home_times
    flags = {"open": t.state == OPEN, "before_open": t.state == PRE, "after_close": t.state == AFTER, "night": t.state == NIGHT}
    flags["closed"] = ~np.logical_or.reduce(list(flags.values()))
    return {k: np.where(t.covered, v.astype(float), np.nan) for k, v in flags.items()}


@register("home_clock", "Home exchange: minutes since the opening / until the close", HOME, outputs=("since_open", "until_close"), scale="time",
          description="Empty while it is closed." + _HOME_NOTE)
def _home_clock(d):
    t = d.home_times
    return {"since_open": np.where(t.covered, t.since_open, np.nan), "until_close": np.where(t.covered, t.until_close, np.nan)}


def _home_sessions(d) -> dict[str, np.ndarray]:
    """Prices of the regular sessions as each bar knows them: the last finished one, and the current (or latest) one so far."""
    t = d.home_times
    trading = (t.state == OPEN) & t.covered
    out = {k: np.full(len(d.close), np.nan) for k in ("last_close", "last_open", "open", "high", "low")}
    rows = np.flatnonzero(trading)
    if not len(rows):
        return out
    frame = pd.DataFrame({"o": d.open[rows], "h": d.high[rows], "l": d.low[rows], "c": d.close[rows]})
    g = frame.groupby(t.session[rows], sort=False)
    # A session of which the beginning is missing has no opening price. The first candle that opens after the opening counts.
    first = np.zeros(len(rows), dtype=bool)
    first[g.head(1).index] = True
    whole = pd.Series(np.where(first, t.since_open[rows] < max(d.step_minutes, 1), np.nan)).ffill().to_numpy() > 0
    out["open"][rows] = np.where(whole, g["o"].transform("first").to_numpy(), np.nan)
    out["high"][rows], out["low"][rows] = g["h"].cummax().to_numpy(), g["l"].cummin().to_numpy()
    ends = g["c"].last()
    begins = pd.Series(out["open"][rows]).groupby(t.session[rows], sort=False).first()
    out["last_close"][rows] = ends.shift(1).reindex(t.session[rows]).to_numpy()
    out["last_open"][rows] = begins.shift(1).reindex(t.session[rows]).to_numpy()
    # While it is closed, the session that ended last is the last finished one.
    latest = np.maximum.accumulate(np.where(trading, np.arange(len(trading)), -1))
    away = ~trading & (latest >= 0)
    out["last_close"][away], out["last_open"][away] = d.close[latest[away]], out["open"][latest[away]]
    for k in ("open", "high", "low"):
        out[k][away] = out[k][latest[away]]
    return out


@register("home_levels", "Home exchange: last close, and open / high / low of the latest session", HOME, outputs=("last_close", "open", "high", "low"),
          description="Prices of the contract during the home exchange's regular hours. The last close is that of the last finished session." + _HOME_NOTE)
def _home_levels(d):
    s_ = _home_sessions(d)
    return {k: s_[k] for k in ("last_close", "open", "high", "low")}


@register("home_move", "Home exchange: change since its close, opening gap, last session (%)", HOME, outputs=("since_close", "gap", "last_session"), scale="unbounded",
          description="since_close: price now against the last close. gap: first price after the opening against the close before, empty while closed. "
                      "last_session: from open to close of the last finished session." + _HOME_NOTE)
def _home_move(d):
    s_ = _home_sessions(d)
    trading = d.home_times.state == OPEN
    return {"since_close": (safe_div(d.close, s_["last_close"]) - 1) * 100,
            "gap": np.where(trading, (safe_div(s_["open"], s_["last_close"]) - 1) * 100, np.nan),
            "last_session": (safe_div(s_["last_close"], s_["last_open"]) - 1) * 100}


# ---- order flow (BTC, ETH) ------------------------------------------------------------------
def _of(d, name):
    if name not in d.orderflow:
        raise ValueError("order-flow data is only available for symbols with trade data (BTC, ETH)")
    return d.orderflow[name]


for _col, _label, _scale in (("delta", "Delta (aggressive buys - sells)", "unbounded"),
                              ("cum_delta", "Cumulative delta (daily)", "unbounded"),
                              ("buy_volume", "Aggressive buy volume", "volume"),
                              ("sell_volume", "Aggressive sell volume", "volume"),
                              ("buy_stack", "Stacked buy imbalances", "unbounded"),
                              ("sell_stack", "Stacked sell imbalances", "unbounded"),
                              ("poc", "Point of control (busiest price)", "price")):
    register(f"of_{_col}", _label, "Order flow", scale=_scale, orderflow=True)(lambda d, _c=_col: {"value": _of(d, _c)})
register("of_delta_pct", "Delta as % of volume", "Order flow", scale="unbounded", orderflow=True)(
    lambda d: {"value": safe_div(_of(d, "delta"), d.volume) * 100})
register("of_delta_sum", "Delta summed over N bars", "Order flow", [per(10)], scale="unbounded", orderflow=True)(
    lambda d, period: {"value": s(_of(d, "delta")).rolling(int(period), min_periods=int(period)).sum().to_numpy()})
register("of_delta_share", "Net aggressive share of volume over N bars", "Order flow", [per(10)], scale="unbounded", orderflow=True)(
    lambda d, period: {"value": safe_div(s(_of(d, "delta")).rolling(int(period)).sum().to_numpy(), s(d.volume).rolling(int(period)).sum().to_numpy())})
register("of_cum_delta_slope", "Cumulative delta change over N bars", "Order flow", [per(10)], scale="unbounded", orderflow=True)(
    lambda d, period: {"value": _of(d, "cum_delta") - shift(_of(d, "cum_delta"), int(period))})
register("of_poc_distance", "Close minus point of control", "Order flow", scale="unbounded", orderflow=True)(
    lambda d: {"value": d.close - _of(d, "poc")})


@register("of_absorption", "Heavy absorption (times the usual volume)", "Order flow", [per(20, 10, 200)], outputs=("low", "high"),
          scale="unbounded", orderflow=True,
          description="low: heavy selling at the bar's low that did not push the price on; high: heavy buying at its high. The value says how many "
                      "times the average of the N bars before; 0 when the price gave way. The chart marks 2.5 and more.")
def _absorption(d, period):
    out = {}
    for name, side in (("low", "sell"), ("high", "buy")):
        volume = _of(d, f"edge_{side}")
        usual = shift(s(volume).rolling(period, min_periods=10).mean().to_numpy(), 1)
        times = safe_div(volume, usual)
        out[name] = np.where(np.isnan(times), np.nan, np.where(_of(d, f"held_{side}") > 0, times, 0.0))
    return out


# ---- positioning and implied volatility (BTC, ETH; Phase 9) --------------------------------
# Values are aligned so a bar only sees what was public before it closed (altdata/service.py).
def _alt(d, name):
    if name not in d.alt:
        raise ValueError("positioning data (funding, open interest, long/short, DVOL) is only available for BTC and ETH")
    return d.alt[name]


def _z(x, n):
    return safe_div(x - sma(x, n), stdev(x, n))


def _funding_8h(d):
    return _alt(d, "alt_funding") * 100 * safe_div(8.0, _alt(d, "alt_funding_hours"))


def _bars_per_year(d) -> float:
    if len(d.index) < 2:
        return float("nan")
    step = float(np.median(np.diff(d.index.asi8))) / 1e9
    return 365 * 86400 / step if step > 0 else float("nan")


POS = "Positioning (crypto)"
register("alt_open_interest", "Open interest (coins)", POS, scale="volume", alt=("oi",))(lambda d: {"value": _alt(d, "alt_oi")})
register("alt_open_interest_usd", "Open interest (USD)", POS, scale="volume", alt=("oi",))(lambda d: {"value": _alt(d, "alt_oi_value")})
register("alt_oi_change", "Open interest change % over N bars", POS, [per(12)], scale="unbounded", alt=("oi",))(
    lambda d, period: {"value": safe_div(_alt(d, "alt_oi") - shift(_alt(d, "alt_oi"), int(period)), shift(_alt(d, "alt_oi"), int(period))) * 100})
register("alt_oi_zscore", "Open interest z-score over N bars", POS, [per(288, 3, 100000)], scale="unbounded", alt=("oi",))(
    lambda d, period: {"value": _z(_alt(d, "alt_oi"), period)})
register("alt_funding_8h", "Funding rate (% per 8 hours)", POS, scale="unbounded", alt=("funding",),
         description="Positive: longs pay shorts (longs crowded). Normalised to an 8-hour interval.")(lambda d: {"value": _funding_8h(d)})
register("alt_funding_annual", "Funding rate (annualised %)", POS, scale="unbounded", alt=("funding",))(
    lambda d: {"value": _funding_8h(d) * 3 * 365})
register("alt_funding_zscore", "Funding rate z-score over N bars", POS, [per(500, 3, 100000)], scale="unbounded", alt=("funding",))(
    lambda d, period: {"value": _z(_funding_8h(d), period)})
register("alt_top_account_ls", "Top traders: long/short ratio (accounts)", POS, scale="unbounded", alt=("metrics",))(
    lambda d: {"value": _alt(d, "alt_top_account_ls")})
register("alt_top_position_ls", "Top traders: long/short ratio (positions)", POS, scale="unbounded", alt=("metrics",))(
    lambda d: {"value": _alt(d, "alt_top_position_ls")})
register("alt_account_ls", "All accounts: long/short ratio", POS, scale="unbounded", alt=("metrics",),
         description="Above 1: more accounts long than short (the crowd).")(lambda d: {"value": _alt(d, "alt_account_ls")})
register("alt_ls_zscore", "All accounts long/short ratio z-score over N bars", POS, [per(288, 3, 100000)], scale="unbounded", alt=("metrics",))(
    lambda d, period: {"value": _z(_alt(d, "alt_account_ls"), period)})
register("alt_smart_vs_crowd", "Top traders vs crowd (log of position ratio / account ratio)", POS, scale="unbounded", alt=("metrics",),
         description="Positive: top traders are more long than the crowd of all accounts.")(
    lambda d: {"value": np.log(safe_div(_alt(d, "alt_top_position_ls"), _alt(d, "alt_account_ls")))})
register("alt_taker_ls", "Taker buy/sell volume ratio", POS, scale="unbounded", alt=("metrics",),
         description="Above 1: aggressive buying outweighed aggressive selling in the last 5 minutes.")(lambda d: {"value": _alt(d, "alt_taker_ls")})
register("alt_taker_ls_avg", "Taker buy/sell volume ratio, average over N bars", POS, [per(12)], scale="unbounded", alt=("metrics",))(
    lambda d, period: {"value": sma(_alt(d, "alt_taker_ls"), period)})
register("alt_dvol", "DVOL implied volatility (30-day, %)", POS, scale="unbounded", alt=("dvol",),
         description="Deribit's implied volatility index: the options market's expected volatility.")(lambda d: {"value": _alt(d, "alt_dvol")})
register("alt_dvol_change", "DVOL change over N bars (points)", POS, [per(24)], scale="unbounded", alt=("dvol",))(
    lambda d, period: {"value": _alt(d, "alt_dvol") - shift(_alt(d, "alt_dvol"), int(period))})


@register("alt_vol_premium", "Implied minus realised volatility (DVOL - realised, %)", POS, [per(288, 3, 100000)], scale="unbounded", alt=("dvol",),
          description="Positive: options price more movement than the last N bars delivered (fear premium).")
def _vol_premium(d, period):
    r = np.log(safe_div(d.close, shift(d.close)))
    realised = s(r).rolling(int(period), min_periods=int(period)).std().to_numpy() * np.sqrt(_bars_per_year(d)) * 100
    return {"value": _alt(d, "alt_dvol") - realised}


def compute(indicator_id: str, data: Data, params: dict) -> dict[str, np.ndarray]:
    ind = CATALOGUE[indicator_id]
    clean = {}
    for p in ind.params:
        value = params.get(p.name, p.default)
        if p.kind == "source":
            if value not in SOURCES:
                raise ValueError(f"{ind.label}: source must be one of {', '.join(SOURCES)}")
        elif p.kind == "market":
            if not isinstance(value, str) or not MARKET_NAME.fullmatch(value):
                raise ValueError(f"{ind.label}: name a market, for example BTC")
        else:
            value = float(value)
            if not p.minimum <= value <= p.maximum:
                raise ValueError(f"{ind.label}: {p.name} must be between {p.minimum:g} and {p.maximum:g}, got {value:g}")
            if p.kind == "int":
                value = int(round(value))
        clean[p.name] = value
    out = ind.fn(data, **clean)
    return {k: np.asarray(v, dtype="float64") for k, v in out.items()}


# ---- another market (D-150) ------------------------------------------------------------------
OTHER = "Another market"


def _other(d: Data, market: str) -> np.ndarray:
    values = d.others.get(market)
    if values is None:
        raise ValueError(f"The candles of {market} were not loaded.")
    return values


def _change(x, n):
    return (safe_div(x, shift(x, n)) - 1) * 100


def _other_link(d, market, period):
    own, theirs = s(_change(d.close, 1)), s(_change(_other(d, market), 1))
    out = own.rolling(int(period), min_periods=int(period)).corr(theirs).to_numpy()
    return {"value": np.where(np.abs(out) <= 1 + 1e-9, out, np.nan)}


def _other_distance(d, market, period):
    ratio = np.log(safe_div(d.close, _other(d, market)))
    return {"value": safe_div(ratio - sma(ratio, period), stdev(ratio, period))}


register("other_change", "Another market: change % over N bars", OTHER, [MARKET, per(12)], scale="unbounded", other=True,
         description="What the named market did, for rules such as: Bitcoin rose first.")(
    lambda d, market, period: {"value": _change(_other(d, market), int(period))})
register("other_above", "Another market: % above its average of N bars", OTHER, [MARKET, per(200, 2, 5000)], scale="unbounded", other=True,
         description="Above zero: the named market is above its own average, for example only buy while Bitcoin is.")(
    lambda d, market, period: {"value": (safe_div(_other(d, market), sma(_other(d, market), period)) - 1) * 100})
register("other_strength", "Ahead of another market: % over N bars", OTHER, [MARKET, per(24)], scale="unbounded", other=True,
         description="This market's change minus the named market's change. Above zero: this one is the stronger.")(
    lambda d, market, period: {"value": _change(d.close, int(period)) - _change(_other(d, market), int(period))})
register("other_link", "Link with another market (-1 to 1, over N bars)", OTHER, [MARKET, per(100, 10, 5000)], scale="oscillator", other=True,
         description="Correlation of the changes per candle. Near 1: they move together.")(_other_link)
register("other_distance", "Distance from another market (deviations, over N bars)", OTHER, [MARKET, per(100, 10, 5000)], scale="unbounded", other=True,
         description="How unusual the price of this market measured in the other one is, in standard deviations.")(_other_distance)


# ---- who holds the futures: CFTC reports (D-151) -----------------------------------------------
COT = "Futures positioning (CFTC)"


def _cot(d: Data, market: str, column: str) -> np.ndarray:
    values = d.cot.get(f"{market}:{column}")
    if values is None:
        raise ValueError(f"The CFTC report of {market} was not loaded.")
    return values


for _id, _label, _column, _text in (
        ("cot_spec", "Funds: net position, % of open contracts", "spec",
         "Hedge funds (commodities: managed money). Above zero: more long than short. Weekly report, used from its publication on."),
        ("cot_inst", "Asset managers or swap dealers: net %", "inst", "Asset managers in financial futures, swap dealers in commodities."),
        ("cot_dealer", "Dealers or producers: net %", "dealer", "Banks and dealers in financial futures, producers and merchants in commodities."),
        ("cot_small", "Small traders: net %", "small", "Positions too small to be reported one by one."),
        ("cot_spec_change", "Funds: change of the net % since the report before", "spec_chg", "Are the funds adding or taking off?"),
        ("cot_spec_z", "Funds: how unusual, in deviations of the last year", "spec_z", "Above 2 or below -2: far from what was usual in the last 12 months.")):
    register(_id, _label, COT, [MARKET], scale="unbounded", cot=True, description=_text)(
        lambda d, market, _c=_column: {"value": _cot(d, market, _c)})


# ---- the spot market next to the contract (D-152) ----------------------------------------------
SPOT = "Spot market (Binance)"


def _spot(d: Data, column: str) -> np.ndarray:
    values = d.spot.get(column)
    if values is None:
        raise ValueError("The spot candles were not loaded.")
    return values


def _premium(d):
    return (safe_div(d.close, _spot(d, "close")) - 1) * 100


def _summed(x, n):
    return s(x).rolling(int(n), min_periods=int(n)).sum().to_numpy()


register("spot_premium", "Contract above spot, %", SPOT, scale="unbounded", spot=True,
         description="Above zero: the perpetual contract is dearer than the coin itself, its buyers are the more eager ones.")(
    lambda d: {"value": _premium(d)})
register("spot_premium_z", "Contract above spot: how unusual, over N bars", SPOT, [per(168, 10, 5000)], scale="unbounded", spot=True,
         description="Above 2 or below -2: the gap between contract and spot is far from what was usual.")(
    lambda d, period: {"value": safe_div(_premium(d) - sma(_premium(d), period), stdev(_premium(d), period))})
register("spot_volume_share", "Spot's share of all trading, % over N bars", SPOT, [per(24)], scale="oscillator", spot=True,
         description="How much of the trading in spot and contract together was done on the spot market.")(
    lambda d, period: {"value": 100 * safe_div(_summed(_spot(d, "volume"), period), _summed(_spot(d, "volume") + d.volume, period))})
register("spot_buy_share", "Spot: share bought by takers, % over N bars", SPOT, [per(24)], scale="oscillator", spot=True,
         description="Above 50: more of the spot trading was started by buyers than by sellers.")(
    lambda d, period: {"value": 100 * safe_div(_summed(_spot(d, "buy"), period), _summed(_spot(d, "volume"), period))})


# ---- money, mood and attention (D-153, D-154, D-155) -----------------------------------------
LIQUIDITY = "Dollar liquidity (Federal Reserve and Treasury)"
MOOD = "Mood and attention"


def _money(d: Data, key: str) -> np.ndarray:
    values = d.money.get(key)
    if values is None:
        raise ValueError("The outside figures for this measure were not loaded.")
    return values


def _ago(d: Data, values: np.ndarray, days: int) -> np.ndarray:
    """What the value was `days` calendar days before each bar; NaN where the bars do not reach back that far."""
    past = d.index.searchsorted(d.index - pd.Timedelta(days=int(days)), side="right") - 1
    return np.where(past >= 0, values[np.maximum(past, 0)], np.nan)


def days_(default: int):
    return P("days", "int", default, 1, 365, label="calendar days")


register("liq_net_change", "Dollar liquidity: change % over N days", LIQUIDITY, [days_(28)], scale="unbounded", money="liquidity",
         description="The Fed's securities less the Treasury's cash and the reverse repo: how much this changed. A calculation of this app.")(
    lambda d, days: {"value": (safe_div(_money(d, "net"), _ago(d, _money(d, "net"), days)) - 1) * 100})
register("liq_tga_change", "Treasury's cash account: change in $ billions over N days", LIQUIDITY, [days_(28)], scale="unbounded", money="liquidity",
         description="Rising: the Treasury takes money out of the system. Falling: it pays it out.")(
    lambda d, days: {"value": _money(d, "tga") - _ago(d, _money(d, "tga"), days)})
register("liq_rrp", "Reverse repo at the Fed, $ billions", LIQUIDITY, scale="unbounded", money="liquidity",
         description="What money funds park at the Fed overnight.")(lambda d: {"value": _money(d, "rrp")})
register("fear_greed", "Fear & greed index (0 to 100)", MOOD, scale="oscillator", money="fear",
         description="Index of the crypto market by alternative.me: 0 extreme fear, 100 extreme greed.")(lambda d: {"value": _money(d, "fear")})
register("fear_greed_change", "Fear & greed: change in points over N days", MOOD, [days_(7)], scale="unbounded", money="fear",
         description="How fast the mood turned (alternative.me).")(lambda d, days: {"value": _money(d, "fear") - _ago(d, _money(d, "fear"), days)})


def _attention(d: Data, market: str, days: int) -> dict:
    s_ = pd.Series(_money(d, f"wiki:{market}"), index=d.index)
    out = (s_.rolling("7D").mean() / s_.rolling(f"{int(days)}D").mean() - 1) * 100
    enough = (d.index - d.index[0]) >= pd.Timedelta(days=int(days)) if len(d.index) else np.zeros(0, dtype=bool)
    return {"value": np.where(enough & s_.notna().to_numpy(), out.to_numpy(), np.nan)}


register("wiki_attention", "Attention: Wikipedia views of the last 7 days, % above their N-day average", MOOD,
         [MARKET, P("days", "int", 90, 14, 365, label="calendar days")], scale="unbounded", money="wiki",
         description="Above zero: more people than usual read about this market. Needs candles that reach N days back.")(_attention)


def choice_count() -> int:
    """Indicator choices offered in the combo boxes (one per indicator output)."""
    return sum(len(ind.outputs) for ind in CATALOGUE.values())
