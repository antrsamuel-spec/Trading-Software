"""Public access rules, legal settings and security headers (D-091, Notes/Legal LG-32, LG-33)."""
from datetime import timedelta

import pytest
from fastapi.testclient import TestClient

from conftest import FakeAdapter, FakeClock, make_bars, utc
from tradinglab.api.app import create_app
from tradinglab.contracts import load_contracts
from tradinglab.data.cache import BarCache
from tradinglab.data.service import MarketDataService
from tradinglab.legal import (ALWAYS_PRIVATE, LegalSettings, RateLimiter, SECURITY_HEADERS, classify,
                              load_or_create_access_code, load_settings)

NOW = utc(2026, 1, 14, 18, 0)
CODE = "owner-code-1234567890"
LOCAL = dict(base_url="http://127.0.0.1:8000", client=("127.0.0.1", 50000))
VIA_VERCEL = dict(base_url="http://127.0.0.1:8000", client=("127.0.0.1", 50001),
                  headers={"x-forwarded-for": "203.0.113.7", "x-vercel-id": "fra1::abc"})
VIA_FUNNEL = dict(base_url="http://desktop-x.tail1234.ts.net", client=("127.0.0.1", 50002))


def build(tmp_path, settings=None, **client):
    clock = FakeClock(NOW)
    yahoo = FakeAdapter({"ES=F": make_bars(NOW - timedelta(days=3), 3 * 288 - 2)})
    yahoo.name = "yfinance"
    binance = FakeAdapter({"BTCUSDT": make_bars(NOW - timedelta(days=3), 3 * 288 - 2, price=60000.0)})
    binance.name = "binance"
    binance.symbol_attribute = "binance_symbol"
    service = MarketDataService(load_contracts(), {"yfinance": yahoo, "binance": binance}, BarCache(tmp_path, clock=clock), clock=clock)
    app = create_app(service, web_dir=tmp_path / "no-dist", public_access=True, access_code=CODE,
                     legal_settings=settings or LegalSettings())
    return TestClient(app, **client)


def bars(client, symbol="ES", source="yfinance", **headers):
    return client.get("/api/bars", params={"symbol": symbol, "interval": "5m", "days": 2, "source": source}, headers=headers)


# ---- who is asking ------------------------------------------------------------------------

@pytest.mark.parametrize("host,headers,remote", [
    ("127.0.0.1", {"host": "127.0.0.1:8000"}, False),
    ("127.0.0.1", {"host": "localhost:8000"}, False),
    ("::1", {"host": "[::1]:8000"}, False),
    ("127.0.0.1", {"host": "127.0.0.1:8000", "x-forwarded-for": "198.51.100.4"}, True),   # any proxy
    ("127.0.0.1", {"host": "app.vercel.app", "x-vercel-id": "x"}, True),
    ("127.0.0.1", {"host": "desktop-x.tail1234.ts.net"}, True),                            # Funnel, no headers at all
    ("198.51.100.4", {"host": "127.0.0.1:8000"}, True),                                    # uvicorn already used the proxy's IP
    (None, {"host": "127.0.0.1:8000"}, True),
])
def test_classify(host, headers, remote):
    assert classify(host, headers)[0] is remote


def test_access_endpoint_tells_the_owner_how_the_server_sees_them(tmp_path):
    assert build(tmp_path, **LOCAL).get("/api/access").json()["remote"] is False
    visitor = build(tmp_path, **VIA_FUNNEL).get("/api/access").json()
    assert visitor["remote"] is True and visitor["owner"] is False and visitor["read_only"] is True
    assert "ts.net" in visitor["reason"]
    owner = build(tmp_path, **VIA_FUNNEL).get("/api/access", headers={"x-access-code": CODE}).json()
    assert owner["remote"] is True and owner["owner"] is True and owner["read_only"] is False


# ---- licensed data ------------------------------------------------------------------------

def test_yahoo_data_is_owner_only_on_the_public_site(tmp_path):
    assert bars(build(tmp_path, **LOCAL)).status_code == 200
    refused = bars(build(tmp_path, **VIA_VERCEL))
    assert refused.status_code == 403
    assert refused.json()["error"] == "owner_only_data" and "Yahoo Finance" in refused.json()["message"]
    assert bars(build(tmp_path, **VIA_VERCEL), **{"x-access-code": CODE}).status_code == 200
    assert bars(build(tmp_path, **VIA_VERCEL), **{"x-access-code": "wrong-code-000000"}).status_code == 403


