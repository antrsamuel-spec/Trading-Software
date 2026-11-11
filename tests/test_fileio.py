"""F-054: concurrent writers of the same file must not crash on Windows."""
import threading
from concurrent.futures import ThreadPoolExecutor

import pandas as pd

from tradinglab.fileio import replace, write_atomic


def test_many_threads_writing_and_reading_one_file(tmp_path):
    path = tmp_path / "part.parquet"
    errors = []

    def writer(k):
        try:
            frame = pd.DataFrame({"x": range(2000)}).assign(k=k)
            write_atomic(path, lambda t: frame.to_parquet(t))
        except Exception as exc:  # noqa: BLE001
            errors.append(repr(exc))

    def reader(_):
        try:
            if path.exists():
                pd.read_parquet(path)
        except Exception as exc:  # noqa: BLE001
            errors.append(repr(exc))

    with ThreadPoolExecutor(16) as pool:
        list(pool.map(lambda k: writer(k) if k % 2 else reader(k), range(200)))
    assert errors == [] and len(pd.read_parquet(path)) == 2000
    assert not list(tmp_path.glob("*.tmp"))  # no temporary files left behind


def test_replace_retries_while_the_target_is_busy(tmp_path, monkeypatch):
    import os
    target, temp = tmp_path / "a.json", tmp_path / "a.json.x.tmp"
    temp.write_text("new"); target.write_text("old")
    real, calls = os.replace, []

    def flaky(src, dst):
        calls.append(1)
        if len(calls) < 3:
            raise PermissionError("[WinError 5] Access is denied")
        real(src, dst)
    monkeypatch.setattr(os, "replace", flaky)
    replace(temp, target, pause=0)
    assert target.read_text() == "new" and len(calls) == 3
