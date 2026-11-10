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
from .errors import NoDataAvailable, UnknownSource
from .rolls import front_month_segments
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

    def describe_sources(self) -> list[dict]:
        return [
            {"name": name, "available": adapter.availability_problem() is None,
             "problem": adapter.availability_problem(), "back_adjusted": not adapter.provides_continuous}
            for name, adapter in self.adapters.items()
        ]

    def _adapter(self, source: str, spec: ContractSpec) -> BarAdapter:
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
            cached = self.cache.get_bars(adapter, adapter.provider_symbol(spec), interval, start, end)
            return cached.bars, [], list(cached.warnings), cached.stats
        return self._build_continuous(adapter, spec, interval, start, end)

    def get_bars(self, symbol: str, interval: str, source: str, start: datetime, end: datetime,
                 include_provisional: bool = False) -> BarsResult:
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
        if spec.roll is None:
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
