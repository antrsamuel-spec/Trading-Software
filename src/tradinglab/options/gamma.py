"""Gamma exposure (GEX) estimates from an options chain. EVERY OUTPUT IS AN ESTIMATE.

The price is the exchange's index. Every expiry is priced on its own futures price:
S = index x basis, basis = that future / index (1 where not given).

Per option (Black-Scholes, rate 0, time in 365-day years, implied volatility from
the exchange's mark):
    gamma  = N'(d1) / (S * sigma * sqrt(T))          change in delta per $1 move
    GEX    = gamma * open interest * contract size * S^2 * 0.01
           = dollars of delta change for a 1% move in the underlying

Sign convention (an ASSUMPTION about who holds the options, not an observation):
dealers are assumed long the calls and short the puts that customers hold, so
call GEX counts positive and put GEX negative. Real positioning is unknown.

Derived levels:
  zero gamma  where total GEX changes sign as the price moves (IVs held fixed)
  call wall   strike with the largest positive call GEX
  put wall    strike with the largest negative put GEX
"""
from __future__ import annotations

import math
from dataclasses import asdict, dataclass

import numpy as np
import pandas as pd

YEAR_SECONDS = 365.0 * 24 * 3600
ASSUMPTIONS = [
    "ESTIMATE ONLY: real dealer positioning is not public; these levels are a model, not observed data.",
    "Dealers are assumed long the calls and short the puts that customers hold (calls count +, puts -).",
    "Gamma from Black-Scholes with the exchange's mark implied volatility, interest rate 0, 365-day year.",
    "The price shown is Deribit's index; each expiry's gamma is taken at its own futures price (index x basis).",
    "GEX = gamma x open interest x contract size x price^2 x 1%: dollars of hedging per 1% move.",
    "The zero-gamma level re-prices every option at other underlying prices with implied volatility held fixed.",
]


def bs_gamma(spot: np.ndarray | float, strike, vol, years) -> np.ndarray:
    spot, strike, vol, years = (np.asarray(x, dtype="float64") for x in (spot, strike, vol, years))
    with np.errstate(divide="ignore", invalid="ignore"):
        root = vol * np.sqrt(years)
        d1 = (np.log(spot / strike) + 0.5 * vol * vol * years) / root
        gamma = np.exp(-0.5 * d1 * d1) / math.sqrt(2 * math.pi) / (spot * root)
    return np.where((years > 0) & (vol > 0) & np.isfinite(gamma), gamma, 0.0)


def gex(chain: pd.DataFrame, spot: float) -> np.ndarray:
    """Signed GEX per option at underlying price ``spot`` (vectorised)."""
    if "basis" in chain.columns:
        spot = spot * chain["basis"].to_numpy(dtype="float64")
    gamma = bs_gamma(spot, chain["strike"], chain["iv"], chain["years"])
    sign = np.where(chain["type"].to_numpy() == "call", 1.0, -1.0)
    return sign * gamma * chain["open_interest"].to_numpy() * chain["contract_size"].to_numpy() * spot * spot * 0.01


@dataclass(frozen=True)
class GammaLevels:
    spot: float
    total_gex: float
    zero_gamma: float | None
    call_wall: float | None
    put_wall: float | None
    by_strike: list[dict]
    profile: list[dict]          # total GEX at hypothetical prices
    options_used: int
    expiries: list[str]

    def to_dict(self) -> dict:
        return asdict(self)


def zero_gamma_level(chain: pd.DataFrame, spot: float, span: float = 0.2, steps: int = 161) -> tuple[float | None, list[dict]]:
    prices = np.linspace(spot * (1 - span), spot * (1 + span), steps)
    totals = np.array([gex(chain, p).sum() for p in prices])
    profile = [{"price": float(p), "total_gex": float(t)} for p, t in zip(prices, totals)]
    k = np.where(np.sign(totals[:-1]) * np.sign(totals[1:]) < 0)[0]
    if len(k) == 0:
        return None, profile
    # Every crossing by linear interpolation between grid points; the one nearest today's price counts (F-107).
    crossings = prices[k] - totals[k] * (prices[k + 1] - prices[k]) / (totals[k + 1] - totals[k])
    return float(crossings[np.argmin(np.abs(crossings - spot))]), profile


def gamma_levels(chain: pd.DataFrame, spot: float) -> GammaLevels:
    """chain columns: strike, type ('call'/'put'), iv (decimal), years, open_interest, contract_size, expiry."""
    chain = chain[(chain["open_interest"] > 0) & (chain["years"] > 0) & (chain["iv"] > 0)].copy()
    if chain.empty:
        return GammaLevels(spot, 0.0, None, None, None, [], [], 0, [])
    chain["gex"] = gex(chain, spot)
    chain["call_gex"] = np.where(chain["type"] == "call", chain["gex"], 0.0)
    chain["put_gex"] = np.where(chain["type"] == "put", chain["gex"], 0.0)
    chain["call_oi"] = np.where(chain["type"] == "call", chain["open_interest"], 0.0)
    chain["put_oi"] = np.where(chain["type"] == "put", chain["open_interest"], 0.0)
    per = chain.groupby("strike").agg(call_gex=("call_gex", "sum"), put_gex=("put_gex", "sum"),
                                      net_gex=("gex", "sum"), call_oi=("call_oi", "sum"), put_oi=("put_oi", "sum"))
    call_wall = float(per["call_gex"].idxmax()) if (per["call_gex"] > 0).any() else None
    put_wall = float(per["put_gex"].idxmin()) if (per["put_gex"] < 0).any() else None
    zero, profile = zero_gamma_level(chain, spot)
    by_strike = [{"strike": float(k), **{c: float(v) for c, v in row.items()}} for k, row in per.iterrows()]
    return GammaLevels(spot, float(chain["gex"].sum()), zero, call_wall, put_wall, by_strike, profile,
                       len(chain), sorted(chain["expiry"].unique().tolist()))
