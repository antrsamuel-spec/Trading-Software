"""What the laboratory for conditions says about known ideas: the numbers that the lessons of phase 60 quote (D-147, D-148).

    python scripts/condition_study.py fetch <folder>            # hourly candles and payments, about ten minutes: Binance allows only so much a minute
    python scripts/condition_study.py report <folder> [part]    # one part or all of them, each less than a minute

honest     how often the test calls prices without any edge a discovery, against the usual t-test
rsi        RSI(14) falls below 30, held for 12 hours
fall       a fall of more than 3 % within an hour: bunched cases, giants, the usual formula
scan       129 ideas at once, on coins and on shares
again      do the best ideas of one year come back in the next
thursday   the bad Thursday, and the two years before it
hours      21:00 to 23:00 UTC, printed by Padysak and Vojtko on data to February 2022, on newer prices
journey    a new high of 200 candles: the years after it was found, twenty coins it was never tried on, and the three years before

The same functions as in the app. The days end with END, so that the result stays the same.
"""
from __future__ import annotations

import pickle
import sys
import time
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
sys.path.insert(0, str(ROOT / "src"))

import numpy as np  # noqa: E402
import pandas as pd  # noqa: E402

from tradinglab.research.events import Board, Loaded, measure, study  # noqa: E402
from tradinglab.research.ideas import IDEAS, ind, rule  # noqa: E402
from tradinglab.research.scan import scan  # noqa: E402

BEFORE, START, SHARES_FROM, END = "2020-12-25", "2023-12-25", "2025-12-25", "2026-12-25"
YEARS = [("2023-12-25", "2024-12-25"), ("2024-12-25", "2025-12-25"), ("2025-12-25", "2026-12-25")]
EARLIER = [("2020-12-25", "2021-12-25"), ("2021-12-25", "2022-12-25"), ("2022-12-25", "2023-12-25")]   # never used before the last test
COINS = "BTC ETH SOL XRP BNB DOGE ADA LINK AVAX LTC BCH SUI".split()
FRESH = "DOT ATOM NEAR FIL ETC UNI AAVE TRX XLM APT ARB OP INJ SAND GALA ICP HBAR ALGO VET THETA".split()   # never used before the last test
SHARES = "NVDA TSLA MSTR COIN MU SNDK INTC AMZN META GOOGL AMD PLTR".split()
PAUSE = 12.0      # seconds between two markets: three years of hours are 18 requests of weight 10, and funding


def idea(name: str) -> dict:
    return next(i for i in IDEAS if i.name == name).section


def always(*rules) -> dict:
    return {"mode": "all", "rules": list(rules)}


# ---- candles --------------------------------------------------------------------------------------
def fetch(folder: Path) -> None:
    from tradinglab.api.backtest_routes import BacktestRequest, _config, _load, with_payments
    from tradinglab.browser import connect_markets, create_browser_app
    app = create_browser_app()
    connect_markets(app)
    state = app.state
    folder.mkdir(parents=True, exist_ok=True)
    for names, start, end, tail in ((COINS + FRESH, START, END, ""), (SHARES, SHARES_FROM, END, ""), (COINS, BEFORE, START, "-before")):
        for name in names:
            to = folder / f"{name}{tail}.pkl"
            if to.exists():
                continue
            began = time.time()
            body = BacktestRequest(symbol=name, interval="1h", source="binance", start=f"{start}T00:00:00Z", end=f"{end}T00:00:00Z")
            spec, data, bars = _load(state.service, body, 365)
            data, bars = with_payments(state, spec, data, bars, "1h", "binance")
            to.write_bytes(pickle.dumps((name, bars, spec, _config(state.execution_config, body))))
            print(name + tail, len(bars), "candles from", bars.index[0].date(), flush=True)
            time.sleep(max(0.0, PAUSE - (time.time() - began)))


class Shelf:
    def __init__(self, folder: Path):
        self.folder = folder

    def get(self, names: list[str], start: str | None = None, end: str | None = None, tail: str = "") -> list[Loaded]:
        out = []
        for name in names:
            _, bars, spec, config = pickle.loads((self.folder / f"{name}{tail}.pkl").read_bytes())
            if start:
                bars = bars[bars.index >= pd.Timestamp(start, tz="UTC")]
            if end:
                bars = bars[bars.index < pd.Timestamp(end, tz="UTC")]
            if len(bars) >= 1000:   # a coin that did not exist yet
                out.append(Loaded(name, bars, spec, config))
        return out


# ---- one line per result ----------------------------------------------------------------------------
def say(name: str, out: dict, part: str = "all") -> None:
    a = out["main"][part]
    print(f"{name:44s} {a['count']:6d} cases, after a case {a['mean_bps'] / 100:+.3f} %, any moment {a['any_bps'] / 100:+.3f} %, difference {a['diff_bps'] / 100:+.3f} %, "
          f"z {a['z']:+.2f}, chance {a['p']:.3f}, higher {a['up_share']:.1%} against {a['any_up_share']:.1%}, left {a['net_bps'] / 100:+.3f} %")


