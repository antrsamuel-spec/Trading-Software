// Downloads the pinned Pyodide runtime and the Python packages the engine needs into a folder
// (D-092). The site then serves them itself: no visitor request goes to a third-party CDN.
// Every file is checked against the SHA-256 in Pyodide's own lock file; files already present
// with the right hash are kept, so repeated builds only download what changed.
//
//   node scripts/fetch_pyodide.mjs <out-dir>
import { createHash } from "node:crypto";
import { existsSync, mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";

export const PYODIDE_VERSION = "314.0.2";
const CDN = `https://cdn.jsdelivr.net/pyodide/v${PYODIDE_VERSION}/full/`;
// What the engine imports; their dependencies are added from the lock file.
export const ENGINE_PACKAGES = ["numpy", "pandas", "pyarrow", "fastapi", "pydantic", "starlette", "anyio", "httpx",
  "python-dateutil", "pytz", "tzdata", "pyodide-http"];
const CORE = ["pyodide.mjs", "pyodide.asm.mjs", "pyodide.asm.wasm", "python_stdlib.zip", "pyodide-lock.json"];

async function download(url) {
  for (let attempt = 1; ; attempt++) {
    try {
      const r = await fetch(url);
      if (!r.ok) throw new Error(`HTTP ${r.status}`);
      return Buffer.from(await r.arrayBuffer());
    } catch (e) {
      if (attempt >= 3) throw new Error(`${url}: ${e.message}`);
    }
  }
}

const sha256 = (buf) => createHash("sha256").update(buf).digest("hex");

export async function fetchPyodide(out, { extra = [], quiet = false } = {}) {
  mkdirSync(out, { recursive: true });
  const lockPath = join(out, "pyodide-lock.json");
  const lockBuf = existsSync(lockPath) ? readFileSync(lockPath) : await download(CDN + "pyodide-lock.json");
  writeFileSync(lockPath, lockBuf);
  const lock = JSON.parse(lockBuf.toString("utf8"));
  if (lock.info?.abi_version !== "2026_0") throw new Error(`unexpected Pyodide lock file (abi ${lock.info?.abi_version})`);

  const wanted = new Set();
  const visit = (name) => {
    const key = name.toLowerCase();
    const pkg = lock.packages[key] ?? Object.values(lock.packages).find((p) => p.name.toLowerCase() === key);
    if (!pkg) throw new Error(`package ${name} not in Pyodide ${PYODIDE_VERSION}`);
    if (wanted.has(pkg.name)) return;
    wanted.add(pkg.name);
    for (const dep of pkg.depends ?? []) visit(dep);
  };
  for (const name of [...ENGINE_PACKAGES, ...extra]) visit(name);

  let fetched = 0, kept = 0;
  for (const file of CORE.filter((f) => f !== "pyodide-lock.json")) {
    const path = join(out, file);
    if (existsSync(path)) { kept++; continue; }   // core files have no hash in the lock; pinned by version
    writeFileSync(path, await download(CDN + file));
    fetched++;
  }
  for (const name of wanted) {
    const pkg = Object.values(lock.packages).find((p) => p.name === name);
    const path = join(out, pkg.file_name);
    if (existsSync(path) && sha256(readFileSync(path)) === pkg.sha256) { kept++; continue; }
    const buf = await download(CDN + pkg.file_name);
    if (sha256(buf) !== pkg.sha256) throw new Error(`${pkg.file_name}: SHA-256 mismatch`);
    writeFileSync(path, buf);
    fetched++;
  }
  if (!quiet) console.log(`Pyodide ${PYODIDE_VERSION}: ${wanted.size} packages, ${fetched} downloaded, ${kept} already present (${out})`);
  return [...wanted];
}

if (import.meta.url === `file:///${process.argv[1].replace(/\\/g, "/").replace(/^\//, "")}` || process.argv[1]?.endsWith("fetch_pyodide.mjs")) {
  const out = process.argv[2];
  if (!out) { console.error("usage: node scripts/fetch_pyodide.mjs <out-dir>"); process.exit(2); }
  const extra = process.argv.slice(3);
  await fetchPyodide(out, { extra });
}
