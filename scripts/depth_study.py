"""Tests of claims that the options and economy lessons discuss: the numbers that the lessons of phase 64 quote (F-122).

    python scripts/depth_study.py fetch <folder>     # public figures, about a minute
    python scripts/depth_study.py report <folder>

Written down on 28 December 2026 before any result was looked at, and not changed afterwards. Period: 1 January 2022
to 25 December 2026, Bitcoin and Ether perpetuals on Binance, Deribit's volatility index, the US Treasury, the New York
Fed and the European Central Bank's rates (through frankfurter.dev).

 1 round numbers   Do daily highs and lows lie near round prices more often than near prices shifted away from them?
                   Near: within 0.1 % of a multiple of 1,000 and of 5,000 (Bitcoin), of 100 (Ether). 19 shifted grids.
 2 expiries        Range of the 24 hours before and after the monthly expiry (last Friday, 08:00 UTC) against the
                   same weekday's window in the eight weeks before.
                   Added after the first look, because this measure lies below 1 for ordinary days too (a few wild
                   days lift the average): the same numbers for all other Fridays, to compare with.
 3 vanna story     After the volatility index fell 3 points or more in a day: that day, the next day, the next five days.
 4 rising fear     Range of the day after the index rose 3 points or more, against after it fell as much, in expected moves.
 5 expected range  Share of days closing inside one expected move, by calm, middle and wild thirds of the index.
 6 jobs report     Range of the New York hours 08:00-09:00 and 09:00-10:00 on the first Friday of a month against the
                   same hours of other Fridays.
 7 oil stocks      Range of the crude oil contract in the New York hour 10:00-11:00 on Wednesdays against other days.
 8 real yields     Monthly change of the ten-year yield after inflation against Bitcoin in the same and the next month.
 9 dollar          Monthly change of the dollar against seven currencies against Bitcoin in the same and the next month.
10 rate path       How far off the average policy rate of months 3-6 and 6-12 was when read from bill yields, against
                   simply assuming today's rate.
"""
from __future__ import annotations

import csv
import io
import json
import sys
import time
import urllib.request
from pathlib import Path

import numpy as np
import pandas as pd

START, END = "2022-01-01", "2026-12-25"
AGENT = {"User-Agent": "market-data-client/1.0"}


def get(url: str) -> str:
    with urllib.request.urlopen(urllib.request.Request(url, headers=AGENT), timeout=60) as r:
        return r.read().decode("utf-8-sig")


def klines(symbol: str, interval: str, since: str) -> pd.DataFrame:
    at, end = int(pd.Timestamp(since, tz="UTC").timestamp() * 1000), int(pd.Timestamp("2026-12-26", tz="UTC").timestamp() * 1000)
    rows: list = []
    while at < end:
        part = json.loads(get(f"https://fapi.binance.com/fapi/v1/klines?symbol={symbol}&interval={interval}&startTime={at}&endTime={end - 1}&limit=1500"))
        if not part:
            break
        rows += part
        at = part[-1][0] + 1
        time.sleep(0.3)
    frame = pd.DataFrame([[r[0], *map(float, r[1:5])] for r in rows], columns=["t", "open", "high", "low", "close"])
    return frame.set_index(pd.to_datetime(frame.pop("t"), unit="ms", utc=True))


def dvol(currency: str) -> pd.Series:
    start = int(pd.Timestamp("2021-12-01", tz="UTC").timestamp() * 1000)
    end = int(pd.Timestamp("2026-12-26", tz="UTC").timestamp() * 1000)
    rows: dict[int, float] = {}
    while True:
        answer = json.loads(get(f"https://www.deribit.com/api/v2/public/get_volatility_index_data?currency={currency}&start_timestamp={start}&end_timestamp={end}&resolution=1D"))
        if "result" not in answer:
            raise RuntimeError(f"Deribit: {answer.get('error')}")
        got = answer["result"]
        rows.update({r[0]: float(r[4]) for r in got["data"]})
        if not got.get("continuation"):
            break
        end = got["continuation"]
        time.sleep(0.3)
    s = pd.Series(rows).sort_index()
    s.index = pd.to_datetime(s.index, unit="ms", utc=True)
    return s                                                    # [day]: the index at the END of that day


