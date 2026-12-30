#!/usr/bin/env python3
"""One command to set up and start the platform.

    python run.py              install if needed, build the web interface, start, open the browser
    python run.py --no-browser same, without opening a browser
    python run.py test         run the Python tests, then the TypeScript check and frontend tests

Standard library only, because it has to work before anything is installed.
The Python environment, the npm packages and the built web interface all live
in %LOCALAPPDATA%\\TradingSoftware (or TRADING_HOME), outside the OneDrive vault.
"""
from __future__ import annotations

import argparse
import hashlib
import os
import re
import shutil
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
FRONTEND = ROOT / "frontend"
FRONTEND_SKIP = {"node_modules", "dist", "engine-src", "public"}
# public/ only holds files generated in the workspace by scripts/build_engine.mjs (D-092); never copy a stray one
MIN_NODE = (20, 19)
HOST = "127.0.0.1"


class EnvironmentInUse(Exception):
    """The virtual environment must be rebuilt but another process holds its files."""


class FrontendError(Exception):
    """The web interface could not be built; the message says why."""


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
        # removed from the pins cannot linger and change behaviour (D-025).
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


# ---- web interface (React + TypeScript), built outside the vault (D-028) ---------
def _frontend_files() -> list[Path]:
    return sorted(p for p in FRONTEND.rglob("*")
                  if p.is_file() and not FRONTEND_SKIP.intersection(p.relative_to(FRONTEND).parts))


# The engine that runs in the browser (D-092): copied into the workspace as engine-src/.
ENGINE_DIRS = ("src/tradinglab", "config", "strategies")


def _engine_files() -> list[Path]:
    return sorted(p for d in ENGINE_DIRS for p in (ROOT / d).rglob("*")
                  if p.is_file() and "__pycache__" not in p.parts and p.suffix in (".py", ".toml", ".json"))


def _digest(paths: list[Path], base: Path) -> str:
    digest = hashlib.sha256()
    for path in paths:
        digest.update(path.relative_to(base).as_posix().encode())
        digest.update(path.read_bytes())
    return digest.hexdigest()


def _npm() -> str:
    npm = shutil.which("npm")
    node = shutil.which("node")
    if not npm or not node:
        raise FrontendError("Node.js is not installed. Install Node.js 22 LTS from nodejs.org, then run again.")
    version = subprocess.run([node, "--version"], capture_output=True, text=True).stdout.strip().lstrip("v")
    major, minor = (int(x) for x in version.split(".")[:2])
    if (major, minor) < MIN_NODE or (major == 21):
        raise FrontendError(f"Node.js {version} is too old for Vite 8. Install Node.js 22 LTS from nodejs.org.")
    return npm


def prepare_frontend_workspace() -> tuple[str, Path]:
    """Copy frontend/ to the build workspace and install npm packages if the lock changed."""
    npm = _npm()
    work = data_home() / "frontend-build"
    work.mkdir(parents=True, exist_ok=True)
    for entry in work.iterdir():
        if entry.name == "node_modules":
            continue
        shutil.rmtree(entry) if entry.is_dir() else entry.unlink()
    for path in _frontend_files():
        target = work / path.relative_to(FRONTEND)
        target.parent.mkdir(parents=True, exist_ok=True)
        shutil.copyfile(path, target)
    for path in _engine_files():
        target = work / "engine-src" / path.relative_to(ROOT)
        target.parent.mkdir(parents=True, exist_ok=True)
        shutil.copyfile(path, target)

    lock_digest = hashlib.sha256((FRONTEND / "package-lock.json").read_bytes()).hexdigest()
    lock_stamp = work / "node_modules" / ".lock.sha256"
    if not lock_stamp.exists() or lock_stamp.read_text().strip() != lock_digest:
        print("Installing pinned frontend packages (first run, or after the lock file changes) ...")
        subprocess.run([npm, "ci", "--no-audit", "--no-fund"], cwd=work, check=True)
        lock_stamp.write_text(lock_digest)
    return npm, work


