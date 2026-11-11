#!/usr/bin/env python3
"""End-to-end check of a RUNNING app with real data: every feature, and that they agree with each other.

    python scripts/system_check.py                 # app on http://localhost:8000
    python scripts/system_check.py http://localhost:8124

Uses live providers (Yahoo, Binance, Deribit), so it needs the internet and takes a few
minutes the first time (trade files download). It saves one temporary builder strategy and
one temporary portfolio and deletes both at the end. Prints PASS/FAIL per check; exit code 1
if anything fails.
"""
from __future__ import annotations

import json
import sys
import time
import urllib.error
import urllib.request
from datetime import datetime, timedelta, timezone

BASE = (sys.argv[1] if len(sys.argv) > 1 else "http://localhost:8000").rstrip("/")
results: list[tuple[bool, str, str]] = []
TEMP_STRATEGY, TEMP_PORTFOLIO = "system-check-temp", "system-check-temp"


def call(method: str, path: str, body=None, timeout=600):
    data = json.dumps(body).encode() if body is not None else None
    req = urllib.request.Request(BASE + path, data=data, method=method,
                                 headers={"Content-Type": "application/json"} if data else {})
    try:
        with urllib.request.urlopen(req, timeout=timeout) as r:
            return r.status, json.loads(r.read() or b"null")
    except urllib.error.HTTPError as e:
        return e.code, json.loads(e.read() or b"null")


def check(name: str, ok: bool, detail="") -> bool:
    results.append((bool(ok), name, str(detail)[:200]))
    print(f"{'PASS' if ok else 'FAIL'}  {name}" + (f"  ->  {str(detail)[:200]}" if detail else ""), flush=True)
    return bool(ok)


def step(name, fn):
    started = time.time()
    try:
        fn()
    except Exception as exc:  # a crash in one area must not hide the others
        check(f"{name} (crashed)", False, repr(exc))
    print(f"      [{name}: {time.time() - started:.1f}s]", flush=True)


ES = {"symbol": "ES", "interval": "5m", "source": "yfinance", "days": 10}
SMA = {"strategy": "sma_crossover", "params": {"fast": 10, "slow": 30, "quantity": 1}}


def core():
    s, h = call("GET", "/api/health")
    check("health", s == 200 and h["status"] == "ok", h)
    s, meta = call("GET", "/api/meta")
    check("meta lists ES, NQ, YM, RTY, BTC, ETH", s == 200 and {"ES", "NQ", "YM", "RTY", "BTC", "ETH"} <= {x["symbol"] for x in meta["symbols"]})
    for sym, interval, source in (("ES", "5m", "yfinance"), ("BTC", "15m", "binance")):
        s, bars = call("GET", f"/api/bars?symbol={sym}&interval={interval}&source={source}&days=2")
        check(f"{sym} bars load with a freshness verdict", s == 200 and bars["bars"] and bars["freshness"]["status"] in ("fresh", "stale", "closed"),
              f"{len(bars.get('bars', []))} bars, {bars.get('freshness', {}).get('status')}")
    s, strategies = call("GET", "/api/strategies")
    names = {x["name"] for x in strategies["strategies"]}
    check("strategy list: built-in, order-flow and builder examples",
          {"sma_crossover", "breakout_atr", "stacked_imbalance", "builder:example-rsi-pullback"} <= names, f"{len(names)} strategies")


