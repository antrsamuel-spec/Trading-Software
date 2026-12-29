/** Runs the browser check (ui_check.mjs) as parts side by side, each in a browser of its own: about a third of the time. */
// Usage: node scripts/ui_check_parallel.mjs <app-url> <output-folder> [app-url-with-the-sign-in-stand-in] [parts, e.g. 0,2]
// The third address is a server started with SUPABASE_URL=http://127.0.0.1:8125; only part 0 uses it, for the sign-in checks.
import { spawn } from "node:child_process";
import { mkdirSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { resolve } from "node:path";
import { fileURLToPath } from "node:url";

const [app, out, signIn, only] = process.argv.slice(2);
if (!app || !out) { console.error("usage: node scripts/ui_check_parallel.mjs <url> <output-folder> [url-with-sign-in] [parts]"); process.exit(2); }
const lines = readFileSync(fileURLToPath(new URL("./ui_check.mjs", import.meta.url)), "utf-8").split(/\r?\n/);
const mark = (text) => lines.findIndex((l) => l.trim() === text);
const preamble = mark("// @preamble-end"), from = mark("// @helpers"), to = mark("// @helpers-end"), end = lines.findLastIndex((l) => l.startsWith("} catch (error) {"));
const cuts = [preamble, ...lines.flatMap((l, i) => (l.trim() === "// @part" ? [i] : [])), end];
const wanted = only ? only.split(",").map(Number) : cuts.slice(1).map((_, i) => i);

mkdirSync(out, { recursive: true });
const run = (n) => new Promise((done) => {
  const a = cuts[n], b = cuts[n + 1];
  const helpers = a <= from && from < b ? [] : lines.slice(from, to);
  const file = resolve(out, `part${n}.mjs`), folder = resolve(out, `part${n}`);
  writeFileSync(file, [...lines.slice(0, preamble), ...helpers, ...lines.slice(a, b), ...lines.slice(end)].join("\n"));
  rmSync(folder, { recursive: true, force: true });
  const env = { ...process.env };
  const useSignIn = n === 0 && signIn;
  if (!useSignIn) delete env.AUTH_MOCK; else env.AUTH_MOCK = env.AUTH_MOCK || "8125";
  const started = Date.now();
  let text = "";
  const child = spawn(process.execPath, [file, useSignIn ? signIn : app, folder], { env });
  child.stdout.on("data", (d) => { text += d; });
  child.stderr.on("data", (d) => { text += d; });
  child.on("close", (code) => {
    writeFileSync(resolve(out, `part${n}.log`), text);
    const results = text.split("\n").filter((l) => /^(PASS|FAIL) /.test(l));
    console.log(`part ${n}: ${results.filter((l) => l.startsWith("PASS")).length} pass, ${results.filter((l) => l.startsWith("FAIL")).length} fail, exit ${code}, ${Math.round((Date.now() - started) / 1000)} s`);
    done({ code, results });
  });
});

const all = await Promise.all(wanted.map(run));
for (const line of all.flatMap((r) => r.results).filter((l) => l.startsWith("FAIL"))) console.log(line.slice(0, 600));
process.exit(all.every((r) => r.code === 0 && !r.results.some((l) => l.startsWith("FAIL"))) ? 0 : 1);
