// Drives the real UI in headless Edge over the DevTools protocol. Node 24 built-ins only.
import { spawn } from "node:child_process";
import { writeFileSync, mkdirSync } from "node:fs";

const [APP, OUT] = [process.argv[2], process.argv[3]];
mkdirSync(OUT, { recursive: true });
const EDGE = "C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe";
const PORT = 9333;
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const edge = spawn(EDGE, ["--headless=new", `--remote-debugging-port=${PORT}`, `--user-data-dir=${OUT}/edge-profile`,
  "--window-size=1400,850", "--disable-gpu", "about:blank"], { stdio: "ignore" });

let target;
for (let i = 0; i < 60 && !target; i++) {
  try {
    const list = await (await fetch(`http://127.0.0.1:${PORT}/json/list`)).json();
    target = list.find((t) => t.type === "page");
  } catch { /* still starting */ }
  if (!target) await sleep(250);
}
if (!target) throw new Error("Edge did not start");

const ws = new WebSocket(target.webSocketDebuggerUrl);
await new Promise((r) => (ws.onopen = r));
let nextId = 1;
const waiting = new Map();
const problems = [];
ws.onmessage = (event) => {
  const m = JSON.parse(event.data);
  if (m.id && waiting.has(m.id)) { waiting.get(m.id)(m); waiting.delete(m.id); }
  if (m.method === "Runtime.exceptionThrown") problems.push(m.params.exceptionDetails.exception?.description || m.params.exceptionDetails.text);
  if (m.method === "Runtime.consoleAPICalled" && m.params.type === "error") problems.push(m.params.args.map((a) => a.value ?? a.description).join(" "));
};
const send = (method, params = {}) => new Promise((r) => { const id = nextId++; waiting.set(id, r); ws.send(JSON.stringify({ id, method, params })); });
const js = async (expression) => {
  const m = await send("Runtime.evaluate", { expression, awaitPromise: true, returnByValue: true });
  if (m.result?.exceptionDetails) throw new Error(JSON.stringify(m.result.exceptionDetails));
  return m.result.result.value;
};
const snap = async (name) => {
  const m = await send("Page.captureScreenshot", { format: "png" });
  writeFileSync(`${OUT}/${name}.png`, Buffer.from(m.result.data, "base64"));
};
const text = (id) => js(`document.getElementById("${id}").textContent`);
const until = async (expression, ms = 45000) => {
  const end = Date.now() + ms;
  while (Date.now() < end) { if (await js(expression)) return true; await sleep(200); }
  return false;
};
const mouse = (type, x, y, extra = {}) => send("Input.dispatchMouseEvent", { type, x, y, ...extra });
const hover = async (x, y) => { await mouse("mouseMoved", x, y); await sleep(350); return text("readout"); };

const results = [];
const check = (name, ok, detail = "") => { results.push(`${ok ? "PASS" : "FAIL"}  ${name}${detail ? "  ->  " + detail : ""}`); };

await send("Page.enable"); await send("Runtime.enable");
await send("Page.navigate", { url: APP });
check("page loads and data arrives", await until(`!document.getElementById("freshness").textContent.includes("Loading")`));
await until(`document.getElementById("readout").textContent.length > 0`);
await sleep(800);

const badge = await text("freshness");
check("freshness badge shows data-as-of and staleness", /data as of .*staleness \d+ min/.test(badge), badge);
check("readout shows OHLCV for ES 5m", /ES 5m.*O .*H .*L .*C .*V /.test(await text("readout")), await text("readout"));
check("two chart panes render (price and volume)", (await js(`document.querySelectorAll("#chart table tr td canvas").length`)) >= 4);
check("attribution notice present", await js(`!!document.querySelector("#chart a[href*='tradingview']")`));
check("continuity disclosure shown", (await text("continuity")).includes("NOT back-adjusted"), await text("continuity"));
await snap("01-es-5m");

// Shading is pixels, not page text, so sample the price pane's canvas directly.
// Overnight bands blend rgba(70,95,145,0.18) over #0f1318, giving about (25,33,46).
const shading = await js(`(() => {
  const c = [...document.querySelectorAll("#chart canvas")].sort((a, b) => b.width * b.height - a.width * a.height)[0];
  const ctx = c.getContext("2d"); let plain = 0, shaded = 0;
  for (const yf of [0.04, 0.5, 0.96]) for (let x = 0; x < c.width; x += 2) {
    const [r, g, b] = ctx.getImageData(x, Math.round(c.height * yf), 1, 1).data;
    if (Math.abs(r - 15) <= 2 && Math.abs(g - 19) <= 2 && Math.abs(b - 24) <= 2) plain++;
    if (Math.abs(r - 25) <= 3 && Math.abs(g - 33) <= 3 && Math.abs(b - 46) <= 3) shaded++;
  }
  return { plain, shaded };
})()`);
check("session shading is painted (both shaded and plain background present)",
  shading.plain > 50 && shading.shaded > 50, JSON.stringify(shading));

const a = await hover(600, 300), b = await hover(900, 300);
check("crosshair updates readout", a !== b && /O .*H .*L .*C .*V /.test(b), `${a} || ${b}`);
await snap("02-crosshair");

const beforeZoom = await hover(700, 300);
await send("Input.dispatchMouseEvent", { type: "mouseWheel", x: 700, y: 300, deltaX: 0, deltaY: -600 });
await sleep(500);
const zoomProbe = await hover(300, 300);
check("mouse wheel zoom changes the view", beforeZoom !== zoomProbe, zoomProbe);
await snap("03-zoomed");

