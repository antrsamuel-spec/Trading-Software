"""Project paths and global constants."""
from __future__ import annotations

import os
from pathlib import Path

PROJECT_ROOT = Path(__file__).resolve().parents[2]
CONFIG_DIR = PROJECT_ROOT / "config"
CONFIG_FILE = CONFIG_DIR / "contracts.toml"
WEB_DIR = PROJECT_ROOT / "web"

# Constraint 1: market data older than this, relative to the market, is stale.
MAX_STALENESS_MINUTES = 60


def data_home() -> Path:
    """Directory for regenerable working state (cache, virtual environment).

    Deliberately outside the OneDrive-synced vault; see DECISIONS.md D-004.
    Override with the TRADING_HOME environment variable.
    """
    override = os.environ.get("TRADING_HOME")
    if override:
        return Path(override)
    local = os.environ.get("LOCALAPPDATA")
    if local:
        return Path(local) / "TradingSoftware"
    return Path.home() / ".local" / "share" / "TradingSoftware"


def cache_root() -> Path:
    return data_home() / "cache"
