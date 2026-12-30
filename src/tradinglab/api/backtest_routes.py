"""Backtest and optimisation endpoints."""
from __future__ import annotations

import hashlib
import json
from collections import OrderedDict
from types import SimpleNamespace
from datetime import datetime, timedelta, timezone
from typing import Literal

import pandas as pd
from fastapi import APIRouter, Request
from fastapi.responses import PlainTextResponse
from pydantic import BaseModel, Field

from ..backtest.config import COMMISSION_IS_PLACEHOLDER, ExecutionConfig, load_execution_config
from ..backtest.engine import BacktestResult, run_backtest
from ..backtest.evaluation import OVERFIT_WARNING, build_strategy, parameter_sweep, walk_forward
from ..backtest.robustness import MAX_RUNS, robustness_report
from ..backtest.risk import SIZING_MODES, STOP_MODES, TARGET_MODES, RiskConfig
from ..backtest.report import result_to_dict, sweep_to_dict, trades_to_csv, walk_forward_to_dict
from ..backtest.lookahead import lookahead_violations
from ..backtest.payments import attach_payments
from ..backtest.strategies import BUILDER_PREFIX, STRATEGIES, make_strategy, strategy_class
from ..builder.store import list_saved
from ..contracts import get_contract
from ..data.errors import DataError, InvalidRequest, NotFound
from ..data.schema import interval_delta
from ..data.service import DEFAULT_SOURCE, MarketDataService
from ..freshness import assess
from ..altdata.service import attach as attach_alt, attach_cot, attach_money
from ..orderflow.features import MAX_ORDERFLOW_DAYS, load_orderflow_bars, orderflow_days
from ..quality import gap_report

STORED_RESULTS = 20


MOST_SIGNALS = 20


class BacktestRequest(BaseModel):
    symbol: str = "ES"
    interval: str = "5m"
    source: str = DEFAULT_SOURCE
    days: int | None = Field(default=None, ge=1, le=2200)
    start: datetime | None = None
    end: datetime | None = None
    strategy: str = "sma_crossover"
    params: dict[str, float] = Field(default_factory=dict)
    commission: float | None = None        # dollars per contract per side (CME)
    commission_rate: float | None = None   # fraction of the fill's value per side (crypto)
    slippage_ticks: float | None = None
    initial_capital: float | None = None
    risk: dict | None = None               # RiskConfig fields; omitted = no risk layer


class OptimizeRequest(BacktestRequest):
    mode: Literal["split", "walk_forward"] = "split"
    grid: dict[str, list[float]] = Field(default_factory=dict)
    train_fraction: float = 0.7
    folds: int = 4
    rank_by: Literal["net_pnl", "sharpe", "profit_factor"] = "net_pnl"


class RobustnessRequest(BacktestRequest):
    runs: int = Field(default=2000, ge=100, le=MAX_RUNS)
    seed: int = 7
    trials: int = Field(default=1, ge=1, le=100_000)   # settings tried before picking this one
    trial_sharpes: list[float] | None = None            # their Sharpe ratios, if known (from the optimizer)


def _risk_used(strategy) -> dict | None:
    risk = getattr(strategy, "risk", None)
    return risk.to_dict() if risk is not None else None


LOOKAHEAD_CUTS = (0.3, 0.55, 0.8)


def _builder_lookahead(body: BacktestRequest, bars: pd.DataFrame, spec, config: ExecutionConfig) -> dict:
    """Every builder backtest re-runs on truncated and mirrored data at three cut points (D-066)."""
    cuts = sorted({int(len(bars) * f) for f in LOOKAHEAD_CUTS if 1 <= int(len(bars) * f) < len(bars)})
    if not cuts:
        return {"passed": True, "cuts": [], "problems": [], "note": "too few bars to check"}
    problems = lookahead_violations(lambda: make_strategy(body.strategy, body.params), bars, spec, config, cuts)
    return {"passed": not problems, "cuts": cuts, "problems": problems[:5]}


def _utc(value: datetime) -> datetime:
    return value.replace(tzinfo=timezone.utc) if value.tzinfo is None else value.astimezone(timezone.utc)


