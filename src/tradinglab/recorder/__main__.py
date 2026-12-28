"""Start the recorder:  python -m tradinglab.recorder   (settings from RECORDER_* variables, see docs/RECORDER.md)."""

from __future__ import annotations

import asyncio
import logging
import os
import secrets
import threading
from pathlib import Path

from .collect import Recorder
from .server import make_server
from .store import Store


def folder() -> Path:
    if os.environ.get("RECORDER_DIR"):
        return Path(os.environ["RECORDER_DIR"])
    base = os.environ.get("LOCALAPPDATA") or os.path.expanduser("~/.local/share")
    return Path(base) / "ObriumRecorder"


def token(root: Path) -> str:
    """From RECORDER_TOKEN, else made once and kept in a file beside the data. Never printed."""
    if os.environ.get("RECORDER_TOKEN"):
        return os.environ["RECORDER_TOKEN"]
    path = root / "token.txt"
    if not path.exists():
        path.write_text(secrets.token_urlsafe(32), encoding="utf-8")
        path.chmod(0o600)
    return path.read_text(encoding="utf-8").strip()


def main() -> None:
    logging.basicConfig(level=logging.INFO, format="%(asctime)s %(levelname)s %(message)s")
    root = folder()
    store = Store(root, keep_days=int(os.environ.get("RECORDER_KEEP_DAYS", "14")),
                  cap_bytes=int(float(os.environ.get("RECORDER_MAX_GB", "5")) * 1e9))
    recorder = Recorder(store, os.environ.get("RECORDER_SYMBOLS", "BTCUSDT,ETHUSDT,SOLUSDT").split(","))
    host, port = os.environ.get("RECORDER_HOST", "127.0.0.1"), int(os.environ.get("RECORDER_PORT", "8787"))
    server = make_server(recorder, token(root), host, port, origin=os.environ.get("RECORDER_ORIGIN", ""))
    threading.Thread(target=server.serve_forever, daemon=True).start()
    logging.getLogger("obrium.recorder").info("recording %s into %s; health page on http://%s:%s/health (password: the token, see %s)",
                                              ", ".join(recorder.symbols), root, host, port, root / "token.txt")
    try:
        asyncio.run(recorder.run())
    except KeyboardInterrupt:
        pass
    finally:
        recorder.save(2**62)
        server.shutdown()


if __name__ == "__main__":
    main()
