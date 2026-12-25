"""What the contracts on stocks, metals and energy did so far: the numbers that the lessons of phase 59 quote (D-145).

    python scripts/market_study.py fetch <folder>     # half-hour candles and funding of every contract, about two minutes
    python scripts/market_study.py report <folder>    # everything below, about a minute

nights     how much of all movement happens while the exchange is closed, and whether the next session answers it
weekend    does the price that the contract shows on Saturday and Sunday know Monday's opening
volume     when these contracts are traded
leveraged  funds that promise two or three times a day's move, against the plain multiple and against the formula
funding    what holding a contract cost, without dividends, and the dividends themselves
strength   did the strong ones stay strong for a week
together   what moves with Bitcoin, with the Nasdaq fund and with gold

Whole months come from Binance's public archive, the last days from its live interface. Splits are converted (D-146).
The days end with END, so that the result stays the same. All intervals resample whole days or weeks, because on one
day all stocks move together.
"""
from __future__ import annotations

import io
import json
import re
import sys
import time
import zipfile
from concurrent.futures import ThreadPoolExecutor
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
sys.path.insert(0, str(ROOT / "src"))

import numpy as np  # noqa: E402
import pandas as pd  # noqa: E402

from tradinglab.data.binance_http import FUTURES_API, get_bytes, get_json  # noqa: E402
from tradinglab.home_hours import home_markets  # noqa: E402
from tradinglab.splits import adjust_bars, split_book  # noqa: E402

END = pd.Timestamp("2026-12-25", tz="UTC")
START = pd.Timestamp("2025-12-01", tz="UTC")
HALF = pd.Timedelta(minutes=30)
ARCHIVE = "https://data.binance.vision/data/futures/um/monthly/klines"
US = home_markets()["us_stocks"]


# ---- download ------------------------------------------------------------------------------------
def candles(symbol: str, listed: pd.Timestamp) -> pd.DataFrame:
    parts = []
    first = max(START, listed.floor("D"))
    for month in pd.period_range(first.tz_localize(None), (END - pd.Timedelta(days=1)).tz_localize(None), freq="M"):
        raw = get_bytes(f"{ARCHIVE}/{symbol}/30m/{symbol}-30m-{month}.zip")
        if raw is not None:
            with zipfile.ZipFile(io.BytesIO(raw)) as z:
                text = z.read(z.namelist()[0])
            f = pd.read_csv(io.BytesIO(text), header=0 if text[:4] == b"open" else None)
            parts.append(f.iloc[:, [0, 1, 2, 3, 4, 5, 7]].set_axis(["t", "open", "high", "low", "close", "volume", "dollars"], axis=1))
            continue
        at, stop = max(first, month.start_time.tz_localize("UTC")), min(END, month.end_time.tz_localize("UTC"))
        while at < stop:
            rows, _ = get_json(f"{FUTURES_API}/fapi/v1/klines", {"symbol": symbol, "interval": "30m", "startTime": int(at.timestamp() * 1000), "endTime": int(stop.timestamp() * 1000) - 1, "limit": 499})
            if not rows:
                break
            parts.append(pd.DataFrame([[r[0], *map(float, r[1:6]), float(r[7])] for r in rows], columns=["t", "open", "high", "low", "close", "volume", "dollars"]))
            at = pd.Timestamp(rows[-1][0], unit="ms", tz="UTC") + HALF
            time.sleep(0.1)
    if not parts:
        return pd.DataFrame()
    f = pd.concat(parts).drop_duplicates("t").sort_values("t")
    f.index = pd.to_datetime(f.pop("t"), unit="ms", utc=True).dt.as_unit("ns")
    f = adjust_bars(f[f.index < END].astype("float64"), HALF, split_book().of(symbol))
    f["symbol"] = symbol
    return f


def payments(symbol: str, listed: pd.Timestamp) -> pd.DataFrame:
    rows, at = [], int(max(START, listed.floor("D")).timestamp() * 1000)
    while True:
        page, _ = get_json(f"{FUTURES_API}/fapi/v1/fundingRate", {"symbol": symbol, "startTime": at, "endTime": int(END.timestamp() * 1000) - 1, "limit": 1000})
        rows += page
        if len(page) < 1000:
            break
        at = page[-1]["fundingTime"] + 1
    return pd.DataFrame({"t": pd.to_datetime([r["fundingTime"] for r in rows], unit="ms", utc=True), "rate": [float(r["fundingRate"]) for r in rows],
                         "dividend": [r.get("rateType") == "Special" for r in rows], "symbol": symbol})