def fetch(folder: Path) -> None:
    folder.mkdir(parents=True, exist_ok=True)
    for symbol, since in (("BTCUSDT", "2021-11-01"), ("ETHUSDT", "2021-11-01"), ("CLUSDT", "2026-04-01")):
        klines(symbol, "1h", since).to_pickle(folder / f"{symbol}.pkl")
        print(symbol, flush=True)
    base = "https://home.treasury.gov/resource-center/data-chart-center/interest-rates/daily-treasury-rates.csv/{y}/all?type={kind}&field_tdr_date_value={y}&page&_format=csv"
    for name, kind in (("nominal", "daily_treasury_yield_curve"), ("real", "daily_treasury_real_yield_curve")):
        rows = [r for y in range(2021, 2027) for r in csv.DictReader(io.StringIO(get(base.format(y=y, kind=kind))))]
        (folder / f"yields-{name}.json").write_text(json.dumps(rows))
    (folder / "effr.json").write_text(get("https://markets.newyorkfed.org/api/rates/unsecured/effr/search.json?startDate=2021-01-01&endDate=2026-12-25"))
    (folder / "fx.json").write_text(get("https://api.frankfurter.dev/v1/2021-12-01..2026-12-25?base=USD&symbols=EUR,JPY,GBP,CHF,CAD,AUD,SEK"))
    for c in ("BTC", "ETH"):                                    # last: Deribit switches this method off now and then
        if not (folder / f"dvol-{c}.pkl").exists():
            dvol(c).to_pickle(folder / f"dvol-{c}.pkl")
    print("fetched", flush=True)


# ---- the questions -------------------------------------------------------------------------------------------------------------
def days(hours: pd.DataFrame, start_hour: int = 0) -> pd.DataFrame:
    """Whole days of hourly candles that begin at start_hour UTC, labelled by the day they begin."""
    key = (hours.index - pd.Timedelta(hours=start_hour)).normalize()
    g = hours.groupby(key)
    out = pd.DataFrame({"open": g["open"].first(), "high": g["high"].max(), "low": g["low"].min(), "close": g["close"].last(), "n": g["open"].size()})
    return out[out["n"] == 24]


def pct(x: float, digits: int = 1) -> str:
    return f"{x * 100:.{digits}f} %"


def round_numbers(folder: Path) -> None:
    print("== 1 round numbers: share of daily highs and lows within 0.1 % of the grid")
    for symbol, steps in (("BTCUSDT", (1000, 5000)), ("ETHUSDT", (100,))):
        d = days(pd.read_pickle(folder / f"{symbol}.pkl").loc[START:END])
        ext = np.concatenate([d["high"].to_numpy(), d["low"].to_numpy()])
        for step in steps:
            share = []
            for k in range(20):
                offset = step * k / 20
                away = np.abs((ext - offset + step / 2) % step - step / 2)
                share.append(float(np.mean(away <= 0.001 * ext)))
            others = np.array(share[1:])
            print(f"{symbol} grid {step}: round {pct(share[0], 2)}; 19 shifted grids {pct(others.min(), 2)} to {pct(others.max(), 2)}, average {pct(others.mean(), 2)}; "
                  f"grids at least as often as the round one: {int((others >= share[0]).sum())} of 19; extremes {len(ext)}")


def expiries(folder: Path) -> None:
    print("== 2 monthly expiries: range against the same weekday window of the eight weeks before")
    for symbol in ("BTCUSDT", "ETHUSDT"):
        d = days(pd.read_pickle(folder / f"{symbol}.pkl"), 8)          # 08:00 to 08:00
        size = d["high"] / d["low"] - 1
        fridays = pd.date_range(START, END, freq="W-FRI", tz="UTC")
        monthly = [f for f in fridays if (f + pd.Timedelta(days=7)).month != f.month]
        for label, chosen in (("monthly", monthly), ("quarterly", [f for f in monthly if f.month % 3 == 0]), ("other Fridays", [f for f in fridays if f not in monthly])):
            for name, shift in (("two days before", -2), ("day before", -1), ("day after", 0), ("second day after", 1)):
                ratios = []
                for f in chosen:
                    day = f + pd.Timedelta(days=shift)                  # the window that begins at 08:00 of this day
                    past = [size.get(day - pd.Timedelta(weeks=w)) for w in range(1, 9)]
                    past = [p for p in past if p is not None]
                    if day in size.index and len(past) == 8:
                        ratios.append(size[day] / np.mean(past))
                r = np.array(ratios)
                print(f"{symbol} {label}, {name}: {r.mean():.2f} of usual (middle {np.median(r):.2f}), below usual {int((r < 1).sum())} of {len(r)}")


