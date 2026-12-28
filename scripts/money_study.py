"""What liquidity, mood and attention showed: the numbers that the lessons of phase 62 quote (D-153 to D-155).

    python scripts/money_study.py fetch <folder>     # daily candles of ten coins and the outside figures, a few minutes
    python scripts/money_study.py report <folder>    # about a minute

The questions below were written down on 28 December 2026 before any result was looked at. No setting was changed
afterwards. Ten coins (those with a Wikipedia article in the app) are tested together, daily candles from
September 2023 to 25 December 2026, held 5 days and, for the slow figures, also 20 days.

liquidity   dollar liquidity up more than 1 % in four weeks, down more than 1 %; the Treasury's cash up more than
            50 billion in four weeks, down more than 50 billion
mood        fear and greed below 20, above 80, up more than 20 points in a week, down more than 20
attention   each coin's own article: views of the week more than 50 % above the 90-day average, more than 100 %,
            more than 30 % below
"""
from __future__ import annotations

import pickle
import sys
import time
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
sys.path.insert(0, str(ROOT / "src"))

from tradinglab.research.events import Loaded  # noqa: E402

sys.path.insert(0, str(ROOT / "scripts"))
from outside_study import one, say  # noqa: E402

START, END = "2023-09-01", "2026-12-25"
COINS = "BTC ETH SOL XRP DOGE ADA AVAX LINK LTC BCH".split()
PAUSE = 8.0


def fetch(folder: Path) -> None:
    from tradinglab.api.backtest_routes import BacktestRequest, _config, _load, with_money, with_payments
    from tradinglab.browser import connect_markets, create_browser_app
    app = create_browser_app()
    connect_markets(app)
    state = app.state
    folder.mkdir(parents=True, exist_ok=True)
    for name in COINS:
        to = folder / f"{name}.pkl"
        if to.exists():
            continue
        began = time.time()
        body = BacktestRequest(symbol=name, interval="1d", source="binance", start=f"{START}T00:00:00Z", end=f"{END}T00:00:00Z")
        spec, data, bars = _load(state.service, body, 365)
        data, bars = with_money(state, data, bars, "1d", {"liquidity", "fear", f"wiki:{name}"})
        # One rule for every market: each coin's own article goes into the column the rule reads.
        bars["money:wiki:BTC"] = bars.pop(f"money:wiki:{name}")
        data, bars = with_payments(state, spec, data, bars, "1d", "binance")
        to.write_bytes(pickle.dumps((name, bars, spec, _config(state.execution_config, body))))
        print(name, len(bars), "candles from", bars.index[0].date(), "|", "; ".join(data.warnings)[:200], flush=True)
        time.sleep(max(0.0, PAUSE - (time.time() - began)))


def report(folder: Path) -> None:
    coins = [Loaded(*pickle.loads((folder / f"{n}.pkl").read_bytes())) for n in COINS]
    wiki = dict(market="BTC", days=90)
    for hold in (5, 20):
        print(f"== held {hold} days")
        say("liquidity up more than 1 % in four weeks", coins, one("liq_net_change", "gt", 1, days=28), hold)
        say("liquidity down more than 1 % in four weeks", coins, one("liq_net_change", "lt", -1, days=28), hold)
        say("Treasury cash up more than 50 bn", coins, one("liq_tga_change", "gt", 50, days=28), hold)
        say("Treasury cash down more than 50 bn", coins, one("liq_tga_change", "lt", -50, days=28), hold)
        say("fear and greed below 20", coins, one("fear_greed", "lt", 20), hold)
        say("fear and greed above 80", coins, one("fear_greed", "gt", 80), hold)
    print("== quick changes and attention, held 5 days")
    say("mood up more than 20 points in a week", coins, one("fear_greed_change", "gt", 20, days=7), 5)
    say("mood down more than 20 points in a week", coins, one("fear_greed_change", "lt", -20, days=7), 5)
    say("views more than 50 % above the 90-day average", coins, one("wiki_attention", "gt", 50, **wiki), 5)
    say("views more than 100 % above", coins, one("wiki_attention", "gt", 100, **wiki), 5)
    say("views more than 30 % below", coins, one("wiki_attention", "lt", -30, **wiki), 5)


if __name__ == "__main__":
    what, folder = sys.argv[1], Path(sys.argv[2])
    fetch(folder) if what == "fetch" else report(folder)
