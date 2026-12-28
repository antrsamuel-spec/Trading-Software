"""Many ideas at once, and what luck alone would have shown (D-148).

Every idea of the library is measured like a single condition (research/events.py). The question is not "which one looks
best", because one always does. The question is whether the best ones look better than the best ones of pure luck would.

Luck is measured, not assumed: the cases of ALL ideas are slid along the price history together, by the same distance. The
ideas keep their own patterns and their kinship (ten kinds of "price is high" stay ten kinds of "price is high"), only the
link to what followed is broken. Up to 2,000 distances give 2,000 worlds in which none of the ideas can work. From them:
  needed |z|       the best idea of such a world beats this in 1 of 20 worlds (White's reality check, 2000)
  by luck          how many ideas look good (p <= 0.05) in such a world: 1 of 20 on average, and the number in the luckiest worlds
  luck per rank    what the best, second best, ... idea of such a world shows: the grey band of the picture

False discoveries (Benjamini and Hochberg, 1995): p-values from smallest to largest, q_i = min over j >= i of p_j * K / j.
Among all ideas with q <= 0.10 about one in ten is expected to be luck.

The unseen part is not used for any of this. It answers one question afterwards: how many ideas kept their direction? With
no edge anywhere that is about half of them.
"""
from __future__ import annotations

import numpy as np

from .events import MAX_HOLD, MIN_IN, MIN_OUT, Board, Loaded, measure, net
from .ideas import IDEAS, Idea, usable
from .signal import required_t

WORLDS = 2000
MAX_TESTS = 400


def false_discovery(p: np.ndarray) -> np.ndarray:
    """Benjamini-Hochberg q-values, in the order of `p`."""
    k = len(p)
    order = np.argsort(p, kind="stable")
    raw = p[order] * k / np.arange(1, k + 1)
    out = np.empty(k)
    out[order] = np.minimum(np.minimum.accumulate(raw[::-1])[::-1], 1.0)
    return out


def scan(loaded: list[Loaded], holds: list[int], *, groups: list[str] | None = None, compare: str = "any", count: str = "every",
         oos_fraction: float = 0.3, minutes: float = 60, positioning: bool = False, ideas: list[Idea] | None = None) -> dict:
    holds = sorted({int(h) for h in holds})
    if not holds or holds[0] < 1 or holds[-1] > MAX_HOLD:
        raise ValueError(f"The holding times must be whole numbers of candles from 1 to {MAX_HOLD}.")
    home = all(m.spec.session.home is not None for m in loaded)
    chosen = [i for i in (ideas if ideas is not None else IDEAS) if (not groups or i.group in groups) and usable(i, minutes, home, positioning)]
    if not chosen:
        raise ValueError("None of these ideas can be tested with these candles and markets.")
    if len(chosen) * len(holds) > MAX_TESTS:
        raise ValueError(f"At most {MAX_TESTS} tests at once: choose fewer groups or holding times.")
    board = Board(loaded, compare, oos_fraction)
    near, worlds = holds[-1] + 1, None                    # the same positions for every idea, so that a world is one distance
    rows, table, skipped = [], [], []
    for idea in chosen:
        try:
            board.use(idea.section)
        except ValueError as exc:
            skipped.append({"name": idea.name, "why": str(exc)})
            continue
        now = [m.symbol for k, m in enumerate(board.markets) if len(board.on[k]) and bool(board.on[k][-1])]    # at the newest complete candle
        for h in holds:
            cases, funding = board.cases(h, count), board.funding(h)
            first, chance = measure(board, h, count, "in_sample", cases, funding, full=False, near=near)
            rest, _ = measure(board, h, count, "out_of_sample", cases, funding, full=False)
            if chance is None or first["count"] < MIN_IN or not chance.sd:
                skipped.append({"name": idea.name, "why": f"only {first['count']} cases in the first part"})
                continue
            sign = 1 if first["diff_bps"] >= 0 else -1
            if worlds is None:
                worlds = np.unique(np.linspace(0, len(chance.luck), min(WORLDS, len(chance.luck)), endpoint=False).astype(np.int64))
            table.append(np.nan_to_num((chance.luck[worlds] - chance.center) / chance.sd))
            enough = rest["count"] >= MIN_OUT
            rows.append({"id": idea.id, "group": idea.group, "name": idea.name, "section": idea.section, "now": now, "hold": h, "direction": "up" if sign > 0 else "down",
                         "count": first["count"], "diff_bps": first["diff_bps"], "z": first["z"], "p": first["p"], "net_bps": net(first, sign),
                         "unseen_count": rest["count"], "unseen_diff_bps": rest["diff_bps"] if enough else None, "unseen_z": rest["z"] if enough else None,
                         "unseen_net_bps": net(rest, sign) if enough else None,
                         "kept": bool(np.sign(rest["diff_bps"]) == sign) if enough and rest["diff_bps"] is not None else None})
    if not rows:
        raise ValueError("No idea has enough cases in this period. Choose a longer period or more markets.")
    q = false_discovery(np.array([r["p"] for r in rows]))
    world = np.abs(np.vstack(table))                      # ideas x worlds
    top = world.max(axis=0)
    lucky = (world >= np.percentile(world, 95, axis=1, keepdims=True)).sum(axis=0)
    needed = float(np.percentile(top, 95))
    ranks = -np.sort(-world, axis=0)
    for r, x in zip(rows, q):
        r["q"] = float(x)
        r["stands_out"] = bool(abs(r["z"]) >= needed)
    rows.sort(key=lambda r: -abs(r["z"]))
    real = np.array([abs(r["z"]) for r in rows])
    good, known = [r for r in rows if r["p"] <= 0.05], [r for r in rows if r["kept"] is not None]
    kept_good = [r for r in good if r["kept"] is not None]
    return {
        "markets": [m.symbol for m in loaded], "bars": board.n, "window": {"start": board.grid[0].isoformat(), "end": board.grid[-1].isoformat(), "split": board.grid[board.cut].isoformat()},
        "holds": holds, "compare": compare, "count": count, "tests": len(rows), "rows": rows, "skipped": skipped, "cost_bps": float(np.mean(board.cost)),
        "needed_z": needed, "needed_z_plain": required_t(len(rows)), "worlds": int(len(worlds)),
        "best_p": float((top >= real[0] - 1e-9).mean()),
        "found": {"passed": len(good), "luck_mean": float(lucky.mean()), "luck_high": float(np.percentile(lucky, 95)), "stand_out": int((real >= needed).sum()),
                  "low_q": int((q <= 0.10).sum())},
        "unseen": {"kept": sum(r["kept"] for r in known), "of": len(known), "good_kept": sum(r["kept"] for r in kept_good), "good_of": len(kept_good),
                   "good_earned": sum((r["unseen_net_bps"] or 0) > 0 for r in kept_good)},
        "luck": {"real": real.tolist(), "mean": ranks.mean(axis=1).tolist(), "low": np.percentile(ranks, 5, axis=1).tolist(), "high": np.percentile(ranks, 95, axis=1).tolist()},
    }
