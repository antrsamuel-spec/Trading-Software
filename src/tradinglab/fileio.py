"""Safe file replacement on Windows (F-054).

Every file the app writes is first written to a uniquely named temporary file and then
swapped into place, so a reader never sees half a file. On Windows that swap fails with
"Access is denied" while another request has the target open (for example the chart's
background refresh reading today's cache file while a backtest writes it). This helper
serialises writers of the same file inside the app and retries the swap briefly.
"""
from __future__ import annotations

import os
import threading
import time
import uuid
from pathlib import Path
from typing import Callable, TypeVar

T = TypeVar("T")

_GUARD = threading.Lock()
_LOCKS: dict[str, threading.Lock] = {}
RETRIES = 40          # about 4 seconds in total
PAUSE = 0.1


def _lock_for(path: Path) -> threading.Lock:
    key = os.path.normcase(os.path.abspath(path))
    with _GUARD:
        return _LOCKS.setdefault(key, threading.Lock())


def temporary_path(path: Path) -> Path:
    return path.with_name(f"{path.name}.{uuid.uuid4().hex}.tmp")


def replace(temporary: Path, path: Path, retries: int = RETRIES, pause: float = PAUSE) -> None:
    """os.replace with retries on Windows sharing violations."""
    for attempt in range(retries):
        try:
            os.replace(temporary, path)
            return
        except PermissionError:
            if attempt + 1 == retries:
                raise
            time.sleep(pause)


def read_retry(read: Callable[[], T], retries: int = RETRIES, pause: float = PAUSE) -> T:
    """Run a file read, retrying briefly if Windows reports the file busy (F-059).

    Opening a file at the instant another thread swaps a new version into place can fail
    with a sharing violation ("being used by another process"); a moment later it succeeds.
    """
    for attempt in range(retries):
        try:
            return read()
        except PermissionError:
            if attempt + 1 == retries:
                raise
            time.sleep(pause)
    raise AssertionError("unreachable")


def read_parquet_table(path: Path):
    """One Parquet file as a pyarrow table (F-059 retries, F-064).

    `partitioning=None`: never turn folder names such as `symbol=BTC` into extra columns.
    pyarrow 22 (the browser build, D-092) does that for single files; pyarrow 26 does not.
    """
    import pyarrow.parquet as pq
    return read_retry(lambda: pq.read_table(path, partitioning=None))


def read_parquet_frame(path: Path):
    """One Parquet file as a pandas DataFrame, without folder-name columns (F-064)."""
    return read_parquet_table(path).to_pandas()


def write_atomic(path: Path, write: Callable[[Path], None]) -> None:
    """Call write(temporary) and swap the result into `path`; one writer per file at a time."""
    path.parent.mkdir(parents=True, exist_ok=True)
    with _lock_for(path):
        temporary = temporary_path(path)
        try:
            write(temporary)
            replace(temporary, path)
        finally:
            temporary.unlink(missing_ok=True)
