// Runs the Python test suite inside Pyodide, the Python the website's engine runs on (D-092).
// Same files as `python run.py test`, but under WebAssembly: no threads, sync XHR instead of sockets.
// Node built-ins only; Pyodide and its packages are downloaded once (hash-checked) into the data folder.
// Usage: node scripts/pyodide_tests.mjs [pytest args...]      e.g. node scripts/pyodide_tests.mjs -k timeframes
import { mkdirSync } from "node:fs";
import { dirname, join, resolve } from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";

import { ENGINE_PACKAGES, fetchPyodide } from "../frontend/scripts/fetch_pyodide.mjs";

const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), "..");
const HOME = process.env.TRADING_HOME || join(process.env.LOCALAPPDATA || join(process.env.HOME || ".", ".local"), "TradingSoftware");
const DIST = join(HOME, "pyodide-tests");
const TEST_PACKAGES = ["pytest", "tzdata", "python-dateutil", "pytz"];

const t0 = Date.now();
mkdirSync(DIST, { recursive: true });
await fetchPyodide(DIST, { extra: TEST_PACKAGES, quiet: true });
const { loadPyodide } = await import(pathToFileURL(join(DIST, "pyodide.mjs")).href);
const py = await loadPyodide({ indexURL: DIST + "/" });
await py.loadPackage([...ENGINE_PACKAGES, ...TEST_PACKAGES], { messageCallback: () => {} });
console.log(`Pyodide loaded in ${((Date.now() - t0) / 1000).toFixed(1)}s`);

py.FS.mkdirTree("/repo");
py.FS.mount(py.FS.filesystems.NODEFS, { root: ROOT }, "/repo");
py.FS.mkdirTree("/tmp/home");
const args = ["-q", "-p", "no:cacheprovider", ...process.argv.slice(2)];
const exit = await py.runPythonAsync(`
import os, sys
os.environ["TRADING_HOME"] = "/tmp/home"     # never the real cache
sys.dont_write_bytecode = True                # no __pycache__ in the vault
sys.path.insert(0, "/repo/src")
os.chdir("/repo")
import pytest
int(pytest.main(${JSON.stringify(args)}))
`);
console.log(`pytest exit ${exit} after ${((Date.now() - t0) / 1000).toFixed(1)}s`);
process.exit(Number(exit));