def agreement():
    """The same setup must give the same fingerprint in Backtest, its re-run, Robustness and a one-leg Portfolio."""
    s, bt = call("POST", "/api/backtest", {**ES, **SMA})
    if not check("ES backtest", s == 200, bt.get("message") if s != 200 else f"{bt['metrics']['trades']} trades"):
        return
    pinned = {**ES, **SMA, "start": bt["data_window"]["start"], "end": bt["data_window"]["end"]}
    s, again = call("POST", "/api/backtest", pinned)
    check("re-run on the same data is identical", again["fingerprint"] == bt["fingerprint"])
    s, rb = call("POST", "/api/robustness", {**pinned, "runs": 500})
    check("robustness runs on the identical backtest", s == 200 and rb["fingerprint"] == bt["fingerprint"] and len(rb["stress"]) == 5)
    s, pf = call("POST", "/api/portfolio", {"legs": [pinned], "robustness": False})
    check("one-leg portfolio equals the backtest", s == 200 and pf["legs"][0]["fingerprint"] == bt["fingerprint"]
          and abs(pf["metrics"]["net_pnl"] - bt["metrics"]["net_pnl"]) < 0.01
          and abs(pf["metrics"]["max_drawdown"] - bt["metrics"]["max_drawdown"]) < 0.01,
          f"net {pf['metrics']['net_pnl']} vs {bt['metrics']['net_pnl']}, max DD {pf['metrics']['max_drawdown']} vs {bt['metrics']['max_drawdown']}")
    s, opt = call("POST", "/api/optimize", {**pinned, "grid": {"fast": [5, 10], "slow": [30, 50], "quantity": [1]}})
    row = next((r for r in opt.get("rows", []) if r["params"] == {"fast": 10, "slow": 30, "quantity": 1}), None)
    check("optimizer: 4 combinations with in- and out-of-sample", s == 200 and len(opt["rows"]) == 4 and row is not None)


def builder():
    s, cat = call("GET", "/api/builder/catalogue")
    check("builder catalogue", s == 200 and cat["choices"] >= 160, f"{len(cat['indicators'])} indicators, {cat['choices']} choices")
    s, bt = call("POST", "/api/backtest", {**ES, "days": 20, "strategy": "builder:example-rsi-pullback", "params": {}})
    check("example builder strategy: backtest with its own stop, look-ahead check passed",
          s == 200 and bt["lookahead_check"]["passed"] and bt["risk"]["stop_mode"] == "atr",
          bt.get("message") or f"{bt['metrics']['trades']} trades, {bt['lookahead_check']}")
    definition = {"name": "System check temp", "long_entry": {"mode": "all", "rules": [
        {"left": {"kind": "indicator", "id": "ema", "params": {"source": "close", "period": 9}}, "op": "cross_above",
         "right": {"kind": "indicator", "id": "ema", "params": {"source": "close", "period": 21}}}]},
        "short_entry": {"mode": "all", "rules": [
        {"left": {"kind": "indicator", "id": "ema", "params": {"source": "close", "period": 9}}, "op": "cross_below",
         "right": {"kind": "indicator", "id": "ema", "params": {"source": "close", "period": 21}}}]}}
    s, saved = call("PUT", "/api/builder/strategies", {"definition": definition, "slug": TEMP_STRATEGY})
    check("builder: save a strategy", s == 200 and saved["slug"] == TEMP_STRATEGY, saved.get("summary"))
    s, opt = call("POST", "/api/optimize", {**ES, "strategy": f"builder:{TEMP_STRATEGY}", "params": {},
                                            "grid": {"le1.left.period": [5, 9], "le1.right.period": [21, 34]}})
    check("builder: optimize two settings", s == 200 and len(opt["rows"]) == 4, opt.get("message"))


def orderflow():
    s, bt = call("POST", "/api/backtest", {"symbol": "BTC", "interval": "15m", "source": "binance", "days": 1,
                                           "strategy": "stacked_imbalance", "params": {}}, timeout=900)
    check("order-flow backtest on exact Binance trades", s == 200 and bt["orderflow"],
          bt.get("message") or bt["warnings"][0][:120])
    day = (datetime.now(timezone.utc) - timedelta(days=2)).date().isoformat()
    s, fp = call("GET", f"/api/footprint?symbol=BTC&interval=15m&row_size=10&date={day}&start_hour=12&hours=2", timeout=900)
    check("BTC footprint for a past day (exact)", s == 200 and fp["bars"] and all(b["exact"] for b in fp["bars"]),
          fp.get("message") or f"{len(fp['bars'])} bars")
    s, es_fp = call("GET", f"/api/footprint?symbol=ES&interval=5m&row_size=0.25&date={day}&start_hour=13&hours=1")
    check("ES footprint says trade data not configured", s == 503 and es_fp["error"] == "trade_data_not_configured")