def say_scan(name: str, out: dict) -> None:
    f, u, best = out["found"], out["unseen"], out["rows"][0]
    print(f"{name}: {out['tests']} ideas, {f['passed']} pass 5 % (luck {f['luck_mean']:.1f}, up to {f['luck_high']:.0f}), needed |z| {out['needed_z']:.2f} (Bonferroni {out['needed_z_plain']:.2f}), "
          f"{f['stand_out']} stand out; unseen: {u['kept']} of {u['of']} kept their direction; best: {best['name']} {best['diff_bps'] / 100:+.2f} % z {best['z']:+.2f}, unseen {best['unseen_diff_bps'] / 100:+.2f} %, "
          f"left {best['unseen_net_bps'] / 100:+.2f} %")


# ---- the parts ----------------------------------------------------------------------------------------
def honest(shelf: Shelf, runs: int = 250) -> None:
    """Prices without any edge. A test at 5 % should call 5 of 100 of them a discovery."""
    _, _, spec, config = pickle.loads((shelf.folder / "BTC.pkl").read_bytes())
    ideas = [idea(n) for n in ("RSI falls below 30", "New high of 20 candles", "Closes above the 50-candle average", "Giant candle up (3 times the usual range)", "The candle of 14:00", "Closes below the lower Bollinger band",
                               "4 closes in a row up")]

    def prices(kind: str, seed: int, n: int = 4000) -> pd.DataFrame:
        rng = np.random.default_rng(seed)
        e = rng.standard_normal(n)
        if kind == "even":
            r = e * 0.004
        elif kind == "giant moves":
            r = rng.standard_t(3, n) * 0.003
        elif kind == "bunched":                                 # GARCH(1,1): a wild hour is followed by wild hours
            r, v = np.empty(n), 1.6e-5
            for i in range(n):
                r[i] = np.sqrt(v) * e[i]
                v = 8e-7 + 0.10 * r[i] ** 2 + 0.85 * v
        else:
            r = e * 0.004 + 0.0004
        c = 100 * np.exp(np.cumsum(r))
        o, w = np.concatenate([[c[0]], c[:-1]]), np.abs(rng.normal(0, 0.002, (2, n)))
        at = pd.date_range("2026-01-01", periods=n, freq="1h", tz="UTC").as_unit("ns")
        return pd.DataFrame({"open": o, "high": np.maximum(o, c) * (1 + w[0]), "low": np.minimum(o, c) * (1 - w[1]), "close": c, "volume": rng.lognormal(3, 1, n)}, index=at)

    for kind in ("even", "giant moves", "bunched", "rising"):
        slid, usual = [], []
        for seed in range(runs):
            board = Board([Loaded("X", prices(kind, seed), spec, config)])
            for section in ideas:
                board.use(section)
                row, _ = measure(board, 12, "every", "in_sample", board.cases(12, "every"), board.funding(12), full=False)
                if row["count"] >= 20 and row["sd_bps"]:
                    slid.append(row["p"] <= 0.05)
                    usual.append(abs(row["mean_bps"] / (row["sd_bps"] / row["count"] ** 0.5)) >= 1.96)
        print(f"{kind:12s} the lab {np.mean(slid):.1%}, the usual t-test against zero {np.mean(usual):.1%} of {len(slid)} tests")


def plain(loaded: list[Loaded], section: dict, hold: int) -> str:
    """The same cases with the usual formula, and on how many days they lie."""
    board = Board(loaded).use(section)
    cases = board.cases(hold, "every")
    moves = np.concatenate([r[c] for r, c in zip(board.returns(hold), cases)])
    moves = moves[np.isfinite(moves)]                  # the newest case may still be running
    days = {str(board.grid[i])[:10] for c in cases for i in np.flatnonzero(c)}
    return f"the usual formula: t {moves.mean() / moves.std(ddof=1) * len(moves) ** 0.5:+.2f} from {len(moves)} cases, which lie on {len(days)} days"


def rsi(shelf: Shelf) -> None:
    section = always(rule(ind("rsi", period=14), "cross_below", 30))
    say("Bitcoin, one year", study(shelf.get(["BTC"], YEARS[2][0]), section, 12))
    say("twelve coins, one year", study(shelf.get(COINS, YEARS[2][0]), section, 12))
    out = study(shelf.get(COINS), section, 12)
    say("twelve coins, three years", out)
    print("   needed to see an effect as large as the costs:", round(out["power"]["cases_for_cost"]), "cases,", round(out["power"]["years_for_cost"], 1), "years")


def fall(shelf: Shelf) -> None:
    section = always(rule(ind("pct_change", bars=1), "lt", -3))
    for name, start in (("one year", YEARS[2][0]), ("three years", None)):
        loaded = shelf.get(COINS, start)
        out = study(loaded, section, 12)
        say(f"fall of 3 % in an hour, {name}", out)
        print("  ", plain(loaded, section, 12), "| without the best", out["outliers"]["dropped"], "cases", round(out["outliers"]["net_bps"] / 100, 2), "% instead of", round(out["outliers"]["net_all_bps"] / 100, 2), "%")
        print("   by year", [(r["label"], r["count"], round(r["diff_bps"] / 100, 2)) for g in out["groups"] if g["name"] == "Period" for r in g["rows"]],
              "| stops", [(round(s["stop_bps"] / 100, 1), f"{s['hit_share']:.0%}", round(s["net_bps"] / 100, 2)) for s in out["excursions"]["stops"]])


