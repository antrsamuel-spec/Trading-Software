"""Makes the stored copy of the BIS statistics the economy screens use while the BIS cannot be asked (D-166).

Run now and then:  python scripts/bis_snapshot.py [folder for the downloads]
It reads the BIS bulk files and writes frontend/src/economy/bis_stored.json. Nothing is estimated or filled in:
a missing value stays missing. Source: BIS, https://data.bis.org (terms: https://data.bis.org/help/legal).
"""

from __future__ import annotations

import csv
import io
import json
import math
import sys
import tempfile
import urllib.request
import zipfile
from datetime import date, timedelta
from email.utils import parsedate_to_datetime
from pathlib import Path

BULK = "https://data.bis.org/static/bulk/WS_{}_csv_flat.zip"
TARGET = Path(__file__).parents[1] / "frontend" / "src" / "economy" / "bis_stored.json"
YEARS = 25
GAP = 10  # days without a value after which a daily series has a hole, not an unchanged rate


def number(text: str) -> float | None:
    try:
        value = float(text)
    except ValueError:
        return None
    return value if math.isfinite(value) else None


def series(pairs: list[tuple[str, str]]) -> list[list]:
    """[period, value] oldest first, without the missing ones."""
    return [[period, v] for period, text in sorted(pairs) if (v := number(text)) is not None]


def changes(pairs: list[tuple[str, str]]) -> dict:
    """A daily series as its days of change and its last day; a null marks where a hole starts."""
    out: list[list] = []
    last_day: date | None = None
    for period, value in series(pairs):
        day = date.fromisoformat(period)
        if last_day is not None and (day - last_day).days > GAP:
            out.append([(last_day + timedelta(days=1)).isoformat(), None])
        if not out or out[-1][1] != value:
            out.append([period, value])
        last_day = day
    return {"end": last_day.isoformat() if last_day else None, "changes": out}


def thinned(pairs: list[tuple[str, str]], keep_from: str) -> list[list]:
    """Every day from `keep_from` on; before it the last value of each month."""
    months: dict[str, list] = {}
    recent = []
    for period, value in series(pairs):
        if period >= keep_from:
            recent.append([period, value])
        else:
            months[period[:7]] = [period, value]
    return [*months.values(), *recent]


def collect(path: Path, wanted: dict[str, str], keys: tuple[str, ...], since: str) -> dict[tuple, list]:
    """Rows of one bulk file that match `wanted` (column: code), grouped by `keys`."""
    out: dict[tuple, list] = {}
    with zipfile.ZipFile(path) as z, z.open(z.namelist()[0]) as f:
        rows = csv.reader(io.TextIOWrapper(f, encoding="utf-8-sig"))
        head = [h.split(":")[0] for h in next(rows)]
        test = [(head.index(k), v) for k, v in wanted.items()]
        group = [head.index(k) for k in keys]
        when, value = head.index("TIME_PERIOD"), head.index("OBS_VALUE")
        for row in rows:
            # Coded cells look like "US: United States".
            if row[when] >= since and all(row[i].split(":")[0] == v for i, v in test):
                code = tuple(row[i].split(":")[0] for i in group)
                if len(code[0]) == 2:
                    out.setdefault(code, []).append((row[when], row[value]))
    return out


def download(name: str, folder: Path) -> tuple[Path, str]:
    target = folder / f"WS_{name}.zip"
    request = urllib.request.Request(BULK.format(name), headers={"User-Agent": "market-data-client/1.0"})
    with urllib.request.urlopen(request, timeout=300) as r:
        made = parsedate_to_datetime(r.headers["Last-Modified"]).date().isoformat()
        target.write_bytes(r.read())
    return target, made


def main(folder: Path) -> None:
    folder.mkdir(parents=True, exist_ok=True)
    files = {name: download(name, folder) for name in ("CBPOL", "LONG_CPI", "EER", "TC", "SPP")}
    today = date.today()
    since = f"{today.year - YEARS}-01"
    rates = collect(files["CBPOL"][0], {"FREQ": "D"}, ("REF_AREA",), since)
    cpi = collect(files["LONG_CPI"][0], {"FREQ": "M", "UNIT_MEASURE": "771"}, ("REF_AREA",), since)
    eer = collect(files["EER"][0], {"FREQ": "D", "EER_TYPE": "N", "EER_BASKET": "B"}, ("REF_AREA",), since)
    debt = collect(files["TC"][0], {"FREQ": "Q", "TC_LENDERS": "A", "VALUATION": "M", "UNIT_TYPE": "770", "TC_ADJUST": "A"},
                   ("BORROWERS_CTY", "TC_BORROWERS"), str(today.year - 4))
    houses = collect(files["SPP"][0], {"FREQ": "Q", "VALUE": "R", "UNIT_MEASURE": "771"}, ("REF_AREA",), str(today.year - 4))
    keep_from = (today - timedelta(days=430)).isoformat()
    debts: dict[str, dict] = {}
    for (area, who), pairs in debt.items():
        if who in ("G", "H"):
            debts.setdefault(area, {})[who] = series(pairs)[-5:]
    stored = {
        "made": min(made for _, made in files.values()),
        "source": "BIS, https://data.bis.org",
        "rates": {a: changes(p) for (a,), p in sorted(rates.items())},
        "inflation": {a: series(p) for (a,), p in sorted(cpi.items())},
        "strength": {a: thinned(p, keep_from) for (a,), p in sorted(eer.items())},
        "debt": dict(sorted(debts.items())),
        "houses": {a: series(p)[-1:] for (a,), p in sorted(houses.items())},
    }
    TARGET.write_text(json.dumps(stored, separators=(",", ":")) + "\n", encoding="utf-8")
    print(f"{TARGET.name}: files of {stored['made']}, {TARGET.stat().st_size:,} bytes, "
          + ", ".join(f"{k} {len(stored[k])}" for k in ("rates", "inflation", "strength", "debt", "houses")))


if __name__ == "__main__":
    main(Path(sys.argv[1]) if len(sys.argv) > 1 else Path(tempfile.gettempdir()) / "bis_bulk")
