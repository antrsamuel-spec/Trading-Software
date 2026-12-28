// Prepares the in-browser engine (D-092) before every build and dev start:
//   public/engine/bundle.json  the Python source (src/tradinglab), config/* and example strategies
//   public/pyodide/            the pinned Pyodide runtime and packages, SHA-256 checked
// Engine source is read from ../ (the repository) or ./engine-src (run.py's build workspace).
// Pyodide files are kept in node_modules/.pyodide-cache so rebuilds do not download them again.
import { createHash } from "node:crypto";
import { cpSync, existsSync, mkdirSync, readdirSync, readFileSync, rmSync, statSync, writeFileSync } from "node:fs";
import { dirname, join, relative } from "node:path";
import { fileURLToPath } from "node:url";

import { fetchPyodide } from "./fetch_pyodide.mjs";
import { withImprint } from "./imprint.mjs";

const FRONTEND = join(dirname(fileURLToPath(import.meta.url)), "..");
const SOURCE = [join(FRONTEND, ".."), join(FRONTEND, "engine-src")].find((p) => existsSync(join(p, "src", "tradinglab", "browser.py")));
if (!SOURCE) {
  console.error("build_engine: engine source not found (expected ../src/tradinglab or ./engine-src/src/tradinglab).");
  process.exit(1);
}

function walk(dir, keep) {
  if (!existsSync(dir)) return [];
  return readdirSync(dir).flatMap((name) => {
    const path = join(dir, name);
    if (name === "__pycache__") return [];
    return statSync(path).isDirectory() ? walk(path, keep) : keep(name) ? [path] : [];
  });
}

const files = [
  ...walk(join(SOURCE, "src", "tradinglab"), (n) => n.endsWith(".py")),
  ...walk(join(SOURCE, "config"), (n) => /\.(toml|json)$/.test(n)),
  ...walk(join(SOURCE, "strategies"), (n) => n.endsWith(".json")),
].sort();
const bundle = {};
for (const path of files) bundle[relative(SOURCE, path).replace(/\\/g, "/")] = readFileSync(path, "utf8");
bundle["config/legal.toml"] = withImprint(bundle["config/legal.toml"], process.env);
const version = createHash("sha256").update(JSON.stringify(bundle)).digest("hex").slice(0, 16);
mkdirSync(join(FRONTEND, "public", "engine"), { recursive: true });
writeFileSync(join(FRONTEND, "public", "engine", "bundle.json"), JSON.stringify({ version, files: bundle }));

// The name's files (icon, web app manifest, social preview) belong at the root of the site.
cpSync(join(FRONTEND, "brand"), join(FRONTEND, "public"), { recursive: true });

const cache = join(FRONTEND, "node_modules", ".pyodide-cache");
await fetchPyodide(cache, { quiet: true });
const target = join(FRONTEND, "public", "pyodide");
rmSync(target, { recursive: true, force: true });
cpSync(cache, target, { recursive: true });
console.log(`Engine ${version}: ${files.length} files; Pyodide in public/pyodide`);
