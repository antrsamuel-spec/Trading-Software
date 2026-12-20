"""Local history that is only ever added to: funding, daily candles and open interest per coin (D-135, D-137).

One Parquet file per kind and coin, rows indexed by time (UTC). Three rules:

  * A value once stored is never overwritten. If the source later shows another number for the same
    time, the stored one stays and the difference is counted in `conflicts`.
  * Each file remembers which periods were asked for (`covered`), so nothing is downloaded twice and
    a period nobody asked for is not mistaken for one without data.
  * A missing value stays missing; gaps are reported, never filled.
"""
from __future__ import annotations

import json
import re
from dataclasses import dataclass, field
from pathlib import Path

import pandas as pd
import pyarrow as pa
import pyarrow.parquet as pq

from ..fileio import read_parquet_table, write_atomic

_META_KEY = b"tradinglab-history"
Span = tuple[pd.Timestamp, pd.Timestamp]   # [start, end)


def utc(value) -> pd.Timestamp:
    t = pd.Timestamp(value)
    return (t.tz_localize("UTC") if t.tzinfo is None else t.tz_convert("UTC")).as_unit("ns")


def merge_spans(spans: list[Span]) -> list[Span]:
    out: list[Span] = []
    for a, b in sorted(s for s in spans if s[0] < s[1]):
        if out and a <= out[-1][1]:
            out[-1] = (out[-1][0], max(out[-1][1], b))
        else:
            out.append((a, b))
    return out


def missing_spans(covered: list[Span], start: pd.Timestamp, end: pd.Timestamp) -> list[Span]:
    """The parts of [start, end) that were never asked for."""
    out, at = [], start
    for a, b in merge_spans(covered):
        if b <= at:
            continue
        if a >= end:
            break
        if a > at:
            out.append((at, a))
        at = max(at, b)
    if at < end:
        out.append((at, end))
    return out


@dataclass
class Series:
    frame: pd.DataFrame
    covered: list[Span] = field(default_factory=list)
    conflicts: int = 0


class HistoryStore:
    def __init__(self, root: Path):
        self.root = Path(root)
        self._open: dict[tuple[str, str], Series] = {}

    def path(self, kind: str, symbol: str) -> Path:
        return self.root / kind / f"{re.sub(r'[^A-Za-z0-9]', '_', symbol)}.parquet"

    def read(self, kind: str, symbol: str) -> Series:
        hit = self._open.get((kind, symbol))
        if hit is not None:
            return hit
        path, out = self.path(kind, symbol), Series(pd.DataFrame())
        if path.exists():
            try:
                table = read_parquet_table(path)  # F-059, F-064
                meta = json.loads(table.schema.metadata[_META_KEY].decode())
                frame = table.to_pandas().set_index("ts")
                frame.index = frame.index.as_unit("ns")
                out = Series(frame, [(utc(a), utc(b)) for a, b in meta["covered"]], int(meta["conflicts"]))
            except (OSError, KeyError, TypeError, ValueError, pa.ArrowException) as exc:
                # Never write over a file that cannot be read: it may hold values nobody else has any more.
                raise OSError(f"The local history file {path.name} ({kind}) cannot be read: {exc}. Move it away to start a new one.") from exc
        self._open[(kind, symbol)] = out
        return out

    def add(self, kind: str, symbol: str, frame: pd.DataFrame, span: Span | None) -> Series:
        """Adds new rows; existing rows win. `span` is the period the rows were asked for."""
        old = self.read(kind, symbol)
        new = frame[~frame.index.duplicated(keep="last")].sort_index()
        conflicts = old.conflicts
        if len(old.frame) and len(new):
            both = old.frame.index.intersection(new.index)
            if len(both):
                a, b = old.frame.loc[both], new.loc[both].reindex(columns=old.frame.columns)
                differs = (a - b).abs() > 1e-9 * a.abs()
                conflicts += int(differs.any(axis=1).sum())
            new = new[~new.index.isin(old.frame.index)]
        parts = [f for f in (old.frame, new) if len(f)]
        merged = pd.concat(parts).sort_index() if parts else old.frame
        covered = merge_spans([*old.covered, span] if span else old.covered)
        if len(merged) == len(old.frame) and covered == old.covered and conflicts == old.conflicts:
            return old
        out = Series(merged, covered, conflicts)
        self._write(kind, symbol, out)
        self._open[(kind, symbol)] = out
        return out

    def _write(self, kind: str, symbol: str, s: Series) -> None:
        path = self.path(kind, symbol)
        path.parent.mkdir(parents=True, exist_ok=True)
        frame = s.frame if len(s.frame) else pd.DataFrame(index=pd.DatetimeIndex([], tz="UTC").as_unit("ns"))
        table = pa.Table.from_pandas(frame.rename_axis("ts").reset_index(), preserve_index=False)
        meta = {"covered": [[a.isoformat(), b.isoformat()] for a, b in s.covered], "conflicts": s.conflicts}
        table = table.replace_schema_metadata({_META_KEY: json.dumps(meta).encode()})
        write_atomic(path, lambda temporary: pq.write_table(table, temporary))  # F-054

    def create(self, kind: str, symbol: str) -> None:
        """An empty file: from now on this coin belongs to the history."""
        if not self.path(kind, symbol).exists():
            out = Series(pd.DataFrame())
            self._write(kind, symbol, out)
            self._open[(kind, symbol)] = out

    def remove(self, kind: str, symbol: str) -> None:
        self._open.pop((kind, symbol), None)
        self.path(kind, symbol).unlink(missing_ok=True)

    def symbols(self, kind: str) -> list[str]:
        folder = self.root / kind
        return sorted(p.stem for p in folder.glob("*.parquet")) if folder.exists() else []

    def missing(self, kind: str, symbol: str, start, end) -> list[Span]:
        return missing_spans(self.read(kind, symbol).covered, utc(start), utc(end))
