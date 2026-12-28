"""Collects public Binance USD-M futures data and notes every stretch it could not (D-169).

Trades, liquidations and funding come over the live stream; the order book and open interest are asked for again and
again. Nothing here can place an order: only public addresses without any key are used.
"""

from __future__ import annotations

import asyncio
import json
import logging
import math
import time
import urllib.request

from .store import Store

log = logging.getLogger("obrium.recorder")
STREAM = "wss://fstream.binance.com/market/stream?streams="
REST = "https://fapi.binance.com"
QUIET_S = 10          # the funding stream speaks every second: this long without a word means the line is dead
BOOK_S = 10
OI_S = 60
FLUSH_S = 5
STREAMED = ("trades", "liquidations", "funding")
KINDS = (*STREAMED, "book", "oi")


def now_ms() -> int:
    return int(time.time() * 1000)


def nice_step(price: float) -> float:
    """A round price step of about two hundredths of a percent, for grouping the order book."""
    raw = price * 0.0002
    base = 10 ** math.floor(math.log10(raw))
    return next(m * base for m in (1, 2, 5, 10) if m * base >= raw * 0.999)


def fetch(path: str) -> dict:
    request = urllib.request.Request(REST + path, headers={"User-Agent": "market-data-client/1.0"})
    with urllib.request.urlopen(request, timeout=20) as answer:
        return json.load(answer)


