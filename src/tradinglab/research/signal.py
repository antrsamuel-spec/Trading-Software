"""Signal research lab (D-081): does a feature predict future returns? Formulas spelled out.

Forward return, horizon h bars, measured the way the engine trades: the decision is made
at bar t's close, entry is bar t+1's OPEN, exit is bar t+1+h's OPEN:
    r_h(t) = open[t+1+h] / open[t+1] - 1          (reported in basis points, 1 bp = 0.01%)

Split: the first (1 - oos_fraction) of bars is in-sample (IS), the rest out-of-sample (OOS).
Buckets: quantile edges of the feature are computed on IS only and applied unchanged to
OOS, so the OOS numbers never use OOS information.

Information coefficient (IC): Spearman rank correlation between the feature at t and
r_h(t). t-statistic: t = IC * sqrt((n - 2) / (1 - IC^2)) using the IC of all observations but
n = the number of NON-OVERLAPPING observations (every h-th bar): overlapping h-bar returns share
bars, so they carry about 1/h as much independent information. (An IC computed on the thinned
sample alone could even have the opposite sign; F-052.)
Bucket t-statistics likewise use non-overlapping samples.

Stability: IC computed per calendar week (per day if the window is shorter than 8 weeks);
mean, share of periods with the IC's sign, and the cumulative IC over time.

Multiple testing (Bonferroni): after trying N signals, a result needs
|t| >= Phi^-1(1 - 0.025 / N) to be significant at 5%.

Costs: one round trip (commission both sides + 1 tick of slippage both sides, the
backtest's standard costs) expressed in basis points of the median price. A long/short
spread between the top and bottom bucket that is smaller than this cannot be traded profitably.
"""
from __future__ import annotations

import math
from statistics import NormalDist

import numpy as np
import pandas as pd

from ..backtest.config import ExecutionConfig
from ..builder.strategy import build_data, operand_values
from ..contracts import ContractSpec

NORMAL = NormalDist()
DEFAULT_HORIZONS = (1, 3, 6, 12, 24)
MIN_OBSERVATIONS = 50


def forward_returns(open_: np.ndarray, h: int) -> np.ndarray:
    n = len(open_)
    out = np.full(n, np.nan)
    if n > h + 1:
        entry = open_[1:n - h]
        exit_ = open_[1 + h:]
        out[: n - 1 - h] = exit_ / entry - 1.0
    return out * 1e4  # basis points


def spearman(x: np.ndarray, y: np.ndarray) -> float | None:
    ok = np.isfinite(x) & np.isfinite(y)
    if ok.sum() < 3:
        return None
    rx = pd.Series(x[ok]).rank().to_numpy()
    ry = pd.Series(y[ok]).rank().to_numpy()
    if rx.std() == 0 or ry.std() == 0:
        return None
    return float(np.corrcoef(rx, ry)[0, 1])


def ic_t(ic: float | None, n: int) -> float | None:
    if ic is None or n < 3:
        return None
    ic = max(min(ic, 0.999999), -0.999999)  # a perfect correlation would give an infinite t
    return ic * math.sqrt((n - 2) / (1 - ic * ic))


def required_t(trials: int) -> float:
    return NORMAL.inv_cdf(1 - 0.025 / max(trials, 1))


def bucket_edges(x: np.ndarray, buckets: int) -> np.ndarray:
    finite = x[np.isfinite(x)]
    return np.unique(np.quantile(finite, np.linspace(0, 1, buckets + 1)[1:-1])) if len(finite) else np.array([])


def assign(x: np.ndarray, edges: np.ndarray) -> np.ndarray:
    out = np.searchsorted(edges, x, side="right").astype("float64")
    out[~np.isfinite(x)] = np.nan
    return out