def _config(base: ExecutionConfig, request: BacktestRequest) -> ExecutionConfig:
    try:
        return base.with_overrides(commission_per_contract_per_side=request.commission,
                                   commission_rate_per_side=request.commission_rate,
                                   slippage_ticks=request.slippage_ticks, initial_capital=request.initial_capital)
    except ValueError as exc:
        raise InvalidRequest(str(exc)) from None


def _risk(request: BacktestRequest) -> RiskConfig | None:
    if not request.risk:
        return None
    try:
        return RiskConfig(**request.risk)
    except (TypeError, ValueError) as exc:
        raise InvalidRequest(f"Risk settings: {exc}") from None


ORDERFLOW_DEFAULT_DAYS = 3


def _needs_orderflow(name: str) -> bool:
    try:
        return bool(strategy_class(name).needs_orderflow)
    except (ValueError, DataError):
        return False


def _load_orderflow(app_state, request: BacktestRequest):
    """Exact order-flow bars for whole past UTC days (D-057)."""
    svc: MarketDataService = app_state.service
    interval_delta(request.interval)
    spec = get_contract(svc.contracts, request.symbol)
    trades = app_state.trade_service
    trades.adapter_for(spec)  # "Trade data not configured" for CME symbols
    if request.start is not None and request.end is not None:
        # A pinned window (re-run on the same data): exactly the whole days it covers.
        first, last = _utc(request.start).date(), (_utc(request.end) - timedelta(microseconds=1)).date()
        if first > last or last >= svc.clock().date():
            raise InvalidRequest("Order-flow backtests cover whole past UTC days only.")
        days = [first + timedelta(days=k) for k in range((last - first).days + 1)]
        if len(days) > MAX_ORDERFLOW_DAYS:
            raise InvalidRequest(f"Order-flow backtests use at most {MAX_ORDERFLOW_DAYS} days.")
        missing = [d for d in days if not trades.exact_day_available(spec, d)]
        if missing:
            raise InvalidRequest(f"Binance has not published the trade file for {missing[0]} yet. Try again later.")
        shifted = None
    else:
        today = svc.clock().date()
        days = orderflow_days(today, request.days or ORDERFLOW_DEFAULT_DAYS)
        shifted = None
        latest = trades.latest_exact_day(spec, days[-1])
        if latest is None:
            raise InvalidRequest(f"Binance has not published its trade files for the days up to {days[-1]} yet. Try again later.")
        if latest != days[-1]:
            # Binance publishes a day's file one or two mornings later (UTC): end the window there (F-036, F-079).
            shifted, back = days[-1], days[-1] - latest
            days = [d - back for d in days]
    bars, warnings = load_orderflow_bars(trades, spec, request.interval, days)
    warnings.insert(0, f"Order-flow data: exact Binance trade files for {days[0]} to {days[-1]} (whole UTC days; "
                       "today is not included because its file is published later).")
    if shifted is not None:
        warnings.insert(1, f"Binance has not published {shifted} yet, so the window ends on {days[-1]}.")
    data = SimpleNamespace(warnings=warnings, observed_rolls=[], back_adjusted=True)
    return spec, data, bars


def _needs_alt(name: str) -> frozenset:
    try:
        return frozenset(strategy_class(name).needs_alt)
    except (ValueError, DataError):
        return frozenset()


def with_alt(app_state, spec, data, bars: pd.DataFrame, interval: str, sources=("metrics", "funding", "dvol")):
    """Attach positioning data (funding, open interest, long/short, DVOL) without look-ahead (D-080)."""
    if bars.empty:
        return data, bars
    start = bars.index[0].to_pydatetime()
    end = (bars.index[-1] + interval_delta(interval)).to_pydatetime()
    frames, warnings = app_state.alt_service.frames(spec, start, end, sources, interval)
    data = SimpleNamespace(warnings=list(data.warnings) + warnings, observed_rolls=getattr(data, "observed_rolls", []),
                           back_adjusted=getattr(data, "back_adjusted", True))
    return data, attach_alt(bars, interval, frames)


