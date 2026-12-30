"""The app asks for Binance's addresses in one place only, its adapter (D-196), so that another can take its place."""
import re
from pathlib import Path

SRC = Path(__file__).resolve().parents[1] / "frontend" / "src"
# connections.ts lists the hosts a choice allows; budget.ts counts against Binance's own request limit.
ALLOWED = {"connections.ts", "live/budget.ts"}


def test_binance_addresses_live_in_the_adapter():
    named = []
    for path in [*SRC.rglob("*.ts"), *SRC.rglob("*.tsx")]:
        name = path.relative_to(SRC).as_posix()
        if name in ALLOWED or name.startswith("providers/") or ".test." in name:
            continue
        if re.search(r"(https|wss)://[a-z0-9.-]*binance\.(com|vision)/(fapi|api|futures|market|public)", path.read_text(encoding="utf-8")):
            named.append(name)
    assert not named
