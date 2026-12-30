"""Front door to market data: picks the adapter, uses the cache, builds continuous series."""
from __future__ import annotations

from dataclasses import dataclass, field
from datetime import datetime, timedelta
from typing import Callable

import pandas as pd

from ..contracts import ContractSpec, ObservedRoll, get_contract
from .adapters.base import BarAdapter
from .cache import BarCache, CacheStats, utc_now
from .continuous import RollRecord, back_adjust
from ..legal import require_data
from ..splits import adjust_bars, split_book, split_note
from .errors import NoDataAvailable, UnknownSource
from .rolls import front_month_segments
from .resample import aggregate, base_of, is_derived, nominal_end, split_complete
from .schema import COLUMNS, interval_delta

# Bars requested from before a contract's front-month period, to find the
# overlap used to measure the roll. Shorter than continuous.REFERENCE_LOOKBACK.
ROLL_OVERLAP = timedelta(days=5)

DEFAULT_SOURCE = "yfinance"

# Intervals whose newest completed bar can be old enough to look stale. For
# these the chart may show provisional bars built from completed 5m bars.
PROVISIONAL_FROM = {"15m": "5m", "1h": "5m"}

CONTINUITY_PROVIDER = (
    "Yahoo's own continuous front-month series. NOT back-adjusted, and Yahoo does not "
    "publish its roll dates, so price jumps appear at rolls (known ones are marked)."
)
CONTINUITY_PERPETUAL = "Perpetual contract: one never-expiring instrument, so there are no rolls and no adjustment."
CONTINUITY_BACK_ADJUSTED = (
    "Back-adjusted continuous series built here from individual contracts. "
    "Past price levels are shifted and will not match historical quotes."
)


@dataclass
class BarsResult:
    symbol: str
    interval: str
    source: str
    bars: pd.DataFrame  # completed provider bars only; safe for backtests
    as_of: datetime | None
    continuity: str
    back_adjusted: bool
    rolls: list[RollRecord]
    stats: CacheStats
    warnings: list[str] = field(default_factory=list)
    provisional: pd.DataFrame | None = None  # display only, never for backtests
    observed_rolls: list[ObservedRoll] = field(default_factory=list)


def _add_stats(total: CacheStats, part: CacheStats) -> None:
    total.days_total += part.days_total
    total.days_from_cache += part.days_from_cache
    total.days_fetched += part.days_fetched
    total.provider_calls += part.provider_calls


def build_provisional(fine: pd.DataFrame, interval: str, after: pd.Timestamp) -> pd.DataFrame:
    """Aggregate completed finer bars into the bars that start at or after ``after``.

    Each result covers only the finer bars available so far, so its high, low,
    close and volume may still change. Callers must label them provisional.
    """
    fine = fine[fine.index >= after]
    if fine.empty:
        return fine
    delta = interval_delta(interval)
    out = fine.groupby(fine.index.floor(delta)).agg(
        open=("open", "first"), high=("high", "max"), low=("low", "min"),
        close=("close", "last"), volume=("volume", "sum"))
    out.index.name = "ts"
    return out[COLUMNS]