def test_binance_is_owner_only_unless_opened_and_yahoo_can_never_be_opened(tmp_path):
    assert bars(build(tmp_path, **VIA_FUNNEL), symbol="BTC", source="binance").status_code == 403
    opened = LegalSettings(public_sources=["binance"])
    assert bars(build(tmp_path, opened, **VIA_FUNNEL), symbol="BTC", source="binance").status_code == 200
    assert bars(build(tmp_path, opened, **VIA_FUNNEL)).status_code == 403


def test_settings_file_cannot_make_personal_use_sources_public(tmp_path):
    cfg = tmp_path / "legal.toml"
    cfg.write_text('[public_access]\npublic_data_sources = ["yahoo", "deribit", "databento", "binance", "nonsense"]\n', encoding="utf-8")
    s = load_settings(cfg)
    assert s.public_sources == ["binance"]
    assert {"yahoo", "deribit", "databento"} == ALWAYS_PRIVATE


def test_backtests_on_licensed_data_are_refused_to_visitors_too(tmp_path):
    body = {"strategy": "sma_crossover", "params": {"fast": 5, "slow": 20}, "symbol": "ES", "interval": "5m",
            "source": "yfinance", "days": 2}
    refused = build(tmp_path, **VIA_VERCEL).post("/api/backtest", json=body)
    assert refused.status_code == 403 and refused.json()["error"] == "owner_only_data"


def test_gamma_and_positioning_are_owner_only(tmp_path):
    client = build(tmp_path, **VIA_FUNNEL)
    assert client.get("/api/gamma", params={"symbol": "BTC"}).json()["error"] == "owner_only_data"


# ---- writes and private details -----------------------------------------------------------

def test_public_site_is_read_only_but_the_owner_can_save(tmp_path):
    definition = {"name": "Legal check", "long_entry": {"mode": "all", "rules": [{"left": {"kind": "indicator", "id": "price_close"},
                  "op": "gt", "right": {"kind": "value", "value": 0}}]}}
    refused = build(tmp_path, **VIA_FUNNEL).put("/api/builder/strategies", json={"definition": definition})
    assert refused.status_code == 403 and refused.json()["error"] == "read_only"
    assert build(tmp_path, **VIA_FUNNEL).delete("/api/portfolios/anything").json()["error"] == "read_only"
    saved = build(tmp_path, **VIA_FUNNEL).put("/api/builder/strategies", json={"definition": definition}, headers={"x-access-code": CODE})
    assert saved.status_code == 200, saved.text


def test_local_folder_paths_are_hidden_from_visitors(tmp_path):
    assert build(tmp_path, **VIA_VERCEL).get("/api/builder/strategies").json()["folder"] is None
    assert build(tmp_path, **VIA_VERCEL).get("/api/portfolios").json()["folder"] is None
    assert build(tmp_path, **LOCAL).get("/api/builder/strategies").json()["folder"]


# ---- limits and headers -------------------------------------------------------------------

def test_wrong_codes_are_limited(tmp_path):
    client = build(tmp_path, **VIA_FUNNEL)
    for _ in range(10):
        assert client.get("/api/access", headers={"x-access-code": "guess-guess-guess"}).status_code == 200
    blocked = client.get("/api/access", headers={"x-access-code": CODE})
    assert blocked.status_code == 429 and blocked.json()["error"] == "too_many_attempts"
    assert "retry-after" in blocked.headers


def test_visitors_are_rate_limited_and_the_owner_is_not(tmp_path):
    client = build(tmp_path, LegalSettings(rate_limit=5), **VIA_FUNNEL)
    codes = [client.get("/api/health").status_code for _ in range(7)]
    assert codes[:5] == [200] * 5 and codes[5:] == [429, 429]
    owner = build(tmp_path, LegalSettings(rate_limit=5), **VIA_FUNNEL)
    assert all(owner.get("/api/health", headers={"x-access-code": CODE}).status_code == 200 for _ in range(8))


def test_rate_limiter_window_expires():
    t = [0.0]
    rl = RateLimiter(2, 60, clock=lambda: t[0])
    assert rl.hit("a") == 0 and rl.hit("a") == 0 and rl.hit("a") > 0
    t[0] = 61
    assert rl.hit("a") == 0