def gamma():
    s, g = call("GET", "/api/gamma?symbol=BTC")
    check("BTC gamma levels labelled ESTIMATE", s == 200 and g["label"] == "ESTIMATE" and g["call_wall"] and g["put_wall"],
          g.get("message") or f"call wall {g['call_wall']}, put wall {g['put_wall']}, recording {g.get('recording')}")
    s, e = call("GET", "/api/gamma?symbol=ES")
    check("ES gamma says options data not configured", s == 503 and e["error"] == "options_data_not_configured")


def portfolio():
    legs = [{**ES, **SMA}, {"symbol": "BTC", "interval": "1h", "source": "binance", "days": 10, **SMA}]
    s, pf = call("POST", "/api/portfolio", {"name": "System check temp", "legs": legs, "weighting": "custom", "weights": [3, 1], "runs": 300})
    ok = s == 200 and pf["weights"] == [0.75, 0.25] and abs(pf["metrics"]["net_pnl"] - sum(pf["contributions"])) < 0.01
    check("ES + BTC portfolio, 3 : 1 weights, contributions add up", ok, pf.get("message") or pf["metrics"])
    s, saved = call("PUT", f"/api/portfolios?slug={TEMP_PORTFOLIO}", {"name": "System check temp", "legs": legs})
    check("portfolio saves", s == 200 and saved["slug"] == TEMP_PORTFOLIO)


def research():
    s, es = call("POST", "/api/signal", {"symbol": "ES", "interval": "1h", "source": "yfinance", "days": 180,
                                         "feature": {"kind": "indicator", "id": "rsi", "params": {"period": 14}}, "horizons": [1, 6, 24]})
    check("signal lab on ES (RSI)", s == 200 and len(es["horizons"]) == 3, es.get("message") or es["summary"]["level"])
    s, btc = call("POST", "/api/signal", {"symbol": "BTC", "interval": "1h", "source": "binance", "days": 60,
                                          "feature": {"kind": "indicator", "id": "alt_funding_8h"}, "horizons": [8, 24]}, timeout=900)
    check("signal lab on BTC funding (positioning data)", s == 200 and btc["feature_coverage_pct"] > 95
          and not any("roll" in w for w in btc["warnings"]), btc.get("message") or f"coverage {btc['feature_coverage_pct']:.0f}%")
    s, no = call("POST", "/api/signal", {"symbol": "ES", "interval": "1h", "feature": {"kind": "indicator", "id": "alt_dvol"}})
    check("positioning data refused for ES with a clear message", s == 503 and no["error"] == "alt_data_not_configured")


def cleanup():
    s1, _ = call("DELETE", f"/api/builder/strategies/{TEMP_STRATEGY}")
    s2, _ = call("DELETE", f"/api/portfolios/{TEMP_PORTFOLIO}")
    check("temporary strategy and portfolio removed", s1 in (200, 404) and s2 in (200, 404))


if __name__ == "__main__":
    print(f"System check against {BASE}\n")
    try:  # F-049: say clearly when the app simply is not running
        urllib.request.urlopen(BASE + "/api/health", timeout=10)
    except (urllib.error.URLError, OSError):
        print(f"The app is not reachable at {BASE}.\n"
              "Start it first in another terminal with:  python run.py\n"
              "wait until it is running, then run this check again. If the app uses another port,\n"
              "add its address, e.g.:  python scripts/system_check.py http://localhost:8010")
        sys.exit(2)
    for name, fn in (("core", core), ("agreement between tabs", agreement), ("builder", builder),
                     ("order flow", orderflow), ("gamma", gamma), ("research", research), ("portfolio", portfolio), ("cleanup", cleanup)):
        step(name, fn)
    failed = [r for r in results if not r[0]]
    print(f"\n{len(results) - len(failed)} passed, {len(failed)} failed")
    sys.exit(1 if failed else 0)
