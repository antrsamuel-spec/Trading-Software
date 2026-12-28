"""Your own long history of open interest and funding (D-137).

Binance's live statistics keep about 30 days of open interest. Older values exist only as daily files in its public
archive, and nobody promises that those stay. For every coin you follow, this module

  * loads the archive back to its start (open interest since 2020-09-01, funding since the first payment),
  * adds the newest values from the live endpoints whenever the app is open,
  * never changes a value once stored (data/history.py), counts values the source changed later, and lists gaps.

Open interest is kept once an hour: the value known 5 minutes before the full hour. That is exactly the value a test on
hourly or longer candles may use at their close (D-080), so tests give the same numbers as with the 5-minute files.
"""
from __future__ import annotations

from datetime import datetime, timedelta, timezone
from typing import Callable

import pandas as pd

from ..data import binance_http
from ..data.history import HistoryStore, Span, utc
from ..legal import require_data
from ..splits import adjust_sizes, split_book
from .sources import LIVE_METRICS_DAYS, METRICS_LAG, METRICS_START, BinancePositioning

HOUR, DAY = pd.Timedelta(hours=1), pd.Timedelta(days=1)
OI, FUNDING = "oi1h", "funding"
COLUMNS = ["alt_oi", "alt_oi_value"]
OI_START, FUNDING_START = utc(METRICS_START), utc("2019-09-01")
KEPT_MINUTE = 55
ARCHIVE_DAYS = 12           # daily files fetched at the same time
LIVE_PAGE_DAYS = 1.7        # one page of 500 five-minute values


def hourly(frame: pd.DataFrame) -> pd.DataFrame:
    """The rows known 5 minutes before each full hour, stamped with the moment they were known."""
    if frame is None or frame.empty:
        return pd.DataFrame(columns=COLUMNS, index=pd.DatetimeIndex([], tz="UTC"))
    return frame.loc[frame.index.minute == KEPT_MINUTE, COLUMNS].dropna()


