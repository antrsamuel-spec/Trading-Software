#!/usr/bin/env python3
"""Record a timestamped changelog entry as its own short Obsidian note.

Why this exists: the project owner asked that literally every change be
documented with timestamps usable as future references, in short, organized
notes. Hand-written logs miss things, so this tool measures what changed:

  * the timestamp comes from the system clock, never from the author;
  * every project file is hashed and compared with the previous snapshot, so
    the entry lists exactly which files were added, modified or removed;
  * a unified diff of every modified text file is saved next to the entry.

Layout (all regenerated except the entry notes themselves):

  Notes/Timeline.md                        one row per day
  Notes/Changelog/2026-11-09.md            one row per entry that day
  Notes/Changelog/2026-11-09/CL-...Z.md    the entry (frontmatter + body + files)
  Notes/Changelog/diffs/CL-...Z.md         line diffs for that entry
  Notes/Manifests/CL-...Z.json             every file and hash at that moment

Usage (stdin is the free-text body):

    python scripts/notelog.py --title "Add cache" --area data \
        --why "Re-requests must not hit the provider" \
        --verified "pytest tests/test_cache.py: 12 passed" \
        --plain "Prices are now saved on this computer, so asking twice doesn't download twice." \
        --links "D-005 Cache format,F-001 Yahoo newest row is provisional" <<'EOF'
    What was done.
    EOF

Standard library only, so it works before the virtual environment exists.
"""
from __future__ import annotations

import argparse
import difflib
import hashlib
import json
import os
import re
import shutil
import sys
from datetime import datetime, timezone
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
NOTES = ROOT / "Notes"
CHANGELOG = NOTES / "Changelog"
DIFFS = CHANGELOG / "diffs"
MANIFESTS = NOTES / "Manifests"
LATEST = MANIFESTS / "latest.json"
TIMELINE = NOTES / "Timeline.md"

# The log's own output is excluded, otherwise every entry would report itself.
EXCLUDED_DIRS = {"__pycache__", ".pytest_cache", ".obsidian", ".venv", "node_modules"}
EXCLUDED_PREFIXES = (CHANGELOG, MANIFESTS)
EXCLUDED_FILES = {TIMELINE}
# Third-party bundles and images are hashed and listed but never diffed.
NO_DIFF_PARTS = {"vendor", "assets"}
DAY_PATTERN = re.compile(r"^\d{4}-\d{2}-\d{2}$")


def shadow_dir() -> Path:
    """Copy of each file as last logged: the 'before' side of diffs. Outside OneDrive."""
    if os.environ.get("TRADING_HOME"):
        return Path(os.environ["TRADING_HOME"]) / "notelog-shadow"
    if os.environ.get("LOCALAPPDATA"):
        return Path(os.environ["LOCALAPPDATA"]) / "TradingSoftware" / "notelog-shadow"
    return Path.home() / ".local" / "share" / "TradingSoftware" / "notelog-shadow"


def iter_files():
    for path in sorted(ROOT.rglob("*")):
        if not path.is_file() or path in EXCLUDED_FILES:
            continue
        if path.name.startswith(".env") and path.name != ".env.example":
            continue  # keys: the notes are public, so not even their hash goes in
        if any(part in EXCLUDED_DIRS for part in path.relative_to(ROOT).parts):
            continue
        if any(prefix in path.parents for prefix in EXCLUDED_PREFIXES):
            continue
        yield path


def describe(path: Path) -> dict:
    data = path.read_bytes()
    if b"\0" not in data:
        # Text: ignore Windows vs Unix line endings, so a git checkout that only
        # rewrites them is not reported as a change (F-022).
        data = data.replace(b"\r\n", b"\n")
    return {"sha256": hashlib.sha256(data).hexdigest(), "bytes": len(data), "lines": data.count(b"\n")}


def write(path: Path, text: str) -> None:
    """Always write Unix line endings, matching what git stores (F-022)."""
    with path.open("w", encoding="utf-8", newline="\n") as handle:
        handle.write(text)


def read_text(path: Path) -> list[str] | None:
    try:
        return path.read_text(encoding="utf-8").splitlines(keepends=True)
    except (UnicodeDecodeError, OSError):
        return None


