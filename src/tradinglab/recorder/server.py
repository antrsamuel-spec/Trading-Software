"""Reading what the recorder keeps: a health page and the history, for the owner only (D-169).

Every request needs the token, as `Authorization: Bearer <token>` or as the password of the browser's sign-in box.
The one thing that can be written is the app's own encrypted copy (`/sync`, item 29); the recorder cannot read it.
"""

from __future__ import annotations

import base64
import hmac
import html
import json
import threading
from datetime import datetime, timezone
from http.server import BaseHTTPRequestHandler, ThreadingHTTPServer
from urllib.parse import parse_qs, urlsplit

from .collect import KINDS, Recorder, now_ms

MIN_TOKEN = 24
MAX_ROWS = 200_000
MAX_COPY = 30_000_000
KEEP_COPIES = 10
STALE_MS = {"trades": 60_000, "funding": 15_000, "book": 45_000, "oi": 180_000}


def health(recorder: Recorder) -> dict:
    now, store = now_ms(), recorder.store
    streams = [{"kind": k, "symbol": s, "lastSeen": recorder.seen.get((k, s)), "messages": recorder.counts.get((k, s), 0),
                "stale": k in STALE_MS and now - recorder.seen.get((k, s), 0) > STALE_MS[k]} for s in recorder.symbols for k in KINDS]
    days = store.days()
    return {"now": now, "startedAt": recorder.started_at, "bytes": store.size(), "capBytes": store.cap_bytes, "keepDays": store.keep_days,
            "days": [d.stem for d in days], "streams": streams, "gaps24h": store.gaps(now - 86_400_000, now)}


def latest_copy(folder) -> tuple[int, str | None]:
    revs = sorted(int(p.stem) for p in folder.glob("*.bin") if p.stem.isdigit())
    return (revs[-1], (folder / f"{revs[-1]}.bin").read_text("utf-8")) if revs else (0, None)


def keep_copy(folder, base: int, text: str) -> tuple[bool, int]:
    """Stored only if `base` is the newest revision: a copy made from an older one would silently undo the newer."""
    rev, _ = latest_copy(folder)
    if base != rev:
        return False, rev
    folder.mkdir(parents=True, exist_ok=True)
    part = folder / "new.part"
    part.write_text(text, "utf-8")
    part.replace(folder / f"{rev + 1}.bin")
    for old in folder.glob("*.bin"):
        if old.stem.isdigit() and int(old.stem) <= rev + 1 - KEEP_COPIES:
            old.unlink()
    return True, rev + 1


def _when(ms: int | None) -> str:
    return "never" if not ms else datetime.fromtimestamp(ms / 1000, tz=timezone.utc).strftime("%d %b %H:%M:%S UTC")


def page(recorder: Recorder) -> str:
    h = health(recorder)
    rows = "".join(f"<tr><td>{s['symbol']}</td><td>{s['kind']}</td><td>{_when(s['lastSeen'])}</td><td>{s['messages']}</td>"
                   f"<td>{'STALE' if s['stale'] else 'ok'}</td></tr>" for s in h["streams"])
    gaps = "".join(f"<tr><td>{g['symbol']}</td><td>{g['kind']}</td><td>{_when(g['from'])}</td><td>{_when(g['to'])}</td><td>{html.escape(g['why'])}</td></tr>"
                   for g in h["gaps24h"][-200:]) or "<tr><td colspan=5>none</td></tr>"
    return f"""<!doctype html><meta charset="utf-8"><title>OBRIUM recorder</title><meta http-equiv="refresh" content="10">
<style>body{{background:#0b0a10;color:#e4e0f0;font:13px system-ui;margin:24px}}td,th{{border:1px solid #34304a;padding:4px 10px;text-align:left}}table{{border-collapse:collapse;margin:8px 0 20px}}</style>
<h1>Recorder</h1><p>Running since {_when(h['startedAt'])}. {h['bytes'] / 1e6:.1f} MB of at most {h['capBytes'] / 1e9:g} GB, {len(h['days'])} day(s), kept {h['keepDays']}.</p>
<table><tr><th>Market</th><th>What</th><th>Last</th><th>Messages</th><th>State</th></tr>{rows}</table>
<h2>Gaps of the last 24 hours</h2><table><tr><th>Market</th><th>What</th><th>From</th><th>To</th><th>Why</th></tr>{gaps}</table>"""