class MarketDataService:
    def __init__(self, contracts: dict[str, ContractSpec], adapters: dict[str, BarAdapter],
                 cache: BarCache, clock: Callable[[], datetime] = utc_now,
                 observed_rolls: list[ObservedRoll] | None = None):
        self.contracts = contracts
        self.adapters = adapters
        self.cache = cache
        self.clock = clock
        self.observed_rolls = observed_rolls or []

    @property
    def default_source(self) -> str:
        """Yahoo where it is configured (server); otherwise the first source (browser: Binance, D-093)."""
        return DEFAULT_SOURCE if DEFAULT_SOURCE in self.adapters else next(iter(self.adapters), DEFAULT_SOURCE)

    def describe_sources(self) -> list[dict]:
        return [
            {"name": name, "available": adapter.availability_problem() is None,
             "problem": adapter.availability_problem(), "back_adjusted": not adapter.provides_continuous}
            for name, adapter in self.adapters.items()
        ]

    def _adapter(self, source: str, spec: ContractSpec) -> BarAdapter:
        require_data(source)  # licensed data stays with the owner on the public site (D-091)
        try:
            adapter = self.adapters[source]
        except KeyError:
            raise UnknownSource(
                f"Unknown data source '{source}'. Available: {', '.join(self.adapters)}."
            ) from None
        if source not in spec.sources:
            raise UnknownSource(
                f"{spec.symbol} is not available from '{source}'. Use: {', '.join(spec.sources)}."
            )
        adapter.ensure_ready()
        return adapter

    def _series(self, adapter: BarAdapter, spec: ContractSpec, interval: str, start: datetime, end: datetime):
        if adapter.provides_continuous:
            symbol = adapter.provider_symbol(spec)
            cached = self.cache.get_bars(adapter, symbol, interval, start, end)
            bars, notes = self._one_scale(adapter, spec, symbol, interval, cached.bars)
            return bars, [], list(cached.warnings) + notes, cached.stats
        return self._build_continuous(adapter, spec, interval, start, end)

    def _one_scale(self, adapter: BarAdapter, spec: ContractSpec, symbol: str, interval: str, bars: pd.DataFrame):
        """Shares can split; the exchange leaves the old candles as they were (D-146)."""
        if adapter.name != "binance" or spec.session.home is None or bars.empty:
            return bars, []
        book, delta = split_book(), interval_delta(interval)
        book.look(symbol, bars, lambda a, b: self.cache.get_bars(adapter, symbol, "5m", a.to_pydatetime(), b.to_pydatetime()).bars)
        splits = book.of(symbol)
        inside = [s for s in splits if bars.index[0] + delta <= s.at <= bars.index[-1]]
        return adjust_bars(bars, delta, splits), [split_note(s) for s in inside]

    def _get_derived(self, symbol: str, interval: str, source: str, start: datetime, end: datetime,
                     include_provisional: bool) -> BarsResult:
        """Longer and typed-in timeframes from shorter bars (D-085). Completed bars only, plus a display-only forming bar."""
        spec = get_contract(self.contracts, symbol)
        base_interval = base_of(interval)
        lead = timedelta(days={"1d": 2, "1w": 8, "1M": 32}[interval]) if interval in ("1d", "1w", "1M") \
            else interval_delta(interval).to_pytimedelta()
        base = self.get_bars(symbol, base_interval, source, start - lead, end, include_provisional)
        derived = aggregate(base.bars, interval, spec.session)
        # The first bar is partial if the base data starts inside it; drop it.
        if len(derived) and derived.index[0] < base.bars.index[0]:
            derived = derived.iloc[1:]
        complete, forming = split_complete(derived, interval, spec.session, base.as_of)
        complete = complete[complete.index + interval_delta(interval) > pd.Timestamp(start)]  # bars overlapping the window
        provisional = None
        if include_provisional:
            pieces = [p for p in (forming, base.provisional) if p is not None and len(p)]
            if pieces:
                after = nominal_end(complete.index[-1], interval, spec.session) if len(complete) else pd.Timestamp(start)
                tail = pd.concat([base.bars[base.bars.index >= after]] + ([base.provisional] if base.provisional is not None else []))
                provisional = aggregate(tail.sort_index(), interval, spec.session)
        if complete.empty and (provisional is None or provisional.empty):
            raise NoDataAvailable(f"Not enough {base_interval} bars to build any {interval} bar for {symbol} in this window.")
        return BarsResult(symbol, interval, source, complete, base.as_of, base.continuity, base.back_adjusted,
                          base.rolls, base.stats, base.warnings, provisional, base.observed_rolls)

    def get_bars(self, symbol: str, interval: str, source: str, start: datetime, end: datetime,
                 include_provisional: bool = False) -> BarsResult:
        if is_derived(interval):
            return self._get_derived(symbol, interval, source, start, end, include_provisional)
        spec = get_contract(self.contracts, symbol)
        delta = interval_delta(interval)
        adapter = self._adapter(source, spec)

        bars, rolls, warnings, stats = self._series(adapter, spec, interval, start, end)
        if bars.empty:
            raise NoDataAvailable(
                f"{source} returned no {interval} bars for {symbol} between "
                f"{start.isoformat()} and {end.isoformat()}, and the cache has none. "
                "The provider may be unavailable or the range may hold no sessions."
            )
        as_of = (bars.index[-1] + delta).to_pydatetime()

        provisional = None
        if include_provisional and interval in PROVISIONAL_FROM:
            fine_interval = PROVISIONAL_FROM[interval]
            completed_end = bars.index[-1] + delta
            fine, _, fine_warnings, fine_stats = self._series(
                adapter, spec, fine_interval, completed_end.to_pydatetime(), end)
            _add_stats(stats, fine_stats)
            warnings.extend(w for w in fine_warnings if w not in warnings)
            provisional = build_provisional(fine, interval, completed_end)
            if not provisional.empty:
                as_of = max(as_of, (fine.index[-1] + interval_delta(fine_interval)).to_pydatetime())

        observed = [] if not adapter.provides_continuous else [
            roll for roll in self.observed_rolls
            if roll.provider_symbol == adapter.provider_symbol(spec)
            and pd.Timestamp(start) <= pd.Timestamp(roll.first_bar_utc) < pd.Timestamp(end)
        ]
        if spec.expires:
            continuity = f"Dated contract: it ends on {spec.expires.isoformat()}; nothing is rolled or adjusted."
        elif spec.roll is None:
            continuity = CONTINUITY_PERPETUAL  # F-030: crypto perpetuals never roll
        else:
            continuity = CONTINUITY_PROVIDER if adapter.provides_continuous else CONTINUITY_BACK_ADJUSTED
        return BarsResult(symbol, interval, source, bars, as_of, continuity, not adapter.provides_continuous,
                          rolls, stats, warnings, provisional, observed)

    def _build_continuous(self, adapter: BarAdapter, spec: ContractSpec, interval: str,
                          start: datetime, end: datetime):
        segments = front_month_segments(spec, start, end)
        pieces = []
        warnings: list[str] = []
        total = CacheStats()
        for position, segment in enumerate(segments):
            piece_start = max(start, segment.start)
            if position > 0:
                piece_start = min(piece_start, segment.start - ROLL_OVERLAP)
            cached = self.cache.get_bars(adapter, segment.contract.code, interval,
                                         piece_start, min(end, segment.end))
            pieces.append((segment, cached.bars))
            warnings.extend(cached.warnings)
            _add_stats(total, cached.stats)

        # Contracts the provider no longer lists (Yahoo drops expired ones) only
        # shorten the series at its start; a hole in the middle is still an error.
        dropped = []
        while pieces and pieces[0][1].empty:
            dropped.append(pieces.pop(0)[0].contract.code)
        if dropped and pieces:
            warnings.append(
                f"{adapter.name} has no data for {', '.join(dropped)}, so the series starts at "
                f"{pieces[0][0].contract.code}'s front-month period "
                f"({pieces[0][0].start.date()})."
            )
        bars, rolls = back_adjust(pieces, spec.tick_size)
        window = (bars.index >= pd.Timestamp(start)) & (bars.index < pd.Timestamp(end))
        return bars[window], rolls, warnings, total