def write_diffs(entry_id: str, modified: list[str], shadow: Path) -> Path | None:
    chunks: list[str] = []
    for rel in modified:
        if NO_DIFF_PARTS.intersection(Path(rel).parts):
            chunks.append(f"### {rel}\n\n(binary or third-party file: diff omitted, see hashes)\n")
            continue
        before, after = read_text(shadow / rel), read_text(ROOT / rel)
        if before is None or after is None:
            chunks.append(f"### {rel}\n\n(binary file or no earlier copy: diff unavailable)\n")
            continue
        diff = "".join(difflib.unified_diff(before, after, f"a/{rel}", f"b/{rel}"))
        chunks.append(f"### {rel}\n\n````diff\n{diff}\n````\n")
    if not chunks:
        return None
    DIFFS.mkdir(parents=True, exist_ok=True)
    out = DIFFS / f"{entry_id}.md"
    write(out, f"# Diffs for {entry_id}\n\nEntry: [[{entry_id}]]\n\n" + "\n".join(chunks))
    return out


def sync_shadow(current: dict, removed: list[str], shadow: Path) -> None:
    for rel in removed:
        (shadow / rel).unlink(missing_ok=True)
    for rel in current:
        target = shadow / rel
        target.parent.mkdir(parents=True, exist_ok=True)
        shutil.copyfile(ROOT / rel, target)


def file_rows(names, current, previous, kind) -> list[str]:
    rows = []
    for rel in names:
        if kind == "removed":
            rows.append(f"| removed | `{rel}` | {previous[rel]['sha256'][:12]} | - | - |")
            continue
        now = current[rel]
        delta = f" ({now['lines'] - previous[rel]['lines']:+d})" if kind == "modified" else ""
        rows.append(f"| {kind} | `{rel}` | {now['sha256'][:12]} | {now['bytes']} | {now['lines']}{delta} |")
    return rows


def frontmatter(path: Path) -> dict:
    text = path.read_text(encoding="utf-8")
    if not text.startswith("---\n"):
        return {}
    block = text[4:text.index("\n---", 4)]
    out = {}
    for line in block.splitlines():
        key, _, value = line.partition(": ")
        out[key.strip()] = value.strip().strip('"')
    return out


def rebuild_indexes() -> None:
    """Regenerate the day notes and the Timeline from the entry notes."""
    days = sorted(p for p in CHANGELOG.iterdir() if p.is_dir() and DAY_PATTERN.match(p.name))
    timeline = ["---", "tags: [timeline]", "---", "", "# Timeline", "", "> **In plain words:** the diary of the project, one line per day.", "",
                "One row per UTC day. Open a day to see its entries. Regenerated by `scripts/notelog.py`.", "",
                "| Day (UTC) | Entries | Files touched | Areas |", "|---|---|---|---|"]
    for day_dir in days:
        entries = sorted(day_dir.glob("CL-*.md"))
        metas = [frontmatter(e) for e in entries]
        lines = ["---", f"date: {day_dir.name}", "tags: [changelog-day]", "---", "",
                 f"# Changelog {day_dir.name}", "", "Up: [[Timeline]]", "",
                 "| Time (UTC) | Entry | Area | Files | Title |", "|---|---|---|---|---|"]
        for entry, meta in zip(entries, metas):
            time_part = meta.get("utc", "")[11:19]
            lines.append(f"| {time_part} | [[{entry.stem}]] | {meta.get('area', '')} | "
                         f"{meta.get('files_changed', '')} | {meta.get('title', '')} |")
        write(CHANGELOG / f"{day_dir.name}.md", "\n".join(lines) + "\n")
        files = sum(int(m.get("files_changed", 0) or 0) for m in metas)
        areas = ", ".join(sorted({m.get("area", "") for m in metas if m.get("area")}))
        timeline.append(f"| [[{day_dir.name}]] | {len(entries)} | {files} | {areas} |")
    write(TIMELINE, "\n".join(timeline) + "\n")