def volatility(folder: Path) -> None:
    for coin, symbol in (("BTC", "BTCUSDT"), ("ETH", "ETHUSDT")):
        d = days(pd.read_pickle(folder / f"{symbol}.pkl"))
        if not (folder / f"dvol-{coin}.pkl").exists():
            print(f"== 3 to 5 {coin}: not judged, the volatility index could not be loaded")
            continue
        v = pd.read_pickle(folder / f"dvol-{coin}.pkl")
        level = v.shift(1).reindex(d.index)                     # known before the day began
        change = (v - v.shift(1)).reindex(d.index)              # over the day itself
        before = change.shift(1)                                # over the day before
        d = d.assign(level=level, change=change, before=before).dropna().loc[START:END]
        ret = d["close"] / d["open"] - 1
        five = d["close"].shift(-4) / d["open"] - 1
        usual = d["level"] / 100 / np.sqrt(365)
        fell, rose = d["before"] <= -3, d["before"] >= 3
        print(f"== 3 {coin}: index fell 3 points or more in a day ({int(fell.sum())} days of {len(d)})")
        print(f"same day: average {pct(ret[d['change'] <= -3].mean(), 2)} (all days {pct(ret.mean(), 2)}), up {pct((ret[d['change'] <= -3] > 0).mean(), 0)} of them")
        print(f"next day: average {pct(ret[fell].mean(), 2)}, up {pct((ret[fell] > 0).mean(), 0)} (all days up {pct((ret > 0).mean(), 0)})")
        print(f"next five days: average {pct(five[fell].mean(), 2)} (all days {pct(five.mean(), 2)})")
        moves = (d["high"] / d["low"] - 1) / usual
        closed = ret.abs() / usual
        print(f"== 4 {coin}: day after the index rose 3 or more ({int(rose.sum())}): range {moves[rose].mean():.2f} expected moves, closed beyond one {pct((closed[rose] > 1).mean(), 0)}; "
              f"after it fell 3 or more: {moves[fell].mean():.2f}, {pct((closed[fell] > 1).mean(), 0)}; all days: {moves.mean():.2f}, {pct((closed > 1).mean(), 0)}")
        thirds = pd.qcut(d["level"], 3, labels=["calm", "middle", "wild"])
        for name in ("calm", "middle", "wild"):
            m = thirds == name
            print(f"== 5 {coin} {name} third (index {d['level'][m].min():.0f} to {d['level'][m].max():.0f}): closed inside one move {pct((closed[m] <= 1).mean(), 0)}, inside two {pct((closed[m] <= 2).mean(), 0)}")


def releases(folder: Path) -> None:
    print("== 6 jobs report: range in New York hours, first Friday of the month against other Fridays")
    h = pd.read_pickle(folder / "BTCUSDT.pkl").loc[START:END]
    ny = h.index.tz_convert("America/New_York")
    size = h["high"] / h["low"] - 1
    for hour in (8, 9, 10):
        m = (ny.day_of_week == 4) & (ny.hour == hour)
        first = m & (ny.day <= 7)
        print(f"{hour:02d}:00: first Fridays {pct(size[first].mean(), 2)} ({int(first.sum())}), other Fridays {pct(size[m & (ny.day > 7)].mean(), 2)} ({int((m & (ny.day > 7)).sum())})")
    print("== 7 oil stocks: crude oil contract, New York hour 10:00, Wednesdays against other weekdays")
    oil = pd.read_pickle(folder / "CLUSDT.pkl").loc[:END]
    ny = oil.index.tz_convert("America/New_York")
    size = oil["high"] / oil["low"] - 1
    for hour in (9, 10, 11):
        wed, other = (ny.day_of_week == 2) & (ny.hour == hour), (ny.day_of_week < 5) & (ny.day_of_week != 2) & (ny.hour == hour)
        print(f"{hour:02d}:00: Wednesdays {pct(size[wed].mean(), 2)} ({int(wed.sum())}), other weekdays {pct(size[other].mean(), 2)} ({int(other.sum())})")


