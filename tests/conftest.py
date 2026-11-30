"""Shared test helpers. No test touches the network or the real cache."""
from __future__ import annotations

from datetime import datetime, timedelta, timezone

import numpy as np
import pandas as pd
import pytest

from tradinglab.contracts import load_contracts
from tradinglab.data.adapters.base import BarAdapter
from tradinglab.data.schema import empty_bars


def utc(*args) -> datetime:
    return datetime(*args, tzinfo=timezone.utc)


def make_bars(start: datetime, count: int, minutes: int = 5, price: float = 100.0, step: float = 0.25) -> pd.DataFrame:
    index = pd.date_range(start, periods=count, freq=f"{minutes}min", tz="UTC", name="ts").as_unit("ns")
    close = price + step * np.arange(count)
    open_ = close - step
    return pd.DataFrame(
        {"open": open_, "high": close + 0.5, "low": open_ - 0.5, "close": close,
         "volume": np.full(count, 10, dtype="int64")},
        index=index,
    )


class FakeClock:
    def __init__(self, now: datetime):
        self.now = now

    def __call__(self) -> datetime:
        return self.now

    def advance(self, **kwargs) -> None:
        self.now += timedelta(**kwargs)


class FakeAdapter(BarAdapter):
    """Serves frames from a dict and records every provider call."""

    name = "fake"
    provides_continuous = True

    def __init__(self, data=None, earliest=None, grace=timedelta(0), continuous=True):
        self.data = data if data is not None else {}
        self.calls: list[tuple] = []
        self._earliest = earliest
        self.provisional_grace = grace
        self.provides_continuous = continuous
        self.fail_with: Exception | None = None

    def earliest_available(self, interval, now):
        return self._earliest

    def fetch_bars(self, symbol, interval, start, end):
        self.calls.append((symbol, interval, start, end))
        if self.fail_with is not None:
            raise self.fail_with
        frame = self.data.get(symbol, empty_bars())
        return frame[(frame.index >= pd.Timestamp(start)) & (frame.index < pd.Timestamp(end))]


@pytest.fixture
def contracts():
    return load_contracts()


@pytest.fixture
def es(contracts):
    return contracts["ES"]


@pytest.fixture(autouse=True)
def isolated_user_folders(tmp_path, monkeypatch):
    """Tests never read or write the project's real strategies/ and portfolios/ folders."""
    monkeypatch.setenv("TRADING_STRATEGIES_DIR", str(tmp_path / "user-strategies"))
    monkeypatch.setenv("TRADING_PORTFOLIOS_DIR", str(tmp_path / "user-portfolios"))


# ---- running the suite inside Pyodide (the browser engine, D-092) --------------------------
# FastAPI's TestClient needs a thread; Pyodide has none. Under Pyodide the tests use a client
# that calls the app in-process through the same dispatcher the browser engine uses.
import sys as _sys

if _sys.platform == "emscripten":
    import json as _json
    from urllib.parse import urlencode, urlsplit

    import fastapi.testclient
    import starlette.testclient

    from tradinglab.browser import asgi_request, patch_for_browser, run_sync

    patch_for_browser()

    class _Headers(dict):
        def __getitem__(self, key):
            return super().__getitem__(key.lower())

        def get(self, key, default=None):
            return super().get(key.lower(), default)

        def __contains__(self, key):
            return super().__contains__(key.lower())

    class _Response:
        def __init__(self, status, headers, body):
            self.status_code, self.headers, self.content = status, _Headers({k.lower(): v for k, v in headers.items()}), body

        @property
        def text(self):
            return self.content.decode("utf-8", "replace")

        def json(self):
            return _json.loads(self.content)

    class BrowserTestClient:
        def __init__(self, app, base_url="http://testserver", client=("testclient", 50000), headers=None, **_):
            self.app, self.host, self.client, self.defaults = app, urlsplit(base_url).netloc, client, dict(headers or {})

        def request(self, method, url, params=None, json=None, headers=None, content=None, **_):
            target = url + (("&" if "?" in url else "?") + urlencode(params, doseq=True) if params else "")
            hdrs = {**self.defaults, **(headers or {})}
            body = b""
            if json is not None:
                body, hdrs["content-type"] = _json.dumps(json).encode(), "application/json"
            elif content is not None:
                body = content if isinstance(content, bytes) else str(content).encode()
            status, out, data = run_sync(asgi_request(self.app, method, target, body, hdrs, host=self.host, client=self.client))
            return _Response(status, out, data)

        def get(self, url, **kw): return self.request("GET", url, **kw)
        def post(self, url, **kw): return self.request("POST", url, **kw)
        def put(self, url, **kw): return self.request("PUT", url, **kw)
        def delete(self, url, **kw): return self.request("DELETE", url, **kw)

    fastapi.testclient.TestClient = BrowserTestClient
    starlette.testclient.TestClient = BrowserTestClient