def with_payments(app_state, spec, data, bars: pd.DataFrame, interval: str, source: str):
    """Adds the funding payments and dividends of a perpetual contract, so that a test pays and receives them (D-146)."""
    if source != "binance" or spec.roll is not None or spec.expires or not spec.binance_symbol or bars.empty:
        return data, bars
    delta, note = interval_delta(interval), None
    try:
        rates, complete = app_state.ranking_data.payments(spec.binance_symbol, bars.index[0], bars.index[-1] + delta)
    except DataError as exc:
        return SimpleNamespace(warnings=[*data.warnings, f"The funding payments could not be loaded, so this result leaves them out. ({exc})"],
                               observed_rolls=data.observed_rolls, back_adjusted=data.back_adjusted), bars
    if not complete:
        note = "Not all funding payments of this period could be loaded, so this result counts only a part of them."
    if note:
        data = SimpleNamespace(warnings=[*data.warnings, note], observed_rolls=data.observed_rolls, back_adjusted=data.back_adjusted)
    return data, attach_payments(bars, delta, rates)


def with_markets(app_state, data, bars: pd.DataFrame, request: BacktestRequest, names, default_days: dict[str, int]):
    """The closing prices of further markets that a rule looks at, next to the candles (D-150). Same source, same length of
    candle and same window, so each price is known when the candle closes, like the market's own."""
    if bars.empty or not names:
        return data, bars
    out, notes, delta = bars.copy(), [], interval_delta(request.interval)
    for name in sorted(names):
        if name == request.symbol.upper():
            out[f"other:{name}"] = out["close"]
            continue
        window = request.model_copy(update={"symbol": name, "days": None, "start": bars.index[0].to_pydatetime(),
                                            "end": (bars.index[-1] + delta).to_pydatetime()})
        try:
            _, _, theirs = _load(app_state.service, window, default_days[request.interval])
        except DataError as exc:
            raise InvalidRequest(f"A rule looks at {name}, and its candles could not be loaded. ({exc})") from exc
        column = theirs["close"].reindex(out.index)
        missing = int(column.isna().sum())
        if missing:
            notes.append(f"{name} has no candle for {missing} of these {len(out)}; a rule that looks at it is not true there.")
        out[f"other:{name}"] = column.astype("float64")
    if notes:
        data = SimpleNamespace(warnings=[*data.warnings, *notes], observed_rolls=getattr(data, "observed_rolls", []),
                               back_adjusted=getattr(data, "back_adjusted", True))
    return data, out


def with_cot(app_state, data, bars: pd.DataFrame, interval: str, names):
    """The CFTC positions that a rule looks at, each from the moment the report was public (D-151)."""
    if bars.empty or not names:
        return data, bars
    notes = []
    for name in sorted(names):
        frame = app_state.alt_service.cot(name)
        bars = attach_cot(bars, interval, name, frame)
        missing = int(bars[f"cot:{name}:spec"].isna().sum())
        if missing:
            notes.append(f"For {missing} of these {len(bars)} candles there is no CFTC report of {name} younger than 16 days "
                         "(reports are used from 2023); a rule that looks at it is not true there.")
    if notes:
        data = SimpleNamespace(warnings=[*data.warnings, *notes], observed_rolls=getattr(data, "observed_rolls", []),
                               back_adjusted=getattr(data, "back_adjusted", True))
    return data, bars


def with_money(app_state, data, bars: pd.DataFrame, interval: str, keys):
    """Liquidity, mood and attention that a rule looks at, each from the moment it could be used (D-153 to D-155)."""
    if bars.empty or not keys:
        return data, bars
    notes = []
    for key in sorted(keys):
        bars = attach_money(bars, interval, key, app_state.alt_service.money(key))
        column, what = {"liquidity": ("money:net", "figure for dollar liquidity"), "fear": ("money:fear", "fear and greed value")}.get(
            key, (f"money:{key}", f"Wikipedia count for {key[5:]}"))
        missing = int(bars[column].isna().sum())
        if missing:
            notes.append(f"For {missing} of these {len(bars)} candles there is no {what} (they are used from 2023); "
                         "a rule that looks at it is not true there.")
    if notes:
        data = SimpleNamespace(warnings=[*data.warnings, *notes], observed_rolls=getattr(data, "observed_rolls", []),
                               back_adjusted=getattr(data, "back_adjusted", True))
    return data, bars