def yields_table(folder: Path, name: str) -> pd.DataFrame:
    frame = pd.DataFrame(json.loads((folder / f"yields-{name}.json").read_text()))
    frame.index = pd.to_datetime(frame.pop("Date"), format="%m/%d/%Y")
    return frame.apply(pd.to_numeric, errors="coerce").sort_index()


def same_and_next(label: str, driver: pd.Series, btc: pd.Series) -> None:
    both = pd.DataFrame({"x": driver, "same": btc, "next": btc.shift(-1)}).loc["2022-01":"2026-11"]
    for when in ("same", "next"):
        b = both.dropna(subset=["x", when])
        up, down = b[b["x"] > 0], b[b["x"] <= 0]
        print(f"{label}, {when} month: months it rose {len(up)}: Bitcoin average {pct(up[when].mean())}, fell in {int((up[when] < 0).sum())}; "
              f"months it fell {len(down)}: average {pct(down[when].mean())}, fell in {int((down[when] < 0).sum())}; link {b['x'].corr(b[when]):+.2f}")


def relations(folder: Path) -> None:
    btc = pd.read_pickle(folder / "BTCUSDT.pkl")["close"].tz_localize(None).resample("MS").last().pct_change()
    print("== 8 real yields (ten years) by month against Bitcoin")
    real = yields_table(folder, "real")["10 YR"].resample("MS").last().diff()
    same_and_next("real yield", real, btc)
    print("== 9 the dollar against seven currencies by month against Bitcoin")
    fx = json.loads((folder / "fx.json").read_text())["rates"]
    rates = pd.DataFrame(fx).T.sort_index()
    rates.index = pd.to_datetime(rates.index)
    month = rates.resample("MS").last()
    dollar = (month / month.shift(1) - 1).mean(axis=1)            # units per dollar rose = dollar rose
    same_and_next("dollar", dollar, btc)


def rate_path(folder: Path) -> None:
    print("== 10 average policy rate ahead, read from bill yields at each month end, 2022-01 to where it can be checked")
    y = yields_table(folder, "nominal")
    effr = pd.DataFrame(json.loads((folder / "effr.json").read_text())["refRates"])
    effr = pd.Series(effr["percentRate"].astype(float).to_numpy(), index=pd.to_datetime(effr["effectiveDate"])).sort_index()
    ends = y.loc["2022-01":].resample("ME").last().index
    for label, short, long, a, b in (("months 3 to 6", "3 Mo", "6 Mo", 3, 6), ("months 6 to 12", "6 Mo", "1 Yr", 6, 12)):
        rows = []
        for end in ends:
            known = y.loc[:end].iloc[-1]
            start, stop = end + pd.DateOffset(months=a), end + pd.DateOffset(months=b)
            if stop > effr.index[-1]:
                continue
            read = (known[long] * b - known[short] * a) / (b - a)
            came = effr.loc[start:stop].mean()
            rows.append((read - came, effr.loc[:end].iloc[-1] - came))
        r = np.array(rows)
        print(f"{label}: {len(r)} month ends; from yields off by {np.abs(r[:, 0]).mean():.2f} points on average (leaning {r[:, 0].mean():+.2f}), "
              f"'stays as today' off by {np.abs(r[:, 1]).mean():.2f}; yields closer in {int((np.abs(r[:, 0]) < np.abs(r[:, 1])).sum())}")


if __name__ == "__main__":
    what, folder = sys.argv[1], Path(sys.argv[2])
    if what == "fetch":
        fetch(folder)
    else:
        for part in (round_numbers, expiries, volatility, releases, relations, rate_path):
            part(folder)