def make_server(recorder: Recorder, token: str, host: str, port: int, origin: str = "") -> ThreadingHTTPServer:
    if len(token) < MIN_TOKEN:
        raise ValueError(f"The token must have at least {MIN_TOKEN} characters.")

    copies, writing = recorder.store.root / "sync", threading.Lock()

    class Handler(BaseHTTPRequestHandler):
        def log_message(self, *args) -> None:   # no request lines in the log
            pass

        def _allowed(self) -> bool:
            kind, _, value = self.headers.get("Authorization", "").partition(" ")
            if kind == "Basic":
                try:
                    value = base64.b64decode(value).decode().partition(":")[2]
                except ValueError:
                    return False
            elif kind != "Bearer":
                return False
            return hmac.compare_digest(value.encode(), token.encode())

        def _send(self, status: int, body: str, kind: str = "application/json", extra: tuple = ()) -> None:
            data = body.encode()
            self.send_response(status)
            for name, value in (("Content-Type", f"{kind}; charset=utf-8"), ("Content-Length", str(len(data))), ("Cache-Control", "no-store"),
                                ("X-Content-Type-Options", "nosniff"), *extra):
                self.send_header(name, value)
            if origin:
                self.send_header("Access-Control-Allow-Origin", origin)
                self.send_header("Vary", "Origin")
            self.end_headers()
            self.wfile.write(data)

        def do_OPTIONS(self) -> None:
            self._send(204, "", extra=(("Access-Control-Allow-Headers", "Authorization, Content-Type"), ("Access-Control-Allow-Methods", "GET, PUT"),
                                       ("Access-Control-Allow-Private-Network", "true")))

        def do_PUT(self) -> None:
            url = urlsplit(self.path)
            try:
                size = int(self.headers.get("Content-Length", "0"))
                base = int(parse_qs(url.query)["base"][0])
                if not 0 < size <= MAX_COPY:
                    raise ValueError
                body = self.rfile.read(size)          # read before any answer, or the sender sees a broken connection
                if not self._allowed():
                    self._send(401, '{"error":"token needed"}')
                elif url.path != "/sync":
                    self._send(404, '{"error":"not found"}')
                else:
                    with writing:
                        done, rev = keep_copy(copies, base, body.decode("utf-8"))
                    self._send(200 if done else 409, json.dumps({"rev": rev}))
            except (KeyError, ValueError, OverflowError):
                self._send(400, '{"error":"bad request"}')

        def do_GET(self) -> None:
            if not self._allowed():
                self._send(401, '{"error":"token needed"}', extra=(("WWW-Authenticate", 'Basic realm="OBRIUM recorder"'),))
                return
            url = urlsplit(self.path)
            query = {k: v[0] for k, v in parse_qs(url.query).items()}
            try:
                if url.path in ("/", "/health"):
                    self._send(200, page(recorder), "text/html")
                elif url.path == "/health.json":
                    self._send(200, json.dumps(health(recorder)))
                elif url.path == "/sync":
                    rev, blob = latest_copy(copies)
                    self._send(200, json.dumps({"rev": rev, "blob": blob}))
                elif url.path == "/gaps":
                    self._send(200, json.dumps(recorder.store.gaps(int(query.get("from", 0)), int(query.get("to", now_ms())))))
                elif url.path == "/history":
                    kind, symbol = query["kind"], query["symbol"]
                    if kind not in KINDS or not symbol.isalnum():
                        raise ValueError
                    limit = min(MAX_ROWS, max(1, int(query.get("limit", MAX_ROWS))))
                    rows = recorder.store.read(kind, symbol.upper(), int(query["from"]), int(query["to"]), limit + 1)
                    self._send(200, json.dumps({"rows": rows[:limit], "more": len(rows) > limit}, separators=(",", ":")))
                else:
                    self._send(404, '{"error":"not found"}')
            except (KeyError, ValueError, OverflowError):
                self._send(400, '{"error":"bad request"}')

    return ThreadingHTTPServer((host, port), Handler)
