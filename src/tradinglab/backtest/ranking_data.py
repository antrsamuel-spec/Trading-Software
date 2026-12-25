"""Data for the ranking backtest: daily candles and funding of every coin that mattered, also delisted ones (D-135).

Loaded in short steps, so that the browser's single engine stays free for the charts in between: the page calls
`step()` until nothing is missing. Everything goes into the local history and is not downloaded again.
"""
from __future__ import annotations

import json
import time
from collections import deque
from datetime import datetime, timedelta, timezone
from pathlib import Path
from typing import Callable

import pandas as pd

from ..data import binance_http
from ..data.binance_http import FUTURES_API, get_json
from ..data.errors import ProviderError
from ..data.history import HistoryStore, utc
from ..legal import require_data
from .ranking import DAY, RankingRules, members, rebalance_days

UNIVERSE_FILE = Path(__file__).resolve().parents[3] / "config" / "ranking_universe.json"
FUNDING_PER_5MIN = 450      # Binance allows 500 requests per 5 minutes on this endpoint
SPARE_COINS = 60            # taken from today's volume for months after the file ends
PAGE = 1000


class RankingData:
    def __init__(self, store: HistoryStore, getter=get_json, clock: Callable[[], datetime] = lambda: datetime.now(timezone.utc),
                 universe: dict | None = None, timer: Callable[[], float] = time.monotonic):
        self.store, self._get, self.clock, self._timer = store, getter, clock, timer
        self._universe = universe
        self._recent: tuple[float, list[str]] | None = None
        self._funding_calls: deque[float] = deque()
        self.other_markets: Callable[[], set[str]] = set      # contracts on stocks, metals and so on: not coins (D-145)

    @property
    def universe(self) -> dict:
        if self._universe is None:
            self._universe = json.loads(UNIVERSE_FILE.read_text(encoding="utf-8"))
        return self._universe

    def last_day(self) -> pd.Timestamp:
        """The newest day with a finished candle (two minutes are left for it to settle)."""
        return utc(self.clock() - timedelta(minutes=2)).floor("D") - DAY

    # ---- which coins ----------------------------------------------------------------------
    def candidates(self, start: pd.Timestamp, end: pd.Timestamp) -> list[str]:
        """Every coin that was among the largest at some point of the window."""
        months, names = self.universe["months"], set()
        for m in pd.period_range(start.tz_localize(None), end.tz_localize(None), freq="M"):
            names.update(months.get(str(m), []))
        if end > utc(self.universe["as_of"]):
            names.update(months[max(months)])
            names.update(self._largest_now())
        return sorted(names)

    def _largest_now(self) -> list[str]:
        if self._recent is None or self._timer() - self._recent[0] > 3600:
            rows, _ = self._get(f"{FUTURES_API}/fapi/v1/ticker/24hr", {})
            skip = set(self.universe.get("not_coins", [])) | self.other_markets()
            rows = [r for r in rows if r["symbol"].endswith("USDT") and r["symbol"].isascii() and r["symbol"] not in skip]
            rows.sort(key=lambda r: -float(r["quoteVolume"]))
            self._recent = (self._timer(), [r["symbol"] for r in rows[:SPARE_COINS]])
        return self._recent[1]

    # ---- downloads ------------------------------------------------------------------------
    def _page(self, path: str, symbol: str, start: pd.Timestamp, end: pd.Timestamp, **more) -> list:
        rows, _ = self._get(f"{FUTURES_API}{path}", {"symbol": symbol, **more, "startTime": int(start.timestamp() * 1000),
                                                    "endTime": int(end.timestamp() * 1000) - 1, "limit": PAGE})
        return rows

    def _candles(self, symbol: str, start: pd.Timestamp, end: pd.Timestamp) -> None:
        """One page of daily candles; [start, end) counts as covered as far as the page reaches."""
        page = self._page("/fapi/v1/klines", symbol, start, end, interval="1d")
        rows = [r for r in page if float(r[7]) > 0]      # a day without a trade has no price
        index = pd.to_datetime([int(r[0]) for r in rows], unit="ms", utc=True).as_unit("ns")
        frame = pd.DataFrame({"open": [float(r[1]) for r in rows], "close": [float(r[4]) for r in rows],
                              "dollars": [float(r[7]) for r in rows]}, index=index)
        reached = end if len(page) < PAGE else utc(pd.Timestamp(int(page[-1][0]), unit="ms", tz="UTC")) + DAY
        self.store.add("daily", symbol, frame, (start, reached))

    def _funding(self, symbol: str, start: pd.Timestamp, end: pd.Timestamp) -> None:
        self._funding_calls.append(self._timer())
        page = self._page("/fapi/v1/fundingRate", symbol, start, end)
        times = pd.to_datetime([int(r["fundingTime"]) for r in page], unit="ms", utc=True).as_unit("ns").floor("s")
        frame = pd.DataFrame({"rate": [float(r["fundingRate"]) for r in page]}, index=times)
        reached = end if len(page) < PAGE else utc(times[-1]) + pd.Timedelta(seconds=1)
        self.store.add("funding", symbol, frame, (start, reached))

    def payments(self, symbol: str, start: pd.Timestamp, end: pd.Timestamp, pages: int = 12) -> tuple[pd.Series, bool]:
        """Every payment of a contract in [start, end), dividends included, and whether all of them are there (D-146).
        The last ten minutes are left out: a payment appears a little late, and what was asked for once is not asked again."""
        start, end = utc(start), min(utc(end), utc(self.clock()) - pd.Timedelta(minutes=10))
        for _ in range(pages):
            gaps = self.store.missing("funding", symbol, start, end)
            if not gaps or self._wait() > 0:
                break
            self._funding(symbol, *gaps[0])
        f = self.store.read("funding", symbol).frame
        rates = f["rate"][(f.index >= start) & (f.index < end)] if len(f) else pd.Series(dtype="float64", index=pd.DatetimeIndex([], tz="UTC"))
        return rates, not self.store.missing("funding", symbol, start, end)

    def _wait(self) -> float:
        """Seconds until the next funding request is allowed."""
        now = self._timer()
        while self._funding_calls and now - self._funding_calls[0] > 300:
            self._funding_calls.popleft()
        return 0.0 if len(self._funding_calls) < FUNDING_PER_5MIN else max(1.0, 301 - (now - self._funding_calls[0]))

    # ---- what is needed -------------------------------------------------------------------
    def frames(self, coins: list[str], start: pd.Timestamp, end: pd.Timestamp) -> tuple[pd.DataFrame, ...]:
        days = pd.date_range(start, end, freq="D")
        got = {s: f for s in coins if len(f := self.store.read("daily", s).frame)}
        return tuple(pd.DataFrame({s: f[c].reindex(days) for s, f in got.items()}, index=days) for c in ("open", "close", "dollars"))

    def plan(self, rules: RankingRules, days: int) -> tuple[pd.Timestamp, pd.Timestamp, pd.Timestamp]:
        """(first day of candles, first day of the test, last finished day)."""
        end = self.last_day()
        start = max(end - DAY * (days - 1), utc(self.universe["from"]))
        return start - DAY * rules.warmup(), start, end

    def funding_spans(self, rules: RankingRules, close: pd.DataFrame, dollars: pd.DataFrame, start: pd.Timestamp,
                      end: pd.Timestamp) -> dict[str, tuple[pd.Timestamp, pd.Timestamp]]:
        """Per coin: from the first score that needs it to the end of the last holding period."""
        back = DAY * (rules.lookback if rules.score == "funding" else 0)
        spans: dict[str, tuple[pd.Timestamp, pd.Timestamp]] = {}
        for day in rebalance_days(start, end, rules.hold):
            a, b = day - back, min(day + DAY * rules.hold, end + DAY) + pd.Timedelta(seconds=1)
            for s in members(close, dollars, day, rules.universe):
                spans[s] = (min(a, spans[s][0]), max(b, spans[s][1])) if s in spans else (a, b)
        return spans

    def step(self, rules: RankingRules, days: int, budget: float = 1.5) -> dict:
        """Loads for about `budget` seconds. `ready` when nothing is missing; `wait`: seconds to rest before the next step."""
        require_data("binance")
        began, loaded = self._timer(), 0
        warm, start, end = self.plan(rules, days)
        coins = self.candidates(start, end)

        def stop() -> float | None:
            if binance_http.paused():
                return 15.0
            return 0.0 if loaded and self._timer() - began > budget else None

        def state(stage: str, left: int, total: int, wait: float, ready: bool = False) -> dict:
            return {"stage": stage, "done": total - left, "total": total, "wait": wait, "ready": ready}

        todo = [s for s in coins if self.store.missing("daily", s, warm, end + DAY)]
        while todo:
            if (wait := stop()) is not None:
                return state("candles", len(todo), len(coins), wait)
            self._candles(todo[0], *self.store.missing("daily", todo[0], warm, end + DAY)[0])
            loaded += 1
            if not self.store.missing("daily", todo[0], warm, end + DAY):
                todo.pop(0)
        _, close, dollars = self.frames(coins, warm, end)
        spans = self.funding_spans(rules, close, dollars, start, end)
        todo = [s for s in sorted(spans) if self.store.missing("funding", s, *spans[s])]
        while todo:
            wait = stop()
            if wait is None and (pause := self._wait()) > 0:
                wait = pause
            if wait is not None:
                return state("funding", len(todo), len(spans), wait)
            self._funding(todo[0], *self.store.missing("funding", todo[0], *spans[todo[0]])[0])
            loaded += 1
            if not self.store.missing("funding", todo[0], *spans[todo[0]]):
                todo.pop(0)
        return state("funding", 0, len(spans), 0.0, ready=True)

    def load(self, rules: RankingRules, days: int):
        """Everything run_ranking needs, from the local history only."""
        warm, start, end = self.plan(rules, days)
        coins = self.candidates(start, end)
        incomplete = ProviderError("The data for this test is not complete yet. Press Run again to load the rest.")
        if any(self.store.missing("daily", s, warm, end + DAY) for s in coins):
            raise incomplete
        opens, close, dollars = self.frames(coins, warm, end)
        funding = {}
        for s, (a, b) in self.funding_spans(rules, close, dollars, start, end).items():
            if self.store.missing("funding", s, a, b):
                raise incomplete
            f = self.store.read("funding", s).frame
            if len(f):
                funding[s] = f["rate"][(f.index >= a) & (f.index < b)]
        return opens, close, dollars, funding, start, end