class LocalHistory:
    def __init__(self, store: HistoryStore, positioning: BinancePositioning, funding_page: Callable[[str, pd.Timestamp, pd.Timestamp], None],
                 funding_wait: Callable[[], float], clock: Callable[[], datetime] = lambda: datetime.now(timezone.utc)):
        """`funding_page` stores one page of funding payments; `funding_wait` says how long Binance wants us to rest."""
        self.store, self.positioning, self._funding_page, self._funding_wait, self.clock = store, positioning, funding_page, funding_wait, clock
        self._nothing: set[tuple[str, pd.Timestamp]] = set()      # days without a file, asked for in this session

    # ---- which coins ----------------------------------------------------------------------
    def followed(self) -> list[str]:
        return self.store.symbols(OI)

    def follow(self, symbol: str) -> None:
        require_data("binance")
        if symbol not in self.followed():
            self.store.create(OI, symbol)

    def unfollow(self, symbol: str) -> None:
        """Deletes the open interest kept here. Funding stays: the backtests use the same file."""
        self.store.remove(OI, symbol)

    # ---- loading --------------------------------------------------------------------------
    def _now_hour(self) -> pd.Timestamp:
        """Up to here every hourly value is out (live values appear with a few minutes of delay)."""
        return utc(self.clock() - timedelta(minutes=10)).floor("h")

    def _live_start(self) -> pd.Timestamp:
        return utc(self.clock()).floor("D") - DAY * (LIVE_METRICS_DAYS - 1)

    def next_piece(self, symbol: str) -> tuple[str, Span] | None:
        """What to load next: the newest values first, because only they can be lost; then the archive, newest day first."""
        now, live = self._now_hour(), self._live_start()
        fresh = self.store.missing(OI, symbol, max(live, OI_START), now)
        if fresh:
            a, b = fresh[0]
            return "live", (a, min(b, a + DAY * LIVE_PAGE_DAYS))
        pay = self.store.missing(FUNDING, symbol, FUNDING_START, now)
        if pay:
            return "funding", pay[-1]
        days = self._archive_days(symbol, 1)
        return ("archive", (days[0], days[0] + DAY)) if days else None

    def _archive_days(self, symbol: str, count: int) -> list[pd.Timestamp]:
        """The newest days before the live statistics that are not stored yet."""
        out: list[pd.Timestamp] = []
        for a, b in reversed(self.store.missing(OI, symbol, OI_START, self._live_start())):
            day = (b - pd.Timedelta(seconds=1)).floor("D")
            while day + DAY > a and len(out) < count:
                if (symbol, day) not in self._nothing:
                    out.append(day)
                day -= DAY
        return out

    async def prefetch(self, symbols: list[str] | None = None) -> None:
        """Download the files that the next step() needs, all at once."""
        for symbol in symbols or self.followed():
            piece = self.next_piece(symbol)
            if piece is None:
                continue
            if piece[0] == "archive":
                urls = [self.positioning.metrics_url(symbol, d.date()) for d in self._archive_days(symbol, ARCHIVE_DAYS)]
                await binance_http.prefetch([u + end for u in urls for end in ("", ".CHECKSUM")])
            return

    def load_piece(self, symbol: str) -> bool:
        """One short download. False: nothing to do."""
        piece = self.next_piece(symbol)
        if piece is None:
            return False
        kind, (a, b) = piece
        if kind == "live":
            frame = hourly(self.positioning.metrics_live(symbol, a.to_pydatetime(), b.to_pydatetime(), only_open_interest=True))
            frame = frame[(frame.index >= a) & (frame.index < b)]
            # Values the live endpoint does not have (yet) are left open: the daily file can still fill them.
            got = frame.index[-1].floor("h") + HOUR if len(frame) else None
            if got is None and b < self._now_hour():
                got = b          # an old stretch without any value: the coin was not trading then
            if got is None:
                return False
            self.store.add(OI, symbol, frame, (a, min(got, b)))
        elif kind == "funding":
            self._funding_page(symbol, a, b)
        else:
            self._load_days(symbol, self._archive_days(symbol, ARCHIVE_DAYS))
        return True

    def _load_days(self, symbol: str, days: list[pd.Timestamp]) -> None:
        """Daily files, newest first; neighbouring days are stored in one go.
        The row known at 23:55 was measured at 23:50, so a day's own file holds all of its hours."""
        frames, span = [], None

        def store() -> None:
            if span is not None:
                self.store.add(OI, symbol, pd.concat(frames).sort_index() if frames else pd.DataFrame(), span)
        try:
            for day in days:
                file = self.positioning.metrics_day(symbol, day.date())
                if file is None and (utc(self.clock()) - day) < DAY * 5:
                    self._nothing.add((symbol, day))
                    continue
                if span is not None and span[0] != day + DAY:
                    store()
                    frames, span = [], None
                if file is not None:
                    frames.append(hourly(file))
                span = (day, span[1] if span else day + DAY)
                if file is None and self._before_listing(symbol, day):
                    span = (OI_START, span[1])
                    break
        finally:
            store()         # also what arrived before a download failed

    def _before_listing(self, symbol: str, day: pd.Timestamp) -> bool:
        """No file, and the first funding payment came later: earlier days cannot exist either."""
        pay = self.store.read(FUNDING, symbol)
        return len(pay.frame) > 0 and pay.covered[0][0] <= FUNDING_START and day + DAY <= pay.frame.index[0].floor("D")

    def step(self, symbols: list[str] | None = None, pieces: int = 2) -> str:
        """A few pieces for the first coin that needs any. "idle", "ok" (something was added) or "error" (rest first)."""
        for symbol in symbols or self.followed():
            piece = self.next_piece(symbol)
            if piece is None:
                continue
            if binance_http.paused() or (piece[0] == "funding" and self._funding_wait() > 0):
                return "error"
            done = 0
            while done < pieces and self.load_piece(symbol):
                done += 1
                if piece[0] == "archive" or (self.next_piece(symbol) or ("",))[0] == "archive":
                    break           # the files of the next days are fetched together first
            if done:
                return "ok"
        return "idle"

    # ---- what is there --------------------------------------------------------------------
    def state(self, symbol: str) -> dict:
        now = self._now_hour()
        oi, pay = self.store.read(OI, symbol), self.store.read(FUNDING, symbol)
        first_pay = pay.frame.index[0] if len(pay.frame) else None
        start = max(OI_START, first_pay.floor("D")) if first_pay is not None else OI_START
        open_hours = sum((b - a) / HOUR for a, b in self.store.missing(OI, symbol, start, now))
        gaps = self._gaps(oi.frame.index, [s for s in oi.covered])
        return {"symbol": symbol, "oi": {"from": _iso(oi.frame.index.min()) if len(oi.frame) else None, "to": _iso(oi.frame.index.max()) if len(oi.frame) else None,
                                         "values": len(oi.frame), "gaps": len(gaps), "gap_hours": int(sum(h for _, h in gaps)),
                                         "gap_list": [{"from": _iso(t), "hours": h} for t, h in gaps[-20:]], "changed": oi.conflicts},
                "funding": {"from": _iso(first_pay), "to": _iso(pay.frame.index.max()) if len(pay.frame) else None, "values": len(pay.frame), "changed": pay.conflicts},
                "to_load_days": round(open_hours / 24, 1), "complete": self.next_piece(symbol) is None}

    @staticmethod
    def _gaps(index: pd.DatetimeIndex, covered: list[Span]) -> list[tuple[pd.Timestamp, int]]:
        """Missing hours inside periods that were loaded: (last value before the gap, number of hours)."""
        out = []
        for a, b in covered:
            part = index[(index >= a) & (index < b)]
            if len(part) > 1:
                missing = ((part[1:] - part[:-1]) / HOUR).astype(int) - 1
                out += [(part[i], int(missing[i])) for i in missing.to_numpy().nonzero()[0]]
        return out

    def frame(self, symbol: str, start: pd.Timestamp, end: pd.Timestamp) -> pd.DataFrame | None:
        """Hourly open interest for a test, or None if the window was not loaded completely."""
        if symbol not in self.followed() or self.store.missing(OI, symbol, max(start, OI_START), end - HOUR):      # the newest hour may still be on its way
            return None
        f = adjust_sizes(self.store.read(OI, symbol).frame, "alt_oi", split_book().of(symbol))
        return f[(f.index >= start - HOUR) & (f.index < end)] if len(f) else None

    def daily(self, symbol: str) -> dict:
        """One point per day for the charts: the last open interest of the day, and the day's funding as a yearly rate."""
        oi, pay = self.store.read(OI, symbol).frame, self.store.read(FUNDING, symbol).frame
        out = {"oi": [], "funding": []}
        if len(oi):
            out["oi"] = _points(oi["alt_oi_value"].groupby(oi.index.floor("D")).last())
        if len(pay):
            out["funding"] = _points(pay["rate"].groupby((pay.index - pd.Timedelta(seconds=1)).floor("D")).sum() * 365 * 100)
        return out

    def csv(self, symbol: str, kind: str) -> str:
        frame = self.store.read(OI if kind == "oi" else FUNDING, symbol).frame
        names = {"alt_oi": "open_interest_coins", "alt_oi_value": "open_interest_usd", "rate": "funding_rate"}
        return frame.rename(columns=names).rename_axis("known_at_utc").to_csv(date_format="%Y-%m-%dT%H:%M:%SZ", lineterminator="\n")


def _iso(t) -> str | None:
    return None if t is None else t.isoformat()


def _points(s: pd.Series) -> list[dict]:
    return [{"time": int(t.timestamp()), "value": float(v)} for t, v in s.items()]


__all__ = ["LocalHistory", "METRICS_LAG", "hourly"]
