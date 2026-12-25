"""Recompute the numbers that the lessons of phase 58 quote (D-144), from the sources themselves.

    python scripts/lesson_numbers.py              # everything, about a minute
    python scripts/lesson_numbers.py quarters     # or one of: quarters, range, rates, straits

quarters: in which quarter of the day do the high and the low fall, against the same days with coin-flipped directions
range:    how often did a day close inside the range that options expected before it began
rates:    the two-year yield before and on the days of a Fed step; real yields and Bitcoin year by year
straits:  ships a day through five straits, by year, and through Hormuz by month
The days end with END, so that the result stays the same. Findings F-094 to F-096 hold it.
"""
from __future__ import annotations

import csv
import io
import json
import math
import random
import sys
import time
import urllib.parse
import urllib.request
from concurrent.futures import ThreadPoolExecutor
from datetime import date, datetime, timedelta, timezone

DAY = 86_400_000
END = int(datetime(2026, 12, 25, tzinfo=timezone.utc).timestamp() * 1000)
BINANCE = "https://data-api.binance.vision/api/v3/klines"


def text(url: str) -> str:
    for attempt in range(4):
        try:
            with urllib.request.urlopen(urllib.request.Request(url, headers={"User-Agent": "market-data-client/1.0"}), timeout=30) as r:
                return r.read().decode("utf-8-sig")
        except OSError as e:
            problem = e
            time.sleep(1 + attempt)
    raise problem


def day_text(ms: float) -> str:
    return str(datetime.fromtimestamp(ms / 1000, timezone.utc).date())


# ---- quarters of the day -----------------------------------------------------------------------

