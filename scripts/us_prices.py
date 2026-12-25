"""Loads the history of the US figures that ship with the app: python scripts/us_prices.py (D-144)

The US Bureau of Labor Statistics answers 25 questions a day per connection, too few for a table of all parts of
inflation. So the past ships with the app (frontend/src/economy/us_figures.json) and a visitor's browser asks only for
months that came out later. Run this after a release; it needs three questions. Public domain (US government).

The weights of the parts are calculated, not copied: between two Decembers the total is an exact weighted sum of its
parts, so a year of index numbers gives the weights back, to about 0.05 percentage points. A split that leaves an error
larger than rounding is refused, because then a part is missing.
"""
from __future__ import annotations

import json
import sys
import urllib.request
from datetime import datetime, timezone
from pathlib import Path

import numpy as np

TARGET = Path(__file__).resolve().parents[1] / "frontend" / "src" / "economy" / "us_figures.json"
URL = "https://api.bls.gov/publicAPI/v1/timeseries/data/"
YEARS = 10  # the most that one question without a key may cover

# The parts of consumer prices: code of the item; U = as measured, S = adjusted for the season.
PARTS = ["SAF1", "SA0E", "SACL1E", "SASLE", "SAF11", "SEFV", "SETB01", "SEHF01", "SETA01", "SETA02", "SAA", "SAH1", "SAM2", "SAS4"]
HEADLINE = ["CUUR0000SA0", "CUSR0000SA0", "CUUR0000SA0L1E", "CUSR0000SA0L1E", "CES0000000001", "LNS14000000", "CES0500000003", "WPUFD4"]
# A total and all of its parts, from the top down; needed only for the weights.
SPLITS = [("SA0", ["SAF1", "SA0E", "SACL1E", "SASLE"]), ("SAF1", ["SAF11", "SEFV"]), ("SA0E", ["SACE", "SEHF"]),
          ("SACE", ["SETB01", "SETB02", "SEHE"]), ("SEHF", ["SEHF01", "SEHF02"]), ("SA0", ["SAH1", "SA0L2"]),
          ("SA0", ["SAC", "SAS"]), ("SAS", ["SAM2", "SASL5"]), ("SAC", ["SAD", "SAN"]), ("SAN", ["SAF1", "SANL1"]),
          ("SANL1", ["SAA", "SANL13"]), ("SA0L12E", ["SETA02", "SA0L12E4"])]
EXACT = 1e-4  # largest error allowed; a split with a missing part is off by more
SERIES = HEADLINE + [f"CU{kind}R0000{part}" for part in PARTS for kind in "US"]
HELPERS = sorted({f"CUUR0000{p}" for total, parts in SPLITS for p in [total, *parts]} - set(SERIES))


def ask(series: list[str], first: int, last: int) -> dict[str, dict[str, float]]:
    body = json.dumps({"seriesid": series, "startyear": str(first), "endyear": str(last)}).encode()
    request = urllib.request.Request(URL, body, {"Content-Type": "application/json"})
    with urllib.request.urlopen(request, timeout=60) as response:
        answer = json.load(response)
    if answer["status"] != "REQUEST_SUCCEEDED":
        raise SystemExit(f"The bureau refused: {answer.get('message')}")
    out: dict[str, dict[str, float]] = {}
    for s in answer["Results"]["series"]:
        out[s["seriesID"]] = {f"{d['year']}-{d['period'][1:]}": float(d["value"]) for d in s["data"]
                              if d["period"][0] == "M" and d["period"] != "M13" and d["value"].strip() not in ("", "-")}
    return out


def split(got: dict[str, dict[str, float]], total: str, parts: list[str], year: int) -> dict[str, float] | None:
    """Shares of the parts in the total in December before `year`, from that year's months."""
    base, names = f"{year - 1}-12", [total, *parts]
    index = [got[f"CUUR0000{n}"] for n in names]
    if any(base not in s for s in index):
        return None
    months = [f"{year}-{m:02d}" for m in range(1, 13) if all(f"{year}-{m:02d}" in s for s in index)]
    if len(months) < len(parts) + 1:
        return None
    grown = np.array([[s[m] / s[base] - 1 for s in index] for m in months])
    scale = 1e4  # the last row makes the shares add up to one
    a = np.vstack([grown[:, 1:], np.ones(len(parts))]) * scale
    share = np.linalg.lstsq(a, np.append(grown[:, 0], 1) * scale, rcond=None)[0]
    error = float(np.abs(grown[:, 1:] @ share - grown[:, 0]).max())
    if error > EXACT or share.min() < 0:
        print(f"  {year} {total}: refused, error {error:.1e}")
        return None
    return dict(zip(parts, share.tolist()))


def weights(got: dict[str, dict[str, float]], year: int) -> dict[str, float]:
    """Percent of all consumer prices, December before `year`."""
    known = {"SA0": 100.0}
    for total, parts in SPLITS:
        if total == "SA0L12E" and all(p in known for p in ("SAF1", "SA0E", "SAH1")):
            known[total] = 100 - known["SAF1"] - known["SA0E"] - known["SAH1"]
        share = split(got, total, parts, year) if total in known else None
        for part, value in (share or {}).items():
            known.setdefault(part, known[total] * value)
    return {p: round(known[p], 2) for p in PARTS if p in known}


def main() -> None:
    now = datetime.now(timezone.utc)
    first = now.year - YEARS + 1
    got: dict[str, dict[str, float]] = {}
    wanted = SERIES + HELPERS
    for k in range(0, len(wanted), 25):
        got |= ask(wanted[k:k + 25], first, now.year)
    empty = [s for s in SERIES if not got.get(s)]
    if empty:
        raise SystemExit(f"No numbers for {empty}; nothing written.")
    months = sorted({m for s in SERIES for m in got[s]})
    out = {"_": "US figures up to the day of loading, made by scripts/us_prices.py. Source: US Bureau of Labor Statistics (public domain).",
           "loaded": now.strftime("%Y-%m-%d"), "months": [months[0], months[-1]], "series": {}}
    y, m = map(int, months[0].split("-"))
    every = []
    while (name := f"{y}-{m:02d}") <= months[-1]:
        every.append(name)
        y, m = (y, m + 1) if m < 12 else (y + 1, 1)
    # A month that was never published stays empty.
    out["series"] = {s: [got[s].get(name) for name in every] for s in SERIES}
    share = {f"{year - 1}-12": w for year in range(first + 1, now.year + 1) if (w := weights(got, year))}
    out["weights"] = share
    lines = ",\n".join(f'  {json.dumps(s)}: {json.dumps(v, separators=(",", ":"))}' for s, v in out["series"].items())
    head = json.dumps({k: v for k, v in out.items() if k != "series"}, ensure_ascii=False)[:-1]
    TARGET.write_text(f'{head}, "series": {{\n{lines}\n}}}}\n', encoding="utf-8", newline="\n")
    print(*(f"{december}: {w}" for december, w in share.items()), sep="\n")
    print(f"{TARGET.name}: {len(SERIES)} series, {months[0]} to {months[-1]}, {TARGET.stat().st_size // 1000} kB; newest month per series: "
          + ", ".join(sorted({max(got[s]) for s in SERIES})))


if __name__ == "__main__":
    sys.exit(main())