class Recorder:
    def __init__(self, store: Store, symbols: list[str]):
        self.store, self.symbols = store, [s.upper() for s in symbols]
        self.seen: dict[tuple[str, str], int] = {}       # newest sign of life per stream
        self.counts: dict[tuple[str, str], int] = {}
        self._last_trade: dict[str, tuple[int, int]] = {}  # number and time
        self._funding_minute: dict[str, int] = {}
        self._lost: int | None = None
        self.started_at = now_ms()

    def started(self, now: int) -> None:
        """The time since the recorder last ran is a gap, stream by stream."""
        self.started_at = now
        for (kind, symbol), at in self.store.last_alive().items():
            if symbol in self.symbols and now > at:
                self.store.gap(kind, symbol, at, now, "the recorder was not running")

    def save(self, now: int) -> None:
        """Rows and signs of life to disk, together: what is not saved here shows up later as a gap."""
        self.store.flush(now)
        self.store.alive(self.seen)

    def _note(self, kind: str, symbol: str, now: int) -> None:
        self.seen[kind, symbol] = now
        self.counts[kind, symbol] = self.counts.get((kind, symbol), 0) + 1

    def message(self, raw: dict, now: int) -> None:
        data = raw.get("data", raw)
        event = data.get("e")
        if event == "aggTrade" and data["s"] in self.symbols:
            symbol, number, ts = data["s"], int(data["a"]), int(data["T"])
            last = self._last_trade.get(symbol)
            if last and number > last[0] + 1:
                self.store.gap("trades", symbol, last[1], ts, f"{number - last[0] - 1} trades missing")
            if last and number <= last[0]:
                return
            self._last_trade[symbol] = (number, ts)
            self.store.add("trades", symbol, ts, (float(data["p"]), float(data["q"]), int(bool(data["m"]))))
            self._note("trades", symbol, now)
        elif event == "forceOrder" and data["o"]["s"] in self.symbols:
            o = data["o"]
            # A forced SELL closes a long position (1), a forced BUY a short one (0).
            self.store.add("liquidations", o["s"], int(o["T"]), (float(o["ap"]), float(o["z"]), int(o["S"] == "SELL")))
            self._note("liquidations", o["s"], now)
        elif event == "markPriceUpdate" and data["s"] in self.symbols:
            symbol, ts = data["s"], int(data["E"])
            self._note("funding", symbol, now)
            # A quiet liquidation stream looks like a working one, so it lives as long as this connection does.
            self.seen["liquidations", symbol] = now
            if self._funding_minute.get(symbol) != ts // 60_000:
                self._funding_minute[symbol] = ts // 60_000
                self.store.add("funding", symbol, ts, (float(data["p"]), float(data["i"]), float(data["r"]), int(data["T"])))

    def disconnected(self, now: int) -> None:
        self._lost = self._lost or now

    def connected(self, now: int) -> None:
        if self._lost is not None and now > self._lost:
            for symbol in self.symbols:
                # Missing trades are counted from their numbers, when the next trade arrives.
                for kind in ("liquidations", "funding"):
                    self.store.gap(kind, symbol, self._lost, now, "connection lost")
        self._lost = None

    def open_interest(self, symbol: str, answer: dict) -> None:
        ts = int(answer["time"])
        self.store.add("oi", symbol, ts, (float(answer["openInterest"]),))
        self._note("oi", symbol, ts)

    def book(self, symbol: str, answer: dict) -> None:
        """The book grouped into price rows: [time, step, bids, asks], each side as [row price, quantity]."""
        ts = int(answer.get("E") or now_ms())
        bids, asks = answer["bids"], answer["asks"]
        if not bids or not asks:
            return
        step = nice_step(float(bids[0][0]))
        sides = []
        for levels, towards in ((bids, math.floor), (asks, math.ceil)):
            rows: dict[int, float] = {}
            for price, quantity in levels:
                index = towards(float(price) / step - (1e-9 if towards is math.ceil else -1e-9))
                rows[index] = rows.get(index, 0.0) + float(quantity)
            sides.append([[round(i * step, 10), round(q, 6)] for i, q in sorted(rows.items())])
        self.store.add("book", symbol, ts, (step, *sides))
        self._note("book", symbol, ts)

    # ---- running -------------------------------------------------------------------------------

    async def stream(self) -> None:
        from websockets.asyncio.client import connect   # only needed when actually running

        names = [f"{s.lower()}@{n}" for s in self.symbols for n in ("aggTrade", "markPrice@1s")] + ["!forceOrder@arr"]
        wait = 1
        while True:
            try:
                async with connect(STREAM + "/".join(names), max_size=2**22) as line:
                    self.connected(now_ms())
                    wait = 1
                    while True:
                        self.message(json.loads(await asyncio.wait_for(line.recv(), QUIET_S)), now_ms())
            except asyncio.CancelledError:
                raise
            except Exception as error:   # any failure of the line: note it and connect again
                self.disconnected(now_ms())
                log.warning("live stream lost (%s), again in %s s", type(error).__name__, wait)
                await asyncio.sleep(wait)
                wait = min(wait * 2, 30)

    async def poll(self, kind: str, every: int, path: str, keep) -> None:
        failed: dict[str, int] = {}
        while True:
            for symbol in self.symbols:
                try:
                    keep(symbol, await asyncio.to_thread(fetch, path.format(symbol)))
                    if symbol in failed:
                        self.store.gap(kind, symbol, failed.pop(symbol), now_ms(), "the exchange did not answer")
                except Exception as error:
                    failed.setdefault(symbol, self.seen.get((kind, symbol), now_ms()))
                    log.warning("%s of %s not read (%s)", kind, symbol, type(error).__name__)
            await asyncio.sleep(every)

    async def housekeeping(self) -> None:
        trimmed = 0.0
        while True:
            await asyncio.sleep(FLUSH_S)
            now = now_ms()
            self.save(now)
            if time.monotonic() - trimmed > 3600:
                trimmed = time.monotonic()
                self.store.trim(now)

    async def run(self) -> None:
        self.started(now_ms())
        async with asyncio.TaskGroup() as group:
            group.create_task(self.stream())
            group.create_task(self.poll("book", BOOK_S, "/fapi/v1/depth?symbol={}&limit=1000", self.book))
            group.create_task(self.poll("oi", OI_S, "/fapi/v1/openInterest?symbol={}", self.open_interest))
            group.create_task(self.housekeeping())
