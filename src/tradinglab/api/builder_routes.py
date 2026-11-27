"""Strategy builder endpoints: catalogue, and saving / loading / deleting definitions."""
from __future__ import annotations

from fastapi import APIRouter
from pydantic import BaseModel

from ..legal import hide_local_path
from ..backtest.risk import SIZING_MODES, STOP_MODES, TARGET_MODES
from ..builder import store
from ..builder.indicators import CATALOGUE, SOURCES, choice_count
from ..builder.spec import (NEEDS_BARS, NEEDS_RIGHT, NEEDS_RIGHT2, OPERATORS, SECTION_LABELS, TRAIL_MODES,
                            empty_definition, tunables, validate)
from ..builder.strategy import describe_rule
from ..data.errors import InvalidRequest


class SaveRequest(BaseModel):
    definition: dict
    slug: str | None = None


def build_builder_router() -> APIRouter:
    router = APIRouter()

    @router.get("/api/builder/catalogue")
    def catalogue() -> dict:
        return {
            "indicators": [ind.to_dict() for ind in CATALOGUE.values()],
            "choices": choice_count(),
            "operators": [{"id": k, "label": v, "needs_right": k in NEEDS_RIGHT, "needs_right2": k in NEEDS_RIGHT2,
                           "needs_bars": k in NEEDS_BARS} for k, v in OPERATORS.items()],
            "sections": [{"id": k, "label": v} for k, v in SECTION_LABELS.items()],
            "sources": list(SOURCES),
            "trail_modes": list(TRAIL_MODES),
            "risk_modes": {"stop": STOP_MODES, "target": TARGET_MODES, "sizing": SIZING_MODES},
            "empty": empty_definition(),
        }

    @router.get("/api/builder/strategies")
    def saved() -> dict:
        return {"strategies": store.list_saved(), "folder": hide_local_path(store.strategies_dir())}  # F-061

    @router.get("/api/builder/strategies/{slug}")
    def load(slug: str) -> dict:
        defn = store.load(slug)
        return {"slug": slug, "definition": defn, "tunables": tunables(defn), "summary": _summary(defn)}

    @router.put("/api/builder/strategies")
    def save(body: SaveRequest) -> dict:
        slug, defn = store.save(body.definition, body.slug)
        return {"slug": slug, "strategy": f"builder:{slug}", "definition": defn, "tunables": tunables(defn),
                "summary": _summary(defn)}

    @router.post("/api/builder/validate")
    def check(body: SaveRequest) -> dict:
        try:
            defn = validate(body.definition)
        except (ValueError, TypeError) as exc:
            raise InvalidRequest(str(exc)) from None
        return {"ok": True, "tunables": tunables(defn), "summary": _summary(defn)}

    @router.delete("/api/builder/strategies/{slug}")
    def remove(slug: str) -> dict:
        store.delete(slug)
        return {"deleted": slug}

    return router


def _summary(defn: dict) -> dict:
    return {section: [describe_rule(r) for r in defn[section]["rules"]] for section in SECTION_LABELS}