def bucket_stats(bucket: np.ndarray, r: np.ndarray, h: int, count: int) -> list[dict]:
    rows = []
    sample = np.zeros(len(r), dtype=bool)
    sample[::max(h, 1)] = True
    for b in range(count):
        m = (bucket == b) & np.isfinite(r)
        vals = r[m]
        nov = r[m & sample]
        t = None
        if len(nov) > 2 and nov.std(ddof=1) > 0:
            t = float(nov.mean() / (nov.std(ddof=1) / math.sqrt(len(nov))))
        rows.append({"bucket": b + 1, "count": int(m.sum()), "mean_bps": float(vals.mean()) if len(vals) else None,
                     "median_bps": float(np.median(vals)) if len(vals) else None,
                     "hit_rate": float((vals > 0).mean()) if len(vals) else None, "t_stat": t})
    return rows


def round_trip_cost_bps(spec: ContractSpec, config: ExecutionConfig, price: float) -> float:
    slip = 2 * config.slippage_ticks * spec.tick_size / price * 1e4
    if spec.commission_model == "percent":
        rate = config.commission_rate_per_side if config.commission_rate_per_side is not None else spec.commission_rate_per_side
        return 2 * rate * 1e4 + slip
    return 2 * config.commission_per_contract_per_side / (price * spec.point_value) * 1e4 + slip


def periods(index: pd.DatetimeIndex) -> tuple[pd.Series, str]:
    span_days = (index[-1] - index[0]).days if len(index) else 0
    freq = "W" if span_days >= 56 else "D"
    labels = index.tz_convert("UTC").tz_localize(None).to_period(freq).astype(str)
    return pd.Series(labels, index=range(len(index))), freq


def analyse(bars: pd.DataFrame, feature: dict, spec: ContractSpec, config: ExecutionConfig,
            horizons=DEFAULT_HORIZONS, buckets: int = 5, oos_fraction: float = 0.3, trials: int = 1) -> dict:
    if not 2 <= buckets <= 10:
        raise ValueError("buckets must be between 2 and 10")
    if not 0.1 <= oos_fraction <= 0.5:
        raise ValueError("the out-of-sample share must be between 10% and 50%")
    horizons = sorted({int(h) for h in horizons})
    if not horizons or horizons[0] < 1 or horizons[-1] > 1000:
        raise ValueError("horizons must be whole numbers of bars from 1 to 1000")
    data = build_data(bars, spec)
    x = operand_values(feature, data, {})
    open_ = bars["open"].to_numpy(dtype="float64")
    n = len(bars)
    cut = int(n * (1 - oos_fraction))
    is_mask = np.arange(n) < cut
    edges = bucket_edges(x[is_mask], buckets)
    bucket = assign(x, edges)
    count = len(edges) + 1
    finite_x = np.isfinite(x)
    if finite_x[is_mask].sum() < MIN_OBSERVATIONS or finite_x[~is_mask].sum() < 10:
        raise ValueError(f"The feature has too few values in this window ({int(finite_x.sum())}); "
                         "choose a longer window or a shorter indicator period.")
    if count < 2:
        raise ValueError("The feature barely varies in-sample, so it cannot be split into buckets.")
    price = float(np.nanmedian(bars["close"]))
    cost = round_trip_cost_bps(spec, config, price)
    bar_t = required_t(trials)
    period_label, period_freq = periods(pd.DatetimeIndex(bars.index))
    local_hours = pd.DatetimeIndex(bars.index).tz_convert(spec.session.timezone).hour.to_numpy()

    results = []
    for h in horizons:
        r = forward_returns(open_, h)
        sample = np.zeros(n, dtype=bool)
        sample[::h] = True
        row = {"horizon": h}
        for name, mask in (("in_sample", is_mask), ("out_of_sample", ~is_mask), ("all", np.ones(n, dtype=bool))):
            ic = spearman(x[mask], r[mask])
            nov = mask & sample & np.isfinite(x) & np.isfinite(r)
            stats = bucket_stats(bucket[mask], r[mask], h, count)
            top, bottom = stats[-1]["mean_bps"], stats[0]["mean_bps"]
            row[name] = {"ic": ic, "n": int((mask & np.isfinite(x) & np.isfinite(r)).sum()),
                         "n_independent": int(nov.sum()), "t_stat": ic_t(ic, int(nov.sum())),
                         "buckets": stats,
                         "spread_bps": (top - bottom) if top is not None and bottom is not None else None}
        # Stability: IC per period over the whole window.
        frame = pd.DataFrame({"p": period_label.to_numpy(), "x": x, "r": r})
        per = [(p, spearman(g["x"].to_numpy(), g["r"].to_numpy())) for p, g in frame.groupby("p", sort=True)]
        per = [(p, ic) for p, ic in per if ic is not None]
        ics = np.array([ic for _, ic in per])
        sign = np.sign(row["all"]["ic"] or 0)
        row["stability"] = {"periods": len(per), "period": "week" if period_freq == "W" else "day",
                            "mean_ic": float(ics.mean()) if len(ics) else None,
                            "same_sign_pct": float((np.sign(ics) == sign).mean() * 100) if len(ics) and sign else None,
                            "cumulative": [{"period": p, "ic": float(c)} for (p, _), c in zip(per, np.cumsum(ics))]}
        by_hour = []
        for hour in range(24):
            m = local_hours == hour
            if m.sum() >= 30:
                by_hour.append({"hour": hour, "ic": spearman(x[m], r[m]), "n": int(m.sum())})
        row["by_hour"] = by_hour
        row["verdict"] = verdict(row, bar_t, cost)
        results.append(row)

    best = max(results, key=lambda r: abs(r["in_sample"]["t_stat"] or 0))
    return {
        "bars": n, "in_sample_bars": cut, "out_of_sample_bars": n - cut,
        "window": {"start": bars.index[0].isoformat(), "end": bars.index[-1].isoformat(),
                   "split": bars.index[cut].isoformat() if cut < n else None},
        "edges": [float(e) for e in edges], "buckets": count,
        "feature_coverage_pct": float(finite_x.mean() * 100),
        "round_trip_cost_bps": cost, "trials": trials, "required_t": bar_t,
        "horizons": results, "best_horizon": best["horizon"], "summary": best["verdict"],
    }