def test_security_headers_on_every_response(tmp_path):
    for client in (build(tmp_path, **LOCAL), build(tmp_path, **VIA_FUNNEL)):
        for path in ("/api/health", "/api/bars?symbol=ES", "/missing"):
            r = client.get(path)
            for name in SECURITY_HEADERS:
                assert name in r.headers, (path, name)
    assert "frame-ancestors 'none'" in build(tmp_path, **LOCAL).get("/api/health").headers["content-security-policy"]


def test_rules_are_off_for_apps_built_by_tests(tmp_path):
    clock = FakeClock(NOW)
    service = MarketDataService(load_contracts(), {}, BarCache(tmp_path, clock=clock), clock=clock)
    client = TestClient(create_app(service, web_dir=tmp_path / "no-dist"))
    assert client.get("/api/access").json()["remote"] is False


# ---- settings and the code ----------------------------------------------------------------

def test_legal_settings_report_what_is_missing(tmp_path):
    cfg = tmp_path / "legal.toml"
    cfg.write_text('[operator]\nname = "A. Owner"\nemail = "a@example.org"\ncountry = "Austria"\n[versions]\nterms = "1.1"\n', encoding="utf-8")
    d = load_settings(cfg).to_public_dict()
    assert d["missing"] == ["address"] and d["complete"] is False
    assert d["operator"]["content_responsible"] == "A. Owner"
    assert d["governing_law"] == "the law of Austria" and d["versions"]["terms"] == "1.1"


def test_project_legal_settings_parse():
    s = load_settings()
    assert s.read_only is True and s.public_sources == [] and s.site.get("commercial") is False


def test_access_code_is_created_once_and_env_wins(tmp_path, monkeypatch):
    monkeypatch.delenv("TRADING_ACCESS_CODE", raising=False)
    path = tmp_path / "code.txt"
    code, created = load_or_create_access_code(path)
    assert created and len(code) >= 20 and path.read_text(encoding="utf-8").strip() == code
    assert load_or_create_access_code(path) == (code, False)
    monkeypatch.setenv("TRADING_ACCESS_CODE", "from-the-environment-123")
    assert load_or_create_access_code(path) == ("from-the-environment-123", False)


def test_legal_endpoint(tmp_path):
    body = build(tmp_path, LegalSettings(operator={"name": "X"}), **VIA_FUNNEL).get("/api/legal").json()
    assert body["operator"]["name"] == "X" and "address" in body["missing"] and body["commercial"] is False


def test_vercel_sends_the_same_security_headers():
    import json
    from pathlib import Path
    cfg = json.loads((Path(__file__).resolve().parents[1] / "frontend" / "vercel.json").read_text(encoding="utf-8"))
    # The first block applies to every path; later blocks only add caching rules (e.g. /pyodide/).
    first = cfg["headers"][0]
    assert first["source"] == "/(.*)"
    sent = {h["key"].lower(): h["value"] for h in first["headers"]}
    assert sent == SECURITY_HEADERS
    for block in cfg["headers"][1:]:
        assert {h["key"].lower() for h in block["headers"]} == {"cache-control"}


def test_every_address_the_browser_asks_is_allowed_and_disclosed():
    """A host used in the code must be in the security header, and a host in the header must be named in the privacy policy (D-144)."""
    import re
    from pathlib import Path
    root = Path(__file__).resolve().parents[1] / "frontend" / "src"
    allowed = re.search(r"connect-src ([^;]+);", SECURITY_HEADERS["content-security-policy"]).group(1).split()
    hosts = {a.split("://", 1)[1].removesuffix(":*") for a in allowed if "://" in a}   # ":*" is any port of the user's own computer
    assert {a for a in allowed if a.startswith("http://")} == {"http://127.0.0.1:*", "http://localhost:*"}   # unencrypted only to this computer
    links_only = {"bsky.app"}   # opened by the visitor, never asked by the app
    for f in root.rglob("*.ts"):
        if f.name.endswith(".test.ts") or "legal" in f.parts:
            continue
        text = re.sub(r'terms: "[^"]*"', "", f.read_text(encoding="utf-8"))   # a source's terms: a link the visitor opens
        for host in re.findall(r"(?:https|wss)://([a-z0-9-]+(?:\.[a-z0-9-]+)+)", text):
            assert host in hosts | links_only, f"{f.name} asks {host}, which the security header does not allow"
    privacy = (root / "legal" / "docs" / "06-privacy.legal").read_text(encoding="utf-8")
    for host in hosts - {"*.supabase.co"}:
        assert host in privacy, f"the privacy policy does not name {host}"