def share(days: list[list[tuple[float, ...]]], column: int, best) -> str:
    counts = [0] * 4
    for bars in days:
        counts[best(range(48), key=lambda k: bars[k][column]) // 12] += 1
    return " / ".join(f"{100 * c / len(days):.1f}" for c in counts)


def flipped(bars: list[tuple[float, ...]], rnd: random.Random) -> list[tuple[float, ...]]:
    """The same day, but a coin decides for every half hour whether it goes up or down."""
    out, price = [], bars[0][0]
    for o, h, low, c in bars:
        top, bottom, move = math.log(h / o), math.log(low / o), math.log(c / o)
        if rnd.random() < 0.5:
            top, bottom, move = -bottom, -top, -move
        out.append((price, price * math.exp(top), price * math.exp(bottom), price * math.exp(move)))
        price *= math.exp(move)
    return out


def quarters() -> list[str]:
    lines = ["In which quarter of the UTC day the low and the high fell, percent (Q1 / Q2 / Q3 / Q4)"]
    for coin in ("BTC", "ETH"):
        starts = [END - 1460 * DAY + k * 20 * DAY for k in range(73)]
        with ThreadPoolExecutor(6) as pool:
            pages = pool.map(lambda s: json.loads(text(f"{BINANCE}?symbol={coin}USDT&interval=30m&startTime={s}&limit=960")), starts)
            rows = [r for page in pages for r in page]
        by: dict[int, dict[int, tuple[float, ...]]] = {}
        for r in rows:
            by.setdefault(r[0] // DAY, {})[r[0]] = tuple(map(float, r[1:5]))
        days = [[v[t] for t in sorted(v)] for _, v in sorted(by.items()) if len(v) == 48]
        rnd = random.Random(7)
        coins = [flipped(d, rnd) for _ in range(12) for d in days]
        lines += [f"  {coin}, {len(days)} full days: low {share(days, 2, min)}, coins {share(coins, 2, min)}",
                  f"  {coin}: high {share(days, 1, max)}, coins {share(coins, 1, max)}"]
    return lines


# ---- the range options expect ------------------------------------------------------------------

def expected() -> list[str]:
    lines = ["Days against one usual move: volatility index of the day before / square root of 365"]
    start = END - 1000 * DAY
    for coin in ("BTC", "ETH"):
        index, stop = {}, END
        for _ in range(6):
            got = json.loads(text("https://www.deribit.com/api/v2/public/get_volatility_index_data"
                                  f"?currency={coin}&start_timestamp={start - DAY}&end_timestamp={stop}&resolution=1D"))["result"]
            index |= {row[0] // DAY: row[4] for row in got["data"]}
            if not got.get("continuation"):
                break
            stop = got["continuation"]
        found = []
        for b in json.loads(text(f"{BINANCE}?symbol={coin}USDT&interval=1d&startTime={start}&endTime={END - 1}&limit=1000")):
            if (level := index.get(b[0] // DAY - 1)) is not None:
                o, h, low, c = map(float, b[1:5])
                usual = level / 100 / math.sqrt(365)
                found.append((abs(math.log(c / o)) / usual, max(math.log(h / o), -math.log(low / o)) / usual, usual))
        n = len(found)
        lines.append(f"  {coin}, {n} days: closed inside one {100 * sum(f[0] <= 1 for f in found) / n:.1f} %, inside two {100 * sum(f[0] <= 2 for f in found) / n:.1f} %, "
                     f"never left one {100 * sum(f[1] <= 1 for f in found) / n:.1f} %, usual move {100 * sum(f[2] for f in found) / n:.2f} %")
    return lines


# ---- interest rates ----------------------------------------------------------------------------

def treasury(kind: str, column: str) -> dict[date, float]:
    out: dict[date, float] = {}
    for year in range(2021, 2027):
        url = (f"https://home.treasury.gov/resource-center/data-chart-center/interest-rates/daily-treasury-rates.csv/{year}/all"
               f"?type=daily_treasury_{kind}&field_tdr_date_value={year}&page&_format=csv")
        for row in csv.DictReader(io.StringIO(text(url))):
            value = next((v for k, v in row.items() if k and k.strip().upper() == column), "")
            if value:
                out[datetime.strptime(row["Date"], "%m/%d/%Y").date()] = float(value)
    return dict(sorted(out.items()))


def last(series: dict[date, float], day: date) -> float:
    return series[max(d for d in series if d <= day)]


def rates() -> list[str]:
    with ThreadPoolExecutor(3) as pool:
        two, real = pool.submit(treasury, "yield_curve", "2 YR"), pool.submit(treasury, "real_yield_curve", "10 YR")
        key = pool.submit(text, "https://markets.newyorkfed.org/api/rates/unsecured/effr/search.csv?startDate=2021-12-01&endDate=2026-12-24")
        yields, after, rows = two.result(), real.result(), list(csv.DictReader(io.StringIO(key.result())))
    target = sorted((datetime.strptime(r["Effective Date"], "%m/%d/%Y").date(), float(r["Target Rate From (%)"])) for r in rows if r["Target Rate From (%)"])
    lines, before, on, steps = ["The two-year yield around the days on which the Fed changed its key rate"], 0, 0, 0
    for (_, old), (valid, new) in zip(target, target[1:]):
        if old == new:
            continue
        decided = max(d for d in yields if d < valid)      # valid from the working day after the decision
        eve = max(d for d in yields if d < decided)
        weeks, day = yields[eve] - last(yields, decided - timedelta(days=42)), yields[decided] - yields[eve]
        steps, before, on = steps + 1, before + ((weeks > 0) == (new > old) and abs(weeks) > 0.004), on + ((day > 0) == (new > old) and abs(day) > 0.004)
        lines.append(f"  {decided}: step {new - old:+.2f}, six weeks before {weeks:+.2f}, on the day {day:+.2f}")
    lines.append(f"  same direction as the step: {before} of {steps} times before it, {on} of {steps} times on the day")
    lines.append("Ten-year yield after inflation and Bitcoin, year by year")
    price = {datetime.fromtimestamp(b[0] / 1000, timezone.utc).date(): float(b[1]) for y in range(2022, 2027)
             for b in json.loads(text(f"{BINANCE}?symbol=BTCUSDT&interval=1d&startTime={int(datetime(y, 1, 1, tzinfo=timezone.utc).timestamp() * 1000)}&limit=1"))}
    price[date(2027, 1, 1)] = float(json.loads(text(f"{BINANCE}?symbol=BTCUSDT&interval=1d&startTime={END - DAY}&limit=1"))[0][4])
    for y in range(2022, 2027):
        lines.append(f"  {y}: {last(after, date(y - 1, 12, 31)):.2f} to {last(after, date(y, 12, 24 if y == 2026 else 31)):.2f} %, Bitcoin {100 * (price[date(y + 1, 1, 1)] / price[date(y, 1, 1)] - 1):+.0f} %")
    return lines


# ---- straits -----------------------------------------------------------------------------------

STRAITS = {"chokepoint1": "Suez Canal", "chokepoint7": "Cape of Good Hope", "chokepoint4": "Bab el-Mandeb", "chokepoint6": "Strait of Hormuz", "chokepoint2": "Panama Canal"}


def ships(port: str, first: str, stop: str) -> tuple[float, float]:
    wanted = [{"statisticType": "avg", "onStatisticField": f, "outStatisticFieldName": f} for f in ("n_total", "n_tanker")]
    query = {"where": f"portid='{port}' AND date >= DATE '{first}' AND date < DATE '{stop}'", "outStatistics": json.dumps(wanted), "f": "json"}
    a = json.loads(text("https://services9.arcgis.com/weJ1QsnbMYJlCHdG/arcgis/rest/services/Daily_Chokepoints_Data/FeatureServer/0/query?"
                        + urllib.parse.urlencode(query)))["features"][0]["attributes"]
    return a["n_total"], a["n_tanker"]


def straits() -> list[str]:
    years = [(p, f"{y}-01-01", f"{y + 1}-01-01" if y < 2026 else "2026-12-21") for p in STRAITS for y in range(2022, 2027)]
    months = [("chokepoint6", f"2026-{m:02}-01", f"2026-{m + 1:02}-01" if m < 12 else "2026-12-21") for m in range(1, 13)]
    with ThreadPoolExecutor(6) as pool:
        got = list(pool.map(lambda a: ships(*a), years + months))
    lines = ["Ships a day, average of the year 2022 / 2023 / 2024 / 2025 / 2026 to 20 December"]
    for i, name in enumerate(STRAITS.values()):
        lines.append(f"  {name}: " + " / ".join(f"{a:.1f}" for a, _ in got[5 * i:5 * i + 5]))
    return [*lines, "Strait of Hormuz 2026 by month, ships (tankers): " + ", ".join(f"{a:.1f} ({t:.1f})" for a, t in got[len(years):])]


PARTS = {"quarters": quarters, "range": expected, "rates": rates, "straits": straits}

if __name__ == "__main__":
    chosen = [a for a in sys.argv[1:] if a in PARTS] or list(PARTS)
    print(f"Days up to {day_text(END - DAY)}")
    with ThreadPoolExecutor(len(chosen)) as pool:
        for part in pool.map(lambda c: PARTS[c](), chosen):
            print("\n".join(part))
