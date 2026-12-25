"""Loads the weekly history of US oil and gas that ships with the app: python scripts/us_energy.py (D-144)

The source is the bulk download of the US Energy Information Administration (about 60 MB, made for programs; public
domain). It is read once into frontend/src/economy/us_energy.json, weeks since 2016. The newest week comes live through
/feeds/energy.json (tradinglab.api.energy; on the website frontend/api/energy.js). Run this now and then, so that no
weeks are missing between the history and the newest one.
"""
from __future__ import annotations

import io
import json
import sys
import urllib.request
import zipfile
from datetime import date, datetime, timedelta, timezone
from pathlib import Path

TARGET = Path(__file__).resolve().parents[1] / "frontend" / "src" / "economy" / "us_energy.json"
BULK = "https://www.eia.gov/opendata/bulk/{}.zip"
FROM = "20160101"
SERIES = {
    "PET": ["WCESTUS1", "W_EPC0_SAX_YCUOK_MBBL", "WCSSTUS1", "WGTSTUS1", "WDISTUS1", "WCRFPUS2", "WCRIMUS2", "WCREXUS2",
            "WCRRIUS2", "WPULEUS3", "WRPUPUS2", "RWTC"],
    "NG": ["NW2_EPG0_SWO_R48_BCF"],
}


def read(name: str, wanted: list[str]) -> dict[str, dict[str, float]]:
    print(f"loading {name}.zip …")
    with urllib.request.urlopen(BULK.format(name), timeout=300) as response:
        packed = zipfile.ZipFile(io.BytesIO(response.read()))
    keys = {f"{name}.{s}.W": s for s in wanted}
    found: dict[str, dict[str, float]] = {}
    with packed.open(f"{name}.txt") as lines:
        for line in lines:
            # Only the beginning is looked at: reading every line as JSON would take minutes.
            head = line[:80].decode("utf-8", "replace")
            hit = next((k for k in keys if f'"{k}"' in head), None)
            if hit:
                found[keys[hit]] = {d: float(v) for d, v in json.loads(line)["data"] if v is not None and d >= FROM}
                if len(found) == len(keys):
                    break
    return found


def main() -> None:
    got: dict[str, dict[str, float]] = {}
    for name, wanted in SERIES.items():
        got |= read(name, wanted)
    missing = [s for wanted in SERIES.values() for s in wanted if not got.get(s)]
    if missing:
        raise SystemExit(f"No numbers for {missing}; nothing written.")
    days = sorted({d for values in got.values() for d in values})
    first, last = (datetime.strptime(d, "%Y%m%d").date() for d in (days[0], days[-1]))
    weeks: list[date] = [first + timedelta(days=7 * k) for k in range((last - first).days // 7 + 1)]
    odd = [d for d in days if (datetime.strptime(d, "%Y%m%d").date() - first).days % 7]
    if odd:
        raise SystemExit(f"Weeks that do not end on the same weekday: {odd[:5]}; nothing written.")
    table = {s: [got[s].get(w.strftime("%Y%m%d")) for w in weeks] for wanted in SERIES.values() for s in wanted}
    table = {s: [int(v) if v is not None and v == int(v) else v for v in values] for s, values in table.items()}
    head = {"_": "US oil and gas by week, made by scripts/us_energy.py. Source: US Energy Information Administration (public domain).",
            "loaded": datetime.now(timezone.utc).strftime("%Y-%m-%d"), "first": weeks[0].isoformat()}
    lines = ",\n".join(f'  {json.dumps(s)}: {json.dumps(v, separators=(",", ":"))}' for s, v in table.items())
    TARGET.write_text(json.dumps(head, ensure_ascii=False)[:-1] + f', "series": {{\n{lines}\n}}}}\n', encoding="utf-8", newline="\n")
    print(f"{TARGET.name}: {len(table)} series, {weeks[0]} to {weeks[-1]}, {TARGET.stat().st_size // 1000} kB")
    for s, v in table.items():
        print(f"  {s}: {v[-3:]}")


if __name__ == "__main__":
    sys.exit(main())
