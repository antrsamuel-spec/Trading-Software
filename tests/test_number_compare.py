"""The rules of the number check (OBRIUM item 30): a figure as shown against the exchange's own."""

import json
import shutil
import subprocess
from pathlib import Path

import pytest

ROOT = Path(__file__).resolve().parents[1]

pytestmark = pytest.mark.skipif(not shutil.which("node"), reason="needs node, which the engine in the browser has not")


def run(expression: str):
    code = f"import * as m from {json.dumps((ROOT / 'scripts' / 'number_compare.mjs').as_uri())}; console.log(JSON.stringify({expression}))"
    out = subprocess.run(["node", "--input-type=module", "-e", code], capture_output=True, text=True, encoding="utf-8", check=True)
    return json.loads(out.stdout)


def test_reads_figures_the_way_the_screen_writes_them():
    assert run('m.shown("$48,543.2")') == {"value": 48543.2, "step": 0.1}
    assert run('m.shown("\\u22121.23%")') == {"value": -0.0123, "step": 0.0001}
    assert run('m.shown("$2.1B")') == {"value": 2_100_000_000, "step": 100_000_000}
    assert run('m.shown("0.0100%")') == {"value": 0.0001, "step": 0.000001}
    assert run('m.shown("\\u2026")') is None


def test_rounding_on_screen_is_allowed_and_a_wrong_figure_is_not():
    assert run('m.agrees("$2.1B", 2_140_000_000, { rel: 0.001 })') is True
    assert run('m.agrees("48,543.2", 48560, { rel: 0.001 })') is True
    assert run('m.agrees("48,543.2", 48543.2 * 1.01, { rel: 0.001 })') is False
    assert run('m.agrees("+1.20%", -0.012, { abs: 0.0015 })') is False


def test_a_missing_figure_never_agrees():
    assert run('m.agrees("\\u2026", 1, { rel: 1 })') is False
    assert run('m.agrees("12", null, { rel: 1 })') is False
    assert run('m.agrees("12", NaN, { rel: 1 })') is False


def test_the_wrong_reference_switch_changes_only_the_named_figure():
    assert run('m.spoil("price", 100, "price")') == 101
    assert run('m.spoil("mark", 100, "price")') == 100
    assert run('m.spoil("funding", 0.0001, "funding")') > 0.001
