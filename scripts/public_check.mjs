// Checks the app as a PUBLIC VISITOR sees it (D-091), then signs in as the owner.
// The browser reaches the local app under a foreign host name, exactly like Tailscale Funnel
// (loopback connection, public Host header), so the server must treat it as a visitor.
// Usage: node scripts/public_check.mjs <port> <output-folder> <owner-access-code>
import { spawn } from "node:child_process";
import { mkdirSync, writeFileSync } from "node:fs";

const [PORT_APP, OUT, CODE] = [process.argv[2], process.argv[3], process.argv[4]];
if (!PORT_APP || !OUT || !CODE) { console.error("usage: node scripts/public_check.mjs <port> <output-folder> <owner-access-code>"); process.exit(2); }
mkdirSync(OUT, { recursive: true });
const BROWSER = process.env.BROWSER || "C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe";
const PORT = 9400 + Math.floor(Math.random() * 400);
const APP = `http://public.test:${PORT_APP}/`;
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const browser = spawn(BROWSER, ["--headless=new", `--remote-debugging-port=${PORT}`, `--user-data-dir=${OUT}/profile`, "--window-size=1440,900",
  "--disable-gpu", "--host-resolver-rules=MAP public.test 127.0.0.1", "about:blank"], { stdio: "ignore" });
let target;
for (let i = 0; i < 80 && !target; i++) {
  try { target = (await (await fetch(`http://127.0.0.1:${PORT}/json/list`)).json()).find((t) => t.type === "page"); } catch { /* starting */ }
  if (!target) await sleep(250);
}
if (!target) throw new Error("browser did not start");
const ws = new WebSocket(target.webSocketDebuggerUrl);
await new Promise((r) => (ws.onopen = r));
let nextId = 1;
const waiting = new Map();
const problems = [];
ws.onmessage = (event) => {
  const m = JSON.parse(event.data);
  if (m.id && waiting.has(m.id)) { waiting.get(m.id)(m); waiting.delete(m.id); }
  if (m.method === "Runtime.exceptionThrown") problems.push(m.params.exceptionDetails.exception?.description || m.params.exceptionDetails.text);
};
const send = (method, params = {}) => new Promise((r) => { const id = nextId++; waiting.set(id, r); ws.send(JSON.stringify({ id, method, params })); });
const js = async (expression) => (await send("Runtime.evaluate", { expression, awaitPromise: true, returnByValue: true })).result.result.value;
const text = (id) => js(`(document.getElementById(${JSON.stringify(id)}) || {}).textContent || ""`);
const click = (id) => js(`(() => { const el = document.getElementById(${JSON.stringify(id)}); if (el) el.click(); return !!el; })()`);
const until = async (expr, ms = 30000) => { const end = Date.now() + ms; while (Date.now() < end) { if (await js(expr)) return true; await sleep(250); } return false; };
const snap = async (name) => writeFileSync(`${OUT}/${name}.png`, Buffer.from((await send("Page.captureScreenshot", { format: "png" })).result.data, "base64"));
const setValue = (id, value) => js(`(() => {
  const el = document.getElementById(${JSON.stringify(id)});
  Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, "value").set.call(el, ${JSON.stringify(value)});
  el.dispatchEvent(new Event("input", { bubbles: true }));
})()`);
const results = [];
const check = (name, ok, detail = "") => results.push(`${ok ? "PASS" : "FAIL"}  ${name}${detail ? "  ->  " + detail : ""}`);

try {
  await send("Page.enable"); await send("Runtime.enable");
  await send("Page.navigate", { url: APP });
  check("visitor sees the first-visit notice", await until(`!!document.getElementById("first-visit")`, 30000));
  await snap("p1-first-visit");
  await click("first-visit-ok");
  check("visitor sees the public-view banner", await until(`!!document.getElementById("public-banner")`, 15000), await text("public-banner"));
  check("visitor lands in the Academy (no market data is public)", await until(`document.getElementById("tab-academy")?.getAttribute("aria-selected") === "true"`, 10000));
  await click("tab-chart");
  check("chart refuses Yahoo data with an explanation", await until(`(document.getElementById("banner")?.textContent || "").includes("licensed for the site owner's personal use")`, 30000),
    await text("banner"));
  await snap("p2-visitor-chart");
  await click("tab-legal");
  await click("lg-doc-owner");
  await until(`(document.getElementById("lg-whoami")?.textContent || "").includes("visitor")`, 10000);
  check("server sees a public visitor because of the public address", (await text("lg-whoami")) === "a public visitor"
    && (await text("lg-owner")).includes("public.test"), await text("lg-owner"));
  await click("lg-doc-imprint");
  check("visitors do not see the owner's reminder", !(await js(`!!document.getElementById("lg-reminder")`)));
  await click("lg-doc-owner");
  await sleep(200);
  await setValue("lg-code", "not-the-right-code-123");
  await click("lg-signin");
  check("a wrong code is rejected", await until(`(document.getElementById("lg-msg")?.textContent || "").includes("not correct")`, 10000), await text("lg-msg"));
  await setValue("lg-code", CODE);
  await click("lg-signin");
  check("the owner code signs in", await until(`(document.getElementById("lg-whoami")?.textContent || "").includes("the owner, on the public site")`, 10000),
    await text("lg-whoami"));
  check("public-view banner disappears for the owner", !(await js(`!!document.getElementById("public-banner")`)));
  await snap("p3-owner-signed-in");
  await click("tab-chart");
  await send("Page.reload");
  check("after signing in, Yahoo data loads on the public address", await until(`(document.getElementById("freshness")?.textContent || "").match(/FRESH|STALE/)`, 60000),
    await text("freshness"));
  await snap("p4-owner-chart");
  await click("tab-legal");
  await click("lg-doc-owner");
  await sleep(300);
  await click("lg-signout");
  check("signing out returns to the public view", await until(`!!document.getElementById("public-banner")`, 10000));
} catch (error) {
  check("checker ran to the end", false, error.message);
}
check("no JavaScript errors", problems.length === 0, problems.join(" ; "));
const report = results.join("\n");
console.log(report);
writeFileSync(`${OUT}/results.txt`, report + "\n");
ws.close(); browser.kill();
process.exit(results.some((r) => r.startsWith("FAIL")) ? 1 : 0);