def fetch(folder: Path) -> None:
    """Can be stopped and started again: what is there already is not loaded twice."""
    parts = folder / "parts"
    parts.mkdir(parents=True, exist_ok=True)
    info, _ = get_json(f"{FUTURES_API}/fapi/v1/exchangeInfo", {})
    names = {s["symbol"]: (s["underlyingType"], pd.Timestamp(s["onboardDate"], unit="ms", tz="UTC")) for s in info["symbols"]
             if s["contractType"] == "TRADIFI_PERPETUAL" and s["quoteAsset"] == "USDT" and s["status"] == "TRADING"}
    names |= {s: ("COIN", START) for s in ("BTCUSDT", "ETHUSDT")}
    began = time.time()

    def load(what: str, how, workers: int) -> pd.DataFrame:
        def one(symbol: str) -> pd.DataFrame:
            path = parts / f"{symbol}-{what}.parquet"
            if not path.exists():
                how(symbol, names[symbol][1]).to_parquet(path)
            return pd.read_parquet(path)
        frames = []
        with ThreadPoolExecutor(workers) as pool:
            for k, f in enumerate(pool.map(one, names), start=1):
                frames.append(f)
                if k % 40 == 0:
                    print(what, k, "of", len(names), round(time.time() - began), "s", flush=True)
        return pd.concat([f for f in frames if len(f)])

    load("candles", candles, 16).to_parquet(folder / "candles.parquet")
    load("funding", payments, 3).to_parquet(folder / "funding.parquet")
    (folder / "names.json").write_text(json.dumps({s: k for s, (k, _) in names.items()}), encoding="utf-8")
    print(len(names), "contracts,", round(time.time() - began), "s")


# ---- the numbers ---------------------------------------------------------------------------------
def sessions(first: pd.Timestamp, last: pd.Timestamp) -> list[tuple[pd.Timestamp, pd.Timestamp]]:
    """Opening and close of every New York session in the window."""
    out = []
    for day in pd.date_range(first.tz_localize(None).normalize(), last.tz_localize(None).normalize(), freq="B"):
        if not US.is_session_day(day.date()):
            continue
        at = lambda clock: pd.Timestamp.combine(day, clock).tz_localize(US.timezone).tz_convert("UTC").as_unit("ns")  # noqa: E731, B023
        out.append((at(US.open), at(US.early.get(day.date(), US.close))))
    return [(a, b) for a, b in out if a >= first and b < last]


def usual(frame: pd.DataFrame) -> float:
    return float(np.sqrt(np.nanmean(np.square(frame.to_numpy(dtype="float64")))))


def by_day(values: pd.Series, draws: int = 4000, seed: int = 59) -> str:
    """Average of a daily series with the interval of a bootstrap over days."""
    v = values.dropna().to_numpy()
    means = v[np.random.default_rng(seed).integers(0, len(v), (draws, len(v)))].mean(axis=1)
    low, high = np.percentile(means, [2.5, 97.5])
    return f"{v.mean():+.4%} [{low:+.4%} to {high:+.4%}], {len(v)} days, t {v.mean() / (v.std(ddof=1) / np.sqrt(len(v))):+.2f}"


def slope(x: pd.DataFrame, y: pd.DataFrame, draws: int = 1000, seed: int = 59) -> str:
    """y on x over all contracts, resampling whole rows (days or weekends)."""
    ok = (x.notna() & y.notna()).to_numpy()
    X, Y = np.where(ok, x.to_numpy(), 0.0), np.where(ok, y.to_numpy(), 0.0)
    xy, xx, yy = (X * Y).sum(axis=1), (X * X).sum(axis=1), (Y * Y).sum(axis=1)
    pick = np.random.default_rng(seed).integers(0, len(xy), (draws, len(xy)))
    many = xy[pick].sum(axis=1) / xx[pick].sum(axis=1)
    low, high = np.percentile(many, [2.5, 97.5])
    return f"slope {xy.sum() / xx.sum():.3f} [{low:.3f} to {high:.3f}], correlation {xy.sum() / np.sqrt(xx.sum() * yy.sum()):+.3f}, {ok.sum()} cases on {len(xy)} dates"