def scans(shelf: Shelf) -> None:
    for h in (4, 12, 24):
        say_scan(f"twelve shares, held for {h} hours", scan(shelf.get(SHARES), [h], minutes=60))
    for h in (6, 12, 24):
        say_scan(f"twelve coins, last year, held for {h} hours", scan(shelf.get(COINS, YEARS[2][0]), [h], minutes=60))


def again(shelf: Shelf) -> None:
    years = [{r["id"]: r for r in scan(shelf.get(COINS, a, b), [12], minutes=60, oos_fraction=0.1)["rows"]} for a, b in YEARS]
    for p, q in ((0, 1), (1, 2), (0, 2)):
        one, two = years[p], years[q]
        ids = [i for i in one if i in two]
        z = np.array([[one[i]["z"], two[i]["z"]] for i in ids])
        best = sorted(ids, key=lambda i: -abs(one[i]["z"]))[:10]
        later = [np.sign(one[i]["diff_bps"]) * two[i]["diff_bps"] for i in best]
        print(f"{YEARS[p][0][:4]} to {YEARS[q][0][:4]}: link of the z values {np.corrcoef(z.T)[0, 1]:.2f}; the ten best {np.mean([abs(one[i]['diff_bps']) for i in best]) / 100:+.2f} %, later {np.mean(later) / 100:+.2f} %, "
              f"{sum(v > 0 for v in later)} of 10 in the same direction")


def thursday(shelf: Shelf) -> None:
    section = always(rule(ind("weekday"), "eq", 2), rule(ind("minute_of_day"), "eq", 23 * 60))       # decided on Wednesday at midnight, held through Thursday
    for a, b in YEARS:
        say(f"Thursday {a[:4]}/{b[2:4]}, twelve coins", study(shelf.get(COINS, a, b), section, 24))
    say("Thursday, the two years before", study(shelf.get(COINS, YEARS[0][0], YEARS[1][1]), section, 24))


def hours(shelf: Shelf) -> None:
    section = idea("The candle of 20:00")                       # decided at its close, bought at 21:00, sold at 23:00
    for name in ("BTC", "ETH", "SOL", "XRP", "DOGE"):
        say(f"21:00 to 23:00, {name}", study(shelf.get([name]), section, 2, direction="up"))
    say("21:00 to 23:00, twelve coins", study(shelf.get(COINS), section, 2, direction="up"))
    for a, b in YEARS:
        say(f"21:00 to 23:00, BTC {a[:4]}/{b[2:4]}", study(shelf.get(["BTC"], a, b), section, 2, direction="up"))


def journey(shelf: Shelf) -> None:
    section = idea("New high of 200 candles")
    for a, b in YEARS:
        say(f"twelve coins {a[:4]}/{b[2:4]}", study(shelf.get(COINS, a, b), section, 12, direction="up"))
    say("twelve coins, the two years after", study(shelf.get(COINS, YEARS[1][0]), section, 12, direction="up"))
    for a, b in YEARS:
        say(f"twenty fresh coins {a[:4]}/{b[2:4]}", study(shelf.get(FRESH, a, b), section, 12, direction="up"))
    out = study(shelf.get(FRESH), section, 12, direction="up")
    say("twenty fresh coins, three years", out)
    print("  ", plain(shelf.get(FRESH), section, 12), "| without the best", out["outliers"]["dropped"], "cases", round(out["outliers"]["net_bps"] / 100, 2), "% instead of", round(out["outliers"]["net_all_bps"] / 100, 2), "%")
    for h in (6, 24, 48):
        say(f"twenty fresh coins, held for {h} hours", study(shelf.get(FRESH), section, h, direction="up"))
    for a, b in EARLIER:
        say(f"twelve coins, before: {a[:4]}/{b[2:4]}", study(shelf.get(COINS, a, b, "-before"), section, 12, direction="up"))
    out = study(shelf.get(COINS, tail="-before"), section, 12, direction="up")
    say("twelve coins, the three years before", out)
    print("  ", plain(shelf.get(COINS, tail="-before"), section, 12), "| without the best", out["outliers"]["dropped"], "cases", round(out["outliers"]["net_bps"] / 100, 2), "% instead of", round(out["outliers"]["net_all_bps"] / 100, 2), "%")


PARTS = {"honest": honest, "rsi": rsi, "fall": fall, "scan": scans, "again": again, "thursday": thursday, "hours": hours, "journey": journey}

if __name__ == "__main__":
    what, where = sys.argv[1], Path(sys.argv[2])
    if what == "fetch":
        fetch(where)
    else:
        for part in sys.argv[3:] or PARTS:
            began = time.time()
            print(f"\n== {part}")
            PARTS[part](Shelf(where))
            print(f"   ({time.time() - began:.0f} s)")
