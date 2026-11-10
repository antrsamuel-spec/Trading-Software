#!/usr/bin/env python3
"""One command to set up and start the platform.

    python run.py              install if needed, start the server, open the browser
    python run.py --no-browser same, without opening a browser
    python run.py test         run the test suite

Standard library only, because it has to work before anything is installed.
"""
from __future__ import annotations

import argparse
import hashlib
import os
import socket
import subprocess
import sys
import threading
import time
import urllib.error
import urllib.request
import venv
import webbrowser
from pathlib import Path

ROOT = Path(__file__).resolve().parent
REQUIREMENTS = ROOT / "requirements.txt"
DATABENTO_REQUIREMENTS = ROOT / "requirements-databento.txt"
HOST = "127.0.0.1"


class EnvironmentInUse(Exception):
    """The virtual environment must be rebuilt but another process holds its files."""


def data_home() -> Path:
    # Mirrors tradinglab.settings.data_home, which cannot be imported yet.
    if os.environ.get("TRADING_HOME"):
        return Path(os.environ["TRADING_HOME"])
    if os.environ.get("LOCALAPPDATA"):
        return Path(os.environ["LOCALAPPDATA"]) / "TradingSoftware"
    return Path.home() / ".local" / "share" / "TradingSoftware"


def venv_python(env_dir: Path) -> Path:
    return env_dir / ("Scripts/python.exe" if os.name == "nt" else "bin/python")


def ensure_environment() -> Path:
    """Create the virtual environment and install pinned packages when they changed."""
    if sys.version_info[:2] != (3, 11):
        print(f"WARNING: built and tested on Python 3.11; you are running {sys.version.split()[0]}.")

    env_dir = data_home() / "venv"
    python = venv_python(env_dir)
    files = [REQUIREMENTS]
    if os.environ.get("DATABENTO_API_KEY"):
        files.append(DATABENTO_REQUIREMENTS)
    digest = hashlib.sha256(b"".join(path.read_bytes() for path in files)).hexdigest()

    stamp = env_dir / ".requirements.sha256"
    if not python.exists() or not stamp.exists() or stamp.read_text().strip() != digest:
        # Rebuilt from empty whenever the pins change, so packages that were
        # removed from the pins cannot linger and change behaviour (D-013).
        print(f"Creating a clean virtual environment in {env_dir} ...")
        try:
            venv.EnvBuilder(with_pip=True, clear=True).create(env_dir)
        except PermissionError as exc:
            raise EnvironmentInUse(
                "The pinned packages changed, so the environment must be rebuilt, but another "
                f"program is using it ({exc.filename}). Stop any running copy of the app "
                "(Ctrl+C in its terminal) and run this command again."
            ) from None
        print("Installing pinned dependencies (a few minutes, only when the pins change) ...")
        command = [str(python), "-m", "pip", "install", "--quiet", "--disable-pip-version-check"]
        for path in files:
            command += ["-r", str(path)]
        subprocess.run(command, check=True)
        stamp.write_text(digest)
    return python


def child_environment() -> dict[str, str]:
    env = dict(os.environ)
    env["PYTHONPATH"] = str(ROOT / "src")
    # Keeps __pycache__ folders out of the OneDrive-synced vault.
    env["PYTHONPYCACHEPREFIX"] = str(data_home() / "pycache")
    return env


def port_in_use(port: int) -> bool:
    with socket.socket(socket.AF_INET, socket.SOCK_STREAM) as probe:
        probe.settimeout(0.5)
        return probe.connect_ex((HOST, port)) == 0


def open_browser_when_ready(url: str) -> None:
    def wait_then_open() -> None:
        for _ in range(120):
            try:
                urllib.request.urlopen(f"{url}api/health", timeout=1).close()
                webbrowser.open(url)
                return
            except (urllib.error.URLError, OSError):
                time.sleep(0.5)

    threading.Thread(target=wait_then_open, daemon=True).start()


def main() -> int:
    parser = argparse.ArgumentParser(description="Set up and start the research platform.")
    parser.add_argument("command", nargs="?", choices=["serve", "test"], default="serve")
    parser.add_argument("--port", type=int, default=8000)
    parser.add_argument("--no-browser", action="store_true")
    args = parser.parse_args()

    try:
        python = ensure_environment()
    except subprocess.CalledProcessError as exc:
        print(f"ERROR: installing dependencies failed (exit code {exc.returncode}). Check the output above.")
        return 1
    except EnvironmentInUse as exc:
        print(f"ERROR: {exc}")
        return 1

    if args.command == "test":
        return subprocess.call([str(python), "-m", "pytest", "-q"], cwd=ROOT, env=child_environment())

    if port_in_use(args.port):
        print(f"ERROR: port {args.port} is already in use. Stop that program or run: python run.py --port 8010")
        return 1

    url = f"http://{HOST}:{args.port}/"
    print(f"Starting at {url}  (press Ctrl+C to stop)")
    if not args.no_browser:
        open_browser_when_ready(url)
    try:
        return subprocess.call(
            [str(python), "-m", "uvicorn", "--factory", "tradinglab.api.app:create_app",
             "--host", HOST, "--port", str(args.port), "--log-level", "warning"],
            cwd=ROOT, env=child_environment(),
        )
    except KeyboardInterrupt:
        return 0


if __name__ == "__main__":
    raise SystemExit(main())