def with_spot(app_state, spec, data, bars: pd.DataFrame, interval: str, source: str):
    """The spot candles of the same market next to the contract's (D-152)."""
    if bars.empty:
        return data, bars
    if source != "binance" or not spec.binance_symbol or spec.expires or spec.session.home is not None:
        raise InvalidRequest(f"A rule looks at the spot market, and {spec.symbol} has none here: it is offered for coins on Binance.")
    theirs = app_state.alt_service.spot(spec.binance_symbol, interval, bars.index[0], bars.index[-1] + interval_delta(interval))
    out = bars.copy()
    for column in ("close", "volume", "buy"):
        out[f"spot:{column}"] = theirs[column].reindex(out.index).astype("float64")
    missing = int(out["spot:close"].isna().sum())
    if missing:
        data = SimpleNamespace(warnings=[*data.warnings, f"There is no spot candle for {missing} of these {len(out)}; a rule that looks at spot is not true there."],
                               observed_rolls=getattr(data, "observed_rolls", []), back_adjusted=getattr(data, "back_adjusted", True))
    return data, out


def _needs(name: str, what: str) -> frozenset:
    try:
        return frozenset(getattr(strategy_class(name), what))
    except (ValueError, DataError):
        return frozenset()


def _needs_spot(name: str) -> bool:
    try:
        return strategy_class(name).needs_spot
    except (ValueError, DataError):
        return False


def _load_any(app_state, request: BacktestRequest, default_days: dict[str, int]):
    if _needs_orderflow(request.strategy):
        spec, data, bars = _load_orderflow(app_state, request)
    else:
        spec, data, bars = _load(app_state.service, request, default_days[request.interval])
    sources = _needs_alt(request.strategy)
    if sources:
        data, bars = with_alt(app_state, spec, data, bars, request.interval, sources)
    data, bars = with_markets(app_state, data, bars, request, _needs(request.strategy, "needs_markets"), default_days)
    data, bars = with_cot(app_state, data, bars, request.interval, _needs(request.strategy, "needs_cot"))
    data, bars = with_money(app_state, data, bars, request.interval, _needs(request.strategy, "needs_money"))
    if _needs_spot(request.strategy):
        data, bars = with_spot(app_state, spec, data, bars, request.interval, request.source)
    data, bars = with_payments(app_state, spec, data, bars, request.interval, request.source)
    return spec, data, bars


def _load(svc: MarketDataService, request: BacktestRequest, default_days: int):
    interval_delta(request.interval)
    spec = get_contract(svc.contracts, request.symbol)
    now = svc.clock()
    if request.start is not None and request.end is not None:
        start, end = _utc(request.start), _utc(request.end)
    else:
        end = now
        start = now - timedelta(days=request.days or default_days)
    if start >= end:
        raise InvalidRequest("start must be before end")
    data = svc.get_bars(request.symbol, request.interval, request.source, start, end)
    bars = data.bars[(data.bars.index >= pd.Timestamp(start)) & (data.bars.index < pd.Timestamp(end))]
    return spec, data, bars


def _warnings(data, bars: pd.DataFrame, spec, interval: str) -> list[str]:
    warnings = list(data.warnings)
    for roll in data.observed_rolls:
        if bars.index[0] <= pd.Timestamp(roll.first_bar_utc) <= bars.index[-1]:
            warnings.append(
                f"This data contains Yahoo's own roll {roll.from_contract} to {roll.to_contract} at "
                f"{roll.first_bar_utc.isoformat()}: a ~{roll.approx_gap_points}-point jump that is NOT a real "
                "move. Results around it are distorted; use the 'Yahoo contracts' source for adjusted data.")
    if not data.back_adjusted and spec.roll is not None:  # F-051: perpetuals never roll
        warnings.append("Unadjusted continuous data: roll jumps can create fake profits or losses.")
    quality = gap_report(bars, interval, spec.session)
    if quality.missing:
        warnings.append(f"{quality.missing} expected bars are missing from this data ({quality.present_pct}% present).")
    if COMMISSION_IS_PLACEHOLDER and spec.commission_model == "per_contract":
        warnings.append("The default commission is a deliberately high estimate ($3.50 per contract per side, "
                        "D-055), not your broker's figure. Change it in the Fees step if you know your rate.")
    return warnings