def verdict(row: dict, bar_t: float, cost: float) -> dict:
    ins, oos = row["in_sample"], row["out_of_sample"]
    t = ins["t_stat"] or 0.0
    same_sign = ins["ic"] is not None and oos["ic"] is not None and np.sign(ins["ic"]) == np.sign(oos["ic"]) and oos["ic"] != 0
    spread = abs(oos["spread_bps"]) if oos["spread_bps"] is not None else 0.0
    significant = abs(t) >= bar_t
    beats_cost = spread > cost
    if significant and same_sign and beats_cost:
        level, text = "promising", ("Significant in-sample after the multiple-testing correction, same direction out-of-sample, "
                                    "and the out-of-sample spread exceeds one round trip of costs. Worth building into a strategy and testing for robustness.")
    elif significant and same_sign:
        level, text = "too_small", ("Real-looking and consistent out-of-sample, but the out-of-sample spread is smaller than "
                                    "the cost of one round trip: not tradable on its own. Could still work as a filter.")
    elif significant:
        level, text = "unstable", "Significant in-sample but it reverses or vanishes out-of-sample: likely overfit or a regime change."
    else:
        level, text = "noise", (f"In-sample |t| = {abs(t):.2f} is below the {bar_t:.2f} needed after the number of signals tried: "
                                "not distinguishable from noise.")
    direction = None
    if ins["ic"] is not None and ins["ic"] != 0:
        direction = "higher values were followed by higher returns" if ins["ic"] > 0 else "higher values were followed by lower returns"
    return {"level": level, "text": text, "direction": direction, "significant": significant,
            "out_of_sample_same_sign": bool(same_sign), "beats_costs": bool(beats_cost)}