def account_settings() -> dict[str, str]:
    """Where people sign in (D-138) and the imprint (D-159), from the environment or .env. The secret key is never passed on."""
    out, names = {}, ("OBRIUM_EDITION", "SUPABASE_URL", "SUPABASE_PUBLISHABLE_KEY", "IMPRINT_NAME", "IMPRINT_ADDRESS", "IMPRINT_EMAIL", "IMPRINT_COUNTRY", "IMPRINT_RESPONSIBLE")
    if (ROOT / ".env").exists():
        for line in (ROOT / ".env").read_text(encoding="utf-8").splitlines():
            name, _, value = line.partition("=")
            if name.strip() in names:
                out[name.strip()] = value.strip().strip("\"'")
    out.update({n: os.environ[n] for n in names if n in os.environ})
    if out.get("SUPABASE_URL"):  # the Data API address ends in /rest/v1/; sign-in needs only the project address
        out["SUPABASE_URL"] = re.sub(r"/(rest|auth)/v1/?$", "", out["SUPABASE_URL"].rstrip("/")).rstrip("/")
    return out


def build_frontend() -> Path:
    """Build the web interface if its source changed. Returns the folder to serve."""
    dist = data_home() / "web-dist"
    source_digest = _digest(_frontend_files(), FRONTEND) + _digest(_engine_files(), ROOT)
    account = account_settings()
    source_digest += hashlib.sha256(repr(sorted(account.items())).encode()).hexdigest()
    stamp = dist / ".source.sha256"
    if (dist / "index.html").exists() and stamp.exists() and stamp.read_text().strip() == source_digest:
        return dist
    npm, work = prepare_frontend_workspace()
    print("Building the web interface ...")
    try:
        subprocess.run([npm, "run", "build", "--", "--outDir", str(dist), "--emptyOutDir"], cwd=work, check=True, env={**os.environ, **account})
    except subprocess.CalledProcessError:
        shutil.rmtree(dist, ignore_errors=True)  # never serve an outdated build as if it were current
        raise FrontendError("Building the web interface failed; the errors are printed above.") from None
    stamp.write_text(source_digest)
    return dist


def child_environment(web_dist: Path | None = None) -> dict[str, str]:
    env = dict(os.environ)
    env["PYTHONPATH"] = str(ROOT / "src")
    # Keeps __pycache__ folders out of the OneDrive-synced vault.
    env["PYTHONPYCACHEPREFIX"] = str(data_home() / "pycache")
    settings = account_settings()
    env["SUPABASE_URL"] = settings.get("SUPABASE_URL", "")
    env.update({k: v for k, v in settings.items() if k.startswith("IMPRINT_")})
    env["TRADING_WEB_DIST"] = str(web_dist or (data_home() / "web-dist-missing"))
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


def run_tests(python: Path) -> int:
    print("== Python tests")
    code = subprocess.call([str(python), "-m", "pytest", "-q"], cwd=ROOT, env=child_environment())
    print("== TypeScript check and frontend tests")
    try:
        npm, work = prepare_frontend_workspace()
    except FrontendError as exc:
        print(f"SKIPPED: {exc}")
        return code or 1
    code = code or subprocess.call([npm, "run", "typecheck"], cwd=work)
    code = code or subprocess.call([npm, "test"], cwd=work)
    print("== Academy notes match the lessons (D-090)")
    code = code or subprocess.call([shutil.which("node") or "node", str(ROOT / "scripts" / "academy_notes.ts"), "--check"], cwd=ROOT)
    print("== Legal texts and licence list are up to date (D-091)")
    code = code or subprocess.call([shutil.which("node") or "node", str(ROOT / "scripts" / "legal_texts.ts"), "--check"], cwd=ROOT)
    code = code or subprocess.call([str(python), str(ROOT / "scripts" / "licenses.py"), "--check"], cwd=ROOT)
    print("== Every file is in the file catalogue (D-129)")
    code = code or subprocess.call([str(python), str(ROOT / "scripts" / "file_list.py"), "--check"], cwd=ROOT)
    return code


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
        return run_tests(python)

    if port_in_use(args.port):
        print(f"ERROR: port {args.port} is already in use. Stop that program or run: python run.py --port 8010")
        return 1

    web_dist = None
    try:
        web_dist = build_frontend()
    except (FrontendError, subprocess.CalledProcessError) as exc:
        print(f"WARNING: {exc}\nThe API will run; the page will explain what is missing.")

    url = f"http://{HOST}:{args.port}/"
    print(f"Starting at {url}  (press Ctrl+C to stop)")
    if not args.no_browser:
        open_browser_when_ready(url)
    try:
        return subprocess.call(
            [str(python), "-m", "uvicorn", "--factory", "tradinglab.api.app:create_app",
             "--host", HOST, "--port", str(args.port), "--log-level", "warning"],
            cwd=ROOT, env=child_environment(web_dist),
        )
    except KeyboardInterrupt:
        return 0


if __name__ == "__main__":
    raise SystemExit(main())
