"""OBRIUM analyses only: no code may place, change or cancel an order (rule A6)."""

from __future__ import annotations

import re
import sys
from pathlib import Path

import pytest

ROOT = Path(__file__).parents[1]
# Order endpoints of the exchanges the app reads, and the private trading calls of Deribit.
ORDERS = re.compile(r"(/[fd]?api/v\d/(order|batchOrders|allOpenOrders|leverage|marginType)\b|/v5/(order|position)/|private/(buy|sell|cancel|edit)\b|"
                    r"X-MBX-APIKEY|X-BAPI-API-KEY)")


@pytest.mark.skipif(sys.platform == "emscripten", reason="the browser engine does not see the whole project")
def test_no_order_endpoint_or_trading_key_exists_in_the_code():
    found, scanned = [], 0
    for folder in ("src", "frontend/src", "api", "scripts"):
        for path in (ROOT / folder).rglob("*"):
            if path.suffix in {".py", ".ts", ".tsx", ".mjs", ".js"} and "node_modules" not in path.parts:
                scanned += 1
                for n, line in enumerate(path.read_text(encoding="utf-8", errors="replace").splitlines(), 1):
                    if ORDERS.search(line):
                        found.append(f"{path.relative_to(ROOT)}:{n}")
    assert scanned > 100
    assert found == []