def content_version(definition: dict) -> str:
    """Changes when the rules of a builder strategy change, not with its name or description (D-134)."""
    rules = {k: v for k, v in definition.items() if k not in ("name", "description")}
    return hashlib.sha256(json.dumps(rules, sort_keys=True).encode()).hexdigest()[:12]


def build_router(default_days: dict[str, int]) -> APIRouter:
    router = APIRouter()

    @router.get("/api/strategies")
    def strategies(request: Request) -> dict:
        config: ExecutionConfig = request.app.state.execution_config
        builder = []
        for saved in list_saved():
            try:
                cls = strategy_class(BUILDER_PREFIX + saved["slug"])
                builder.append({**cls.describe(), "builder": True, "version": content_version(cls.definition)})
            except (ValueError, DataError):
                continue  # an unreadable file is listed in the builder, not offered for backtests
        return {"strategies": [cls.describe() for cls in STRATEGIES.values()] + builder,
                "execution_defaults": config.to_dict(),
                "commission_is_placeholder": COMMISSION_IS_PLACEHOLDER,
                "risk_defaults": RiskConfig().to_dict(),
                "risk_modes": {"stop": STOP_MODES, "target": TARGET_MODES, "sizing": SIZING_MODES}}

    @router.post("/api/signals")
    def signals(body: BacktestRequest, request: Request) -> dict:
        """The candles at whose close a Builder strategy's entry rule was true, for alerts (OBRIUM item 7).

        The same data and rule arrays as a backtest; no positions, so limits per day are not applied."""
        if not body.strategy.startswith(BUILDER_PREFIX):
            raise InvalidRequest("Alerts can watch your own Builder strategies only.")
        svc: MarketDataService = request.app.state.service
        spec, _data, bars = _load_any(request.app.state, body, default_days)
        step = interval_delta(body.interval)
        bars = bars[bars.index + step <= pd.Timestamp(svc.clock())]   # a forming candle says nothing yet
        if len(bars) < 2:
            return {"signals": []}
        try:
            strategy = build_strategy(body.strategy, body.params, spec, _risk(body))
            strategy.prepare(bars, spec)
        except ValueError as exc:
            raise InvalidRequest(str(exc)) from None
        found = []
        for i in range(len(bars) - 1, -1, -1):
            long, short = bool(strategy.long_entry[i]), bool(strategy.short_entry[i])
            if strategy.filters[i] and long != short:
                found.append({"time": int((bars.index[i] + step).timestamp() * 1000), "side": "long" if long else "short"})
                if len(found) == MOST_SIGNALS:
                    break
        return {"signals": found[::-1]}

    @router.post("/api/backtest")
    def backtest(body: BacktestRequest, request: Request) -> dict:
        svc: MarketDataService = request.app.state.service
        config = _config(request.app.state.execution_config, body)
        spec, data, bars = _load_any(request.app.state, body, default_days)
        if len(bars) < 2:
            raise InvalidRequest("Not enough bars in the chosen window to run a backtest.")
        risk = _risk(body)
        try:
            strategy = build_strategy(body.strategy, body.params, spec, risk)
            result = run_backtest(bars, strategy, spec, config)
        except ValueError as exc:
            raise InvalidRequest(str(exc)) from None
        store: OrderedDict[str, BacktestResult] = request.app.state.results
        store[result.fingerprint] = result
        store.move_to_end(result.fingerprint)
        while len(store) > STORED_RESULTS:
            store.popitem(last=False)
        delta = interval_delta(body.interval)
        payload = result_to_dict(result)
        payload.update({
            "interval": body.interval,
            "source": body.source,
            "data_window": {"start": bars.index[0].isoformat(), "end": (bars.index[-1] + delta).isoformat(),
                            "bars": len(bars)},
            "freshness": assess((bars.index[-1] + delta).to_pydatetime(), svc.clock(), spec.session).to_dict(),
            "warnings": _warnings(data, bars, spec, body.interval),
            "risk": _risk_used(strategy),
            "orderflow": _needs_orderflow(body.strategy),
            "skipped_entries": getattr(strategy, "skipped_entries", 0),
        })
        if body.strategy.startswith(BUILDER_PREFIX):
            payload["lookahead_check"] = _builder_lookahead(body, bars, spec, config)
            if not payload["lookahead_check"]["passed"]:
                payload["warnings"].insert(0, "LOOK-AHEAD CHECK FAILED: decisions changed when future bars were removed "
                                              "or mirrored. Do not trust this result; see the details.")
        if payload["skipped_entries"]:
            payload["warnings"].append(
                f"{payload['skipped_entries']} entries were skipped: at whole-contract size, the stop "
                "distance risked more than the allowed percentage of equity.")
        return payload

    @router.post("/api/robustness")
    def robustness(body: RobustnessRequest, request: Request) -> dict:
        svc: MarketDataService = request.app.state.service
        config = _config(request.app.state.execution_config, body)
        spec, data, bars = _load_any(request.app.state, body, default_days)
        if len(bars) < 2:
            raise InvalidRequest("Not enough bars in the chosen window.")
        risk = _risk(body)
        make = lambda: build_strategy(body.strategy, body.params, spec, risk)  # noqa: E731
        try:
            used = make()
            result = run_backtest(bars, used, spec, config)
            payload = robustness_report(result, bars, make, spec, config, body.runs, body.seed, body.trials,
                                        body.trial_sharpes)
        except ValueError as exc:
            raise InvalidRequest(str(exc)) from None
        delta = interval_delta(body.interval)
        payload.update({
            "strategy": body.strategy, "params": result.params, "symbol": body.symbol, "interval": body.interval,
            "fingerprint": result.fingerprint, "risk": _risk_used(used),
            "data_window": {"start": bars.index[0].isoformat(), "end": (bars.index[-1] + delta).isoformat(),
                            "bars": len(bars)},
            "data_warnings": _warnings(data, bars, spec, body.interval),
        })
        return payload

    @router.get("/api/backtest/{fingerprint}/trades.csv")
    def trades_csv(fingerprint: str, request: Request) -> PlainTextResponse:
        result = request.app.state.results.get(fingerprint)
        if result is None:
            raise NotFound("That backtest is no longer in memory (only the last 20 are kept). Run it again.")
        filename = f"OBRIUM_trades_{result.symbol}_{result.strategy}_{fingerprint[:8]}.csv"
        return PlainTextResponse(trades_to_csv(result.trades), media_type="text/csv",
                                 headers={"Content-Disposition": f'attachment; filename="{filename}"'})

    @router.post("/api/optimize")
    def optimize(body: OptimizeRequest, request: Request) -> dict:
        svc: MarketDataService = request.app.state.service
        config = _config(request.app.state.execution_config, body)
        spec, data, bars = _load_any(request.app.state, body, default_days)
        grid = {name: values for name, values in body.grid.items() if values}
        risk = _risk(body)
        try:
            if body.mode == "split":
                rows, cut = parameter_sweep(bars, body.strategy, grid, spec, config, body.train_fraction, body.rank_by, risk)
                payload = sweep_to_dict(rows, bars, cut, body.rank_by, OVERFIT_WARNING)
            else:
                folds = walk_forward(bars, body.strategy, grid, spec, config, body.folds, body.rank_by, risk)
                payload = walk_forward_to_dict(folds, bars, body.rank_by, OVERFIT_WARNING)
        except ValueError as exc:
            raise InvalidRequest(str(exc)) from None
        payload["warnings"] = _warnings(data, bars, spec, body.interval)
        payload["strategy"] = body.strategy
        try:
            payload["risk"] = _risk_used(build_strategy(body.strategy, {}, spec, risk))
        except ValueError:
            payload["risk"] = risk.to_dict() if risk else None
        return payload

    return router