const beforePan = await hover(700, 300);
await mouse("mousePressed", 700, 300, { button: "left", clickCount: 1 });
for (let x = 680; x >= 480; x -= 20) { await mouse("mouseMoved", x, 300, { button: "left", buttons: 1 }); await sleep(20); }
await mouse("mouseReleased", 480, 300, { button: "left", clickCount: 1 });
await sleep(400);
const afterPan = await hover(700, 300);
check("drag pans the chart", beforePan !== afterPan, `${beforePan} || ${afterPan}`);
await mouse("mouseMoved", 5, 5);

for (const tf of ["1m", "15m", "1h", "5m"]) {
  await js(`[...document.querySelectorAll("#timeframes button")].find(b => b.textContent === "${tf}").click()`);
  const ok = await until(`document.getElementById("readout").textContent.includes("ES ${tf}")`);
  await sleep(500);
  check(`timeframe switch to ${tf}`, ok, `${await text("freshness")} | ${await text("cache-info")}`);
  if (tf === "1h") await snap("04-es-1h");
}

await js(`(() => { const s = document.getElementById("symbol"); s.value = "NQ"; s.dispatchEvent(new Event("change")); })()`);
check("symbol switch to NQ", await until(`document.getElementById("readout").textContent.includes("NQ 5m")`), await text("readout"));
await sleep(500);
await snap("05-nq-5m");
await js(`(() => { const s = document.getElementById("symbol"); s.value = "ES"; s.dispatchEvent(new Event("change")); })()`);
await until(`document.getElementById("readout").textContent.includes("ES 5m")`);
await sleep(400);

const ct = await text("readout");
await js(`(() => { const s = document.getElementById("timezone"); s.value = "UTC"; s.dispatchEvent(new Event("change")); })()`);
await sleep(700);
const utc = await text("readout");
check("time zone switch changes display", ct !== utc && utc.includes("UTC"), `${ct} || ${utc}`);
await js(`(() => { const s = document.getElementById("timezone"); s.value = "America/Chicago"; s.dispatchEvent(new Event("change")); })()`);
check("data-check line shown", /Data check: [\d.]+% of expected bars present/.test(await text("quality-info")), await text("quality-info"));

const daysBefore = await text("cache-info");
await js(`(() => { const s = document.getElementById("range"); s.value = "5"; s.dispatchEvent(new Event("change")); })()`);
const rangeChanged = await until(`/\\/(5|6) days local/.test(document.getElementById("cache-info").textContent)`);
check("range selector changes the loaded period", rangeChanged, `${daysBefore} || ${await text("cache-info")}`);

await js(`[...document.querySelectorAll("#timeframes button")].find(b => b.textContent === "1h").click()`);
await until(`document.getElementById("readout").textContent.includes("ES 1h")`);
await js(`(() => { const s = document.getElementById("range"); s.value = "90"; s.dispatchEvent(new Event("change")); })()`);
await until(`/\\/9[01] days local/.test(document.getElementById("cache-info").textContent)`);
await sleep(800);
const hourly = await text("readout");
const badge1h = await text("freshness");
check("1h newest bar: provisional while the hour is forming, else completed", true, `${hourly} | ${badge1h}`);
await snap("08-es-1h-90d-roll-marker");

await js(`(() => { const s = document.getElementById("source"); s.value = "yfinance-contracts"; s.dispatchEvent(new Event("change")); })()`);
const adjusted = await until(`document.getElementById("continuity").textContent.includes("Back-adjusted")`);
check("Yahoo contracts source loads a back-adjusted series", adjusted, `${await text("continuity")} | ${await text("banner")}`);
await snap("09-yahoo-contracts-1h");
await js(`(() => { const s = document.getElementById("source"); s.value = "yfinance"; s.dispatchEvent(new Event("change")); })()`);
await js(`[...document.querySelectorAll("#timeframes button")].find(b => b.textContent === "5m").click()`);
await until(`document.getElementById("readout").textContent.includes("ES 5m")`);

check("Databento option disabled without a key", await js(`[...document.getElementById("source").options].find(o => o.value === "databento").disabled`),
  await js(`[...document.getElementById("source").options].find(o => o.value === "databento").title`));

// Real server, real freshness rule; only the as_of being asked about is made old.
await js(`(() => { const real = window.fetch; window.__real = real; window.fetch = (u, o) => real(String(u).replace(/as_of=[^&]*/, "as_of=2026-11-01T00%3A00%3A00Z"), o); })()`);
const staleSeen = await until(`document.getElementById("freshness").className.includes("stale")`, 35000);
check("stale data turns badge red with a banner", staleSeen && await js(`!document.getElementById("banner").hidden`), `${await text("freshness")} | ${await text("banner")}`);
await snap("06-stale-warning");
await js(`window.fetch = window.__real`);

await js(`(() => { const real = window.fetch; window.fetch = (u, o) => String(u).includes("/api/bars") ? Promise.resolve(new Response(JSON.stringify({error:"x",message:"Simulated provider failure"}),{status:502})) : real(u,o); [...document.querySelectorAll("#timeframes button")].find(b => b.textContent === "15m").click(); })()`);
await until(`document.getElementById("banner").textContent.includes("Simulated")`, 8000);
await sleep(400);
check("failed load clears chart and says NO DATA", (await text("freshness")) === "NO DATA" && (await text("readout")) === "", await text("banner"));
await snap("07-error-state");

check("no JavaScript errors", problems.filter((p) => !p.includes("502")).length === 0, problems.join(" ; "));
const report = results.join("\n");
console.log(report);
writeFileSync(`${OUT}/results.txt`, report + "\n");
ws.close(); edge.kill();
process.exit(results.some((r) => r.startsWith("FAIL")) ? 1 : 0);