def split_links(text: str) -> list[str]:
    """Names separated by commas. A title may hold a comma itself: parts that only together name a note stay together."""
    notes, parts, out = {p.stem for p in ROOT.rglob("*.md")}, [x.strip() for x in text.split(",") if x.strip()], []
    while parts:
        size = next((n for n in range(len(parts), 0, -1) if ", ".join(parts[:n]) in notes), 1)
        out.append(", ".join(parts[:size]))
        parts = parts[size:]
    return out


def main() -> int:
    parser = argparse.ArgumentParser(description=__doc__.splitlines()[0])
    parser.add_argument("--title")
    parser.add_argument("--area", help="e.g. data, api, ui, docs, tooling, research, verification")
    parser.add_argument("--why")
    parser.add_argument("--verified", help="What was run or checked, or 'not verified: <reason>'")
    parser.add_argument("--plain", help="The change explained for anyone with basic computer knowledge (required)")
    parser.add_argument("--links", default="", help="Comma-separated note names to link, e.g. 'D-005 Cache format'")
    parser.add_argument("--rebuild-only", action="store_true", help="Only regenerate day notes and Timeline")
    args = parser.parse_args()

    if args.rebuild_only:
        rebuild_indexes()
        return 0
    missing = [name for name in ("title", "area", "why", "verified", "plain") if not getattr(args, name)]
    if missing:
        parser.error("required: " + ", ".join(f"--{name}" for name in missing))

    if hasattr(sys.stdin, "reconfigure"):
        sys.stdin.reconfigure(encoding="utf-8")
    body = sys.stdin.read().strip() if not sys.stdin.isatty() else ""

    now_utc = datetime.now(timezone.utc).replace(microsecond=0)
    entry_id = "CL-" + now_utc.strftime("%Y%m%dT%H%M%SZ")
    day = now_utc.strftime("%Y-%m-%d")
    day_dir = CHANGELOG / day
    for directory in (day_dir, MANIFESTS):
        directory.mkdir(parents=True, exist_ok=True)

    previous = json.loads(LATEST.read_text(encoding="utf-8")) if LATEST.exists() else {}
    current = {path.relative_to(ROOT).as_posix(): describe(path) for path in iter_files()}
    added = sorted(set(current) - set(previous))
    removed = sorted(set(previous) - set(current))
    modified = sorted(k for k in current.keys() & previous.keys() if current[k]["sha256"] != previous[k]["sha256"])
    count = len(added) + len(modified) + len(removed)

    shadow = shadow_dir()
    diff_file = write_diffs(entry_id, modified, shadow)

    title = args.title.replace('"', "'")
    lines = [
        "---", f"id: {entry_id}", f"utc: {now_utc.isoformat()}", f"local: {now_utc.astimezone().isoformat()}",
        f"area: {args.area}", f'title: "{title}"', f"files_changed: {count}", "tags: [changelog]", "---", "",
        f"# {args.title}", "", f"Day: [[{day}]] · ID: `{entry_id}`", "",
        f"> **In plain words:** {args.plain}", "",
        f"- **Why:** {args.why}", f"- **Verified:** {args.verified}",
    ]
    if diff_file:
        lines.append(f"- **Diffs:** [[{diff_file.stem}|line changes]]")
    links = split_links(args.links)
    if links:
        lines.append("- **Related:** " + ", ".join(f"[[{name}]]" for name in links))
    if body:
        lines += ["", body]
    rows = (file_rows(added, current, previous, "added") + file_rows(modified, current, previous, "modified")
            + file_rows(removed, current, previous, "removed"))
    lines += ["", "## Files", ""]
    lines += (["| Change | File | SHA-256 (12) | Bytes | Lines |", "|---|---|---|---|---|"] + rows) if rows \
        else ["_No project files changed since the previous entry._"]
    write(day_dir / f"{entry_id}.md", "\n".join(lines) + "\n")

    payload = json.dumps(current, indent=1, sort_keys=True)
    write(MANIFESTS / f"{entry_id}.json", payload)
    write(LATEST, payload)
    sync_shadow(current, removed, shadow)
    rebuild_indexes()

    print(f"{entry_id}: {len(added)} added, {len(modified)} modified, {len(removed)} removed")
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
