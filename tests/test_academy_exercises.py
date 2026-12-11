"""Every Academy Python exercise (D-110) is checked here, with the same rules as the browser's lab:

* the solution passes its checks,
* the starter code does not (an exercise that is solved before the learner types is no exercise),
* ids are unique, and the checks finish quickly.

The browser runs the same code under Pyodide (numpy); this runs it under the project's CPython.
"""
from __future__ import annotations

import ast
import io
import re
import time
from contextlib import redirect_stdout
from pathlib import Path

import pytest

LESSONS = Path(__file__).resolve().parents[1] / "frontend" / "src" / "academy" / "lessons"


def exercises() -> list[tuple[str, dict[str, str]]]:
    found = []
    for path in sorted(LESSONS.glob("*.lesson")):
        lines = path.read_text(encoding="utf-8").replace("\r\n", "\n").split("\n")
        i = 0
        while i < len(lines):
            m = re.match(r"^:::exercise\s+([a-z0-9-]+)", lines[i].strip())
            if not m:
                i += 1
                continue
            parts: dict[str, list[str]] = {"text": []}
            into = "text"
            i += 1
            while lines[i].strip() != ":::":
                marker = re.match(r"^~~~\s*(\w*)\s*$", lines[i])
                if marker:
                    into = marker.group(1) or "end"
                    parts[into] = []
                else:
                    parts[into].append(lines[i])
                i += 1
            found.append((f"{path.stem}:{m.group(1)}", {k: "\n".join(v).strip("\n") for k, v in parts.items()}))
            i += 1
    return found


ALL = exercises()


def run(code: str, check: str) -> str | None:
    """None when the checks pass, else what the learner would be told."""
    ns: dict = {"__name__": "__main__"}
    with redirect_stdout(io.StringIO()):
        try:
            exec(compile(code, "<your code>", "exec"), ns)
            exec(compile(check, "<check>", "exec"), ns)
        except AssertionError as e:
            return str(e) or "A check failed."
        except Exception as e:  # noqa: BLE001 - any error counts as not passing
            return f"{type(e).__name__}: {e}"
    return None


def test_exercises_exist_and_ids_are_unique():
    ids = [name.split(":")[1] for name, _ in ALL]
    assert len(ids) == len(set(ids)), "two exercises share an id"


@pytest.mark.parametrize("name,ex", ALL, ids=[n for n, _ in ALL])
def test_solution_passes_and_starter_does_not(name, ex):
    started = time.perf_counter()
    assert run(ex["solution"], ex["check"]) is None, f"{name}: the solution fails: {run(ex['solution'], ex['check'])}"
    assert time.perf_counter() - started < 5, f"{name}: too slow for the browser lab"
    assert run(ex["starter"], ex["check"]) is not None, f"{name}: the starter code already passes the checks"
    # Every assert in a check tells the learner what is wrong.
    for node in ast.walk(ast.parse(ex["check"])):
        if isinstance(node, ast.Assert):
            assert node.msg is not None, f"{name}: the assert on line {node.lineno} of the check needs a hint message"