def report(folder: Path) -> None:
    everything = pd.read_parquet(folder / "candles.parquet")
    kinds = json.loads((folder / "names.json").read_text(encoding="utf-8"))
    paid = pd.read_parquet(folder / "funding.parquet")
    opens = everything.pivot_table(index=everything.index, columns="symbol", values="open")
    dollars = everything.pivot_table(index=everything.index, columns="symbol", values="dollars")
    times = sessions(START, END)
    at_open, at_close = pd.DatetimeIndex([a for a, _ in times]), pd.DatetimeIndex([b for _, b in times])
    stocks = [s for s in opens if kinds[s] == "EQUITY"]
    size = dollars.sum().sort_values(ascending=False)
    # Funds that multiply something would count the same move twice.
    text = (ROOT / "frontend" / "src" / "assets.ts").read_text(encoding="utf-8")
    multiplied = {f"{x}USDT" for x in re.findall(r'\["([A-Z0-9]+)", "[^"]+", "[^"]+", -?[0-9.]+\]', text)}
    single = [s for s in stocks if s not in multiplied]
    o, c = np.log(opens.reindex(at_open)), np.log(opens.reindex(at_close))
    night = pd.DataFrame(o.to_numpy()[1:] - c.to_numpy()[:-1], index=at_open[1:], columns=opens.columns)
    session = pd.DataFrame(c.to_numpy()[1:] - o.to_numpy()[1:], index=at_open[1:], columns=opens.columns)
    long = np.array([(b - a) > pd.Timedelta(hours=30) for a, b in zip(at_close[:-1], at_open[1:])])
    divs = paid[paid["dividend"]].reset_index(drop=True)
    for s, t, r in zip(divs["symbol"], divs["t"], divs["rate"]):     # whoever held the contract was paid the dividend
        k = np.searchsorted(at_open[1:], t)
        if s in night and k < len(night):
            night.iloc[k, night.columns.get_loc(s)] += -r
    print(f"{len(opens.columns)} contracts, {len(stocks)} of them US stocks and funds, {len(single)} without a multiple; {len(night)} nights to {END - pd.Timedelta(days=1):%d %b %Y}")

    print("\n== nights")
    n, s = night[single], session[single]
    have = n.notna() & s.notna()
    nn, ss = (n[have] ** 2).sum().sum(), (s[have] ** 2).sum().sum()
    print(f"share of all squared movement while closed: {nn / (nn + ss):.1%}; of a contract in the middle {((n[have] ** 2).sum() / ((n[have] ** 2).sum() + (s[have] ** 2).sum())).median():.1%}")
    print(f"usual night {usual(n[have]):.2%}, usual session {usual(s[have]):.2%}; nights over a weekend or holiday {usual(n[have][long]):.2%}, others {usual(n[have][~long]):.2%}")
    print("average night, all contracts alike:  ", by_day(n[have].mean(axis=1)))
    print("average session, all contracts alike:", by_day(s[have].mean(axis=1)))
    print("session on night:                    ", slope(n, s))
    nm, sm = n.sub(n.mean(axis=1), axis=0), s.sub(s.mean(axis=1), axis=0)
    print("the same without the common move:    ", slope(nm, sm))
    big = n.abs() > 2 * n.std()
    print("after a night of more than twice the usual size, the session in its direction:", by_day((np.sign(n) * s)[big].mean(axis=1)))
    print("the same without the common move:", by_day((np.sign(nm) * sm)[nm.abs() > 2 * nm.std()].mean(axis=1)))

    print("\n== weekend: from Friday's close, the price at a moment against Monday's opening")
    weekend = [(a, b) for a, b in zip(at_close[:-1], at_open[1:]) if a.tz_convert(US.timezone).dayofweek == 4 and b.tz_convert(US.timezone).dayofweek == 0]
    base = np.log(opens.reindex(pd.DatetimeIndex([a for a, _ in weekend]))[single])
    final = pd.DataFrame(np.log(opens.reindex(pd.DatetimeIndex([b for _, b in weekend]))[single]).to_numpy() - base.to_numpy(), columns=single)
    for name, hours in (("Saturday 12:00", 20), ("Sunday 12:00", 44), ("Sunday 19:30", 51.5), ("Sunday 21:00", 53), ("Monday 04:00", 60), ("Monday 09:00", 65)):
        moment = pd.DatetimeIndex([(a.tz_convert(US.timezone).tz_localize(None).normalize() + pd.Timedelta(hours=16 + hours)).tz_localize(US.timezone).tz_convert("UTC").as_unit("ns") for a, _ in weekend])
        so_far = pd.DataFrame(np.log(opens.reindex(moment)[single]).to_numpy() - base.to_numpy(), columns=single)
        print(f"{name}: {slope(so_far, final)}; usual size {usual(so_far):.2%} of {usual(final):.2%}")

    late = np.array([a >= pd.Timestamp("2026-05-16", tz="UTC") for a, _ in weekend])
    moment = pd.DatetimeIndex([(a.tz_convert(US.timezone).tz_localize(None).normalize() + pd.Timedelta(hours=16 + 44)).tz_localize(US.timezone).tz_convert("UTC").as_unit("ns") for a, _ in weekend])
    noon = pd.DataFrame(np.log(opens.reindex(moment)[single]).to_numpy() - base.to_numpy(), columns=single)
    print("Sunday 12:00, before 16 May 2026 (index stood still):", slope(noon[~late], final[~late]))
    print("Sunday 12:00, since then:                            ", slope(noon[late], final[late]))
    own, last = noon.sub(noon.mean(axis=1), axis=0), final.sub(final.mean(axis=1), axis=0)
    print("Sunday 12:00, without the common move:               ", slope(own, last))

    print("\n== volume, contracts without a multiple")
    local = opens.index.tz_convert(US.timezone)
    minutes = local.hour * 60 + local.minute
    inside = np.zeros(len(local), dtype=bool)
    for a, b in times:
        inside |= (opens.index >= a) & (opens.index < b)
    weekend_part = (local.dayofweek == 5) | ((local.dayofweek == 6) & (minutes < 20 * 60)) | ((local.dayofweek == 4) & (minutes >= 20 * 60))
    v = dollars[single].sum(axis=1)
    for name, mask in (("exchange open", inside), ("weekend", weekend_part & ~inside), ("other hours", ~inside & ~weekend_part)):
        print(f"{name}: {v[mask].sum() / v.sum():.1%} of the dollars in {mask.mean():.1%} of the time")
    first_half = np.isin(opens.index, at_open)
    print(f"the first half hour alone: {v[first_half].sum() / v.sum():.1%}; per hour open against weekend: {(v[inside].mean() / v[weekend_part & ~inside].mean()):.0f} times")

    print("\n== leveraged")
    daily = opens.reindex(at_close)
    for fund, what, times_ in (("TSLL", "TSLA", 2), ("NVDL", "NVDA", 2), ("NVD", "NVDA", -2), ("MSTU", "MSTR", 2), ("AMDL", "AMD", 2), ("DAMD", "AMD", -2), ("MUU", "MU", 2), ("SNXX", "SNDK", 2), ("INTW", "INTC", 2),
                               ("MVLL", "MRVL", 2), ("TQQQ", "QQQ", 3), ("SQQQ", "QQQ", -3), ("TZA", "IWM", -3), ("KORU", "EWY", 3), ("SOXL", "SOXX", 3), ("SOXS", "SOXX", -3), ("SKDD", "SKHY", -2)):
        pair = daily[[f"{fund}USDT", f"{what}USDT"]].dropna() if f"{fund}USDT" in daily and f"{what}USDT" in daily else pd.DataFrame()
        if len(pair) < 25:
            continue
        r = pair.pct_change().dropna()
        whole = pair.iloc[-1] / pair.iloc[0] - 1
        formula = (1 + whole.iloc[1]) ** times_ * np.exp(-(times_ ** 2 - times_) / 2 * (np.log1p(r.iloc[:, 1]) ** 2).sum()) - 1
        beta = np.cov(r.iloc[:, 0], r.iloc[:, 1])[0, 1] / r.iloc[:, 1].var()
        print(f"{fund} on {what} from {pair.index[0]:%d %b}, {len(pair)} closes: {what} {whole.iloc[1]:+.1%}, times {times_} would be {times_ * whole.iloc[1]:+.1%}, formula {formula:+.1%}, the fund {whole.iloc[0]:+.1%}; "
              f"a day's slope {beta:.2f}, daily move of {what} {r.iloc[:, 1].std():.2%}")

    print("\n== funding, a year, without dividends")
    plain = paid[~paid["dividend"]]
    span = plain.groupby("symbol")["t"].agg(["min", "max"])
    years = (span["max"] - span["min"]) / pd.Timedelta(days=365)
    rate = (plain.groupby("symbol")["rate"].sum() / years)[years > 60 / 365]
    kind = rate.index.map(kinds)
    for k in ("EQUITY", "COMMODITY", "FX", "COIN"):
        part = rate[kind == k]
        if len(part):
            print(f"{k}: {len(part)} contracts, median {part.median():+.2%}, middle half {part.quantile(.25):+.2%} to {part.quantile(.75):+.2%}, lowest {part.idxmin()} {part.min():+.1%}, highest {part.idxmax()} {part.max():+.1%}")
    late = plain[plain["t"] >= pd.Timestamp("2026-12-03 03:30", tz="UTC")]
    print("payments of exactly zero, US stocks:", f"{(plain[plain['symbol'].isin(stocks)]['rate'] == 0).mean():.1%}", "since 3 December:", f"{(late[late['symbol'].isin(stocks)]['rate'] == 0).mean():.1%}")
    per = divs.groupby("symbol")["rate"].agg(["count", "sum"])
    print(f"dividends: {len(divs)} payments of {len(per)} contracts, {-divs['rate'].median():.3%} in the middle, the largest " + ", ".join(f"{-x.rate:.2%} {x.symbol} {x.t:%d %b}" for x in divs.nsmallest(6, "rate").itertuples()))

    print("\n== strength: the strongest third of the busiest 80 against the weakest, the next five sessions")
    busy = [x for x in size.index if x in single][:80]
    d = np.log(opens.reindex(at_close)[busy])
    for back in (5, 21, 63):
        diffs = {}
        for k in range(back, len(d) - 5, 5):
            past, ahead = d.iloc[k] - d.iloc[k - back], d.iloc[k + 5] - d.iloc[k]
            move = d.diff().iloc[max(0, k - 21): k].std()
            ok = past.notna() & ahead.notna() & move.notna()
            if ok.sum() < 15:
                continue
            place = (past / move)[ok].rank(pct=True)
            diffs[d.index[k]] = ahead[ok][place > 2 / 3].mean() - ahead[ok][place <= 1 / 3].mean()
        print(f"{back} sessions back:", by_day(pd.Series(diffs)).replace("days", "weeks"))

    print("\n== together: daily changes from close to close, the last 90 sessions")
    r = np.log(opens.reindex(at_close)).diff().iloc[-90:]
    watch = [f"{x}USDT" for x in ("BTC", "ETH", "MSTR", "COIN", "SPY", "QQQ", "NVDA", "TSLA", "XAU", "CL", "EURUSD", "USDJPY")]
    watch = [x for x in watch if x in r]
    print(r[watch].corr(min_periods=60).round(2).rename(columns=lambda x: x[:-4], index=lambda x: x[:-4]).to_string())
    many = r[busy].dropna(axis=1, thresh=80)
    cc = many.corr().to_numpy()
    rest = many.sub(many.mean(axis=1), axis=0).corr().to_numpy()
    m = len(cc)
    mean = lambda q: (np.nansum(q) - m) / (m * (m - 1))  # noqa: E731
    print(f"{m} busy stocks: average correlation {mean(cc):.2f}, worth {m / (1 + (m - 1) * mean(cc)):.1f} independent ones; without the common move {mean(rest):.2f}")


if __name__ == "__main__":
    if len(sys.argv) >= 3 and sys.argv[1] == "fetch":
        fetch(Path(sys.argv[2]))
    elif len(sys.argv) >= 3 and sys.argv[1] == "report":
        report(Path(sys.argv[2]))
    else:
        sys.exit(__doc__)
