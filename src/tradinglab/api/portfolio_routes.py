"""Portfolio endpoints (Phase 8): run several legs, combine them, test the combination."""
from __future__ import annotations

from typing import Literal

from fastapi import APIRouter, Request
from pydantic import BaseModel, Field

from .. import portfolio_store
from ..backtest.engine import run_backtest
from ..backtest.evaluation import build_strategy
from ..backtest.portfolio import APPROXIMATION_NOTE, INVERSE_VOL_NOTE, MAX_LEGS, combine, daily_pnl
from ..backtest.robustness import MAX_RUNS, STRESS_SCENARIOS, sharpe_bootstrap, sharpe_tests, stressed_config
from ..backtest.risk import RiskConfig
from ..builder import store as builder_store
from ..data.errors import InvalidRequest
from .backtest_routes import BacktestRequest, _config, _load_any, _risk, _warnings


class Leg(BacktestRequest):
    label: str | None = None


class PortfolioRequest(BaseModel):
    name: str = "Portfolio"
    legs: list[Leg] = Field(min_length=1, max_length=MAX_LEGS)
    weighting: Literal["equal", "custom", "inverse_vol"] = "equal"
    weights: list[float] | None = None
    capital: float = Field(default=100_000.0, gt=0)
    robustness: bool = True
    runs: int = Field(default=2000, ge=100, le=MAX_RUNS)
    seed: int = 7
    trials: int = Field(default=1, ge=1, le=100_000)


def _label(leg: Leg, index: int) -> str:
    return leg.label or f"{index + 1}. {leg.strategy} on {leg.symbol} {leg.interval}"


def build_portfolio_router(default_days: dict[str, int]) -> APIRouter:
    router = APIRouter()

    def run_legs(body: PortfolioRequest, request: Request, fee_x: float = 1.0, slip_x: float = 1.0):
        state = request.app.state
        out = []
        for i, leg in enumerate(body.legs):
            leg_req = leg.model_copy(update={"initial_capital": body.capital})
            config = _config(state.execution_config, leg_req)
            spec, data, bars = _load_any(state, leg_req, default_days)
            if len(bars) < 2:
                raise InvalidRequest(f"{_label(leg, i)}: not enough bars in its window.")
            if fee_x != 1.0 or slip_x != 1.0:
                config = stressed_config(config, spec, fee_x, slip_x)
            risk = _risk(leg)
            if risk is None and leg.strategy.startswith("builder:"):
                # A builder strategy's own stops, targets and sizing travel with it (D-072).
                risk = RiskConfig(**builder_store.load(leg.strategy.split(":", 1)[1])["risk"])
            try:
                result = run_backtest(bars, build_strategy(leg.strategy, leg.params, spec, risk), spec, config)
            except ValueError as exc:
                raise InvalidRequest(f"{_label(leg, i)}: {exc}") from None
            out.append((leg, spec, data, bars, result))
        return out

    @router.post("/api/portfolio")
    def portfolio(body: PortfolioRequest, request: Request) -> dict:
        legs = run_legs(body, request)
        pnls = [daily_pnl(r.equity, body.capital) for *_, r in legs]
        all_cme = all(not spec.session.always_open for _, spec, *_ in legs)
        try:
            combined = combine(pnls, body.capital, body.weighting, body.weights, all_cme)
        except ValueError as exc:
            raise InvalidRequest(str(exc)) from None
        returns = combined.pop("daily_returns")
        warnings = [APPROXIMATION_NOTE]
        if body.weighting == "inverse_vol":
            warnings.append(INVERSE_VOL_NOTE)
        leg_rows = []
        for i, (leg, spec, data, bars, result) in enumerate(legs):
            leg_rows.append({
                "label": _label(leg, i), "strategy": leg.strategy, "symbol": leg.symbol, "interval": leg.interval,
                "weight": combined["weights"][i], "contribution": combined["contributions"][i],
                "metrics": {"net_pnl": result.metrics.net_pnl, "trades": result.metrics.trades,
                            "sharpe": result.metrics.sharpe, "max_drawdown": result.metrics.max_drawdown},
                "window": {"start": bars.index[0].isoformat(), "end": bars.index[-1].isoformat()},
                "fingerprint": result.fingerprint,
                "warnings": [w for w in _warnings(data, bars, spec, leg.interval) if "commission" not in w],
            })
        payload = {"name": body.name, "capital": body.capital, "weighting": body.weighting, "legs": leg_rows,
                   **combined, "warnings": warnings}
        if body.robustness:
            stress = []
            for label, fee_x, slip_x in STRESS_SCENARIOS:
                if fee_x == 1.0 and slip_x == 1.0:
                    m = combined["metrics"]
                else:
                    stressed = run_legs(body, request, fee_x, slip_x)
                    m = combine([daily_pnl(r.equity, body.capital) for *_, r in stressed], body.capital,
                                "custom", combined["weights"], all_cme)["metrics"]
                stress.append({"label": label, "net_pnl": m["net_pnl"], "max_drawdown": m["max_drawdown"], "sharpe": m["sharpe"]})
            payload["robustness"] = {
                "sharpe_interval": sharpe_bootstrap(returns, combined["periods_per_year"], body.runs, body.seed),
                "sharpe_tests": sharpe_tests(returns, combined["periods_per_year"], body.trials),
                "stress": stress,
            }
            if combined["days"] < 60:
                payload["warnings"].append(f"Only {combined['days']} active days: portfolio statistics need months of data.")
        return payload

    @router.get("/api/portfolios")
    def saved() -> dict:
        return {"portfolios": portfolio_store.list_saved(), "folder": str(portfolio_store.portfolios_dir())}

    @router.get("/api/portfolios/{slug}")
    def load(slug: str) -> dict:
        return {"slug": slug, "portfolio": portfolio_store.load(slug)}

    @router.put("/api/portfolios")
    def save(body: PortfolioRequest, slug: str | None = None) -> dict:
        data = body.model_dump(include={"name", "legs", "weighting", "weights", "capital"})
        return {"slug": portfolio_store.save(data, slug)}

    @router.delete("/api/portfolios/{slug}")
    def remove(slug: str) -> dict:
        portfolio_store.delete(slug)
        return {"deleted": slug}

    return router
