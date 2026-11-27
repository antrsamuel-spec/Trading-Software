// Drives the real web interface in headless Edge (or Chrome) over the DevTools protocol.
// Node built-ins only. Usage: node scripts/ui_check.mjs http://127.0.0.1:8000/ <output-folder>
// Set BROWSER to another Chromium-based browser executable if Edge is elsewhere.
import { spawn } from "node:child_process";
import { mkdirSync, writeFileSync } from "node:fs";

const [APP, OUT] = [process.argv[2], process.argv[3]];
if (!APP || !OUT) { console.error("usage: node scripts/ui_check.mjs <url> <output-folder>"); process.exit(2); }
mkdirSync(OUT, { recursive: true });
const BROWSER = process.env.BROWSER || "C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe";
const PORT = 9333 + Math.floor(Math.random() * 500);
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const browser = spawn(BROWSER, ["--headless=new", `--remote-debugging-port=${PORT}`, `--user-data-dir=${OUT}/profile`,
  "--window-size=1400,900", "--disable-gpu", "about:blank"], { stdio: "ignore" });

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
  // Browser-generated errors (blocked scripts, failed loads) arrive here, not as exceptions.
  if (m.method === "Log.entryAdded" && m.params.entry.level === "error") problems.push(`${m.params.entry.text} ${m.params.entry.url || ""}`);
  if (m.method === "Runtime.consoleAPICalled" && m.params.type === "error") problems.push(m.params.args.map((a) => a.value ?? a.description).join(" "));
};
const send = (method, params = {}) => new Promise((r) => { const id = nextId++; waiting.set(id, r); ws.send(JSON.stringify({ id, method, params })); });
const js = async (expression) => {
  const m = await send("Runtime.evaluate", { expression, awaitPromise: true, returnByValue: true });
  if (m.error) throw new Error(`browser refused ${expression.slice(0, 80)}: ${m.error.message}`);
  if (m.result?.exceptionDetails) throw new Error(JSON.stringify(m.result.exceptionDetails).slice(0, 400));
  return m.result.result.value;
};
const snap = async (name) => {
  const m = await send("Page.captureScreenshot", { format: "png" });
  writeFileSync(`${OUT}/${name}.png`, Buffer.from(m.result.data, "base64"));
};
const text = (id) => js(`(document.getElementById(${JSON.stringify(id)}) || {}).textContent || ""`);
const until = async (expression, ms = 60000) => {
  const end = Date.now() + ms;
  while (Date.now() < end) { if (await js(expression)) return true; await sleep(200); }
  return false;
};
const mouse = (type, x, y, extra = {}) => send("Input.dispatchMouseEvent", { type, x, y, ...extra });
const hover = async (x, y) => { await mouse("mouseMoved", x, y); await sleep(350); return text("readout"); };
const click = (id) => js(`document.getElementById(${JSON.stringify(id)}).click()`);
// React only notices changes on events that bubble; inputs also need the native value setter.
const setValue = (id, value) => js(`(() => {
  const el = document.getElementById(${JSON.stringify(id)});
  const proto = el.tagName === "SELECT" ? HTMLSelectElement.prototype : HTMLInputElement.prototype;
  Object.getOwnPropertyDescriptor(proto, "value").set.call(el, ${JSON.stringify(String(value))});
  el.dispatchEvent(new Event(el.tagName === "SELECT" ? "change" : "input", { bubbles: true }));
})()`);
// The readout's pieces run together in textContent ("...72862.0C 72905.2..."), so
// read the close from its own element instead of pattern-matching the text (F-026).
const readoutClose = async () => Number(await js(`(() => {
  const piece = [...document.querySelectorAll("#readout b")].map((b) => b.textContent).find((t) => /^C [\\d.]+$/.test(t));
  return piece ? piece.slice(2) : "NaN";
})()`));
const clickTimeframe = (tf) => js(`[...document.querySelectorAll("#timeframes button")].find(b => b.textContent === "${tf}").click()`);

const results = [];
const check = (name, ok, detail = "") => results.push(`${ok ? "PASS" : "FAIL"}  ${name}${detail ? "  ->  " + String(detail).slice(0, 300) : ""}`);

await send("Page.enable"); await send("Runtime.enable"); await send("Log.enable");
try {
  await send("Page.navigate", { url: APP });
  
  // ---- chart tab ---------------------------------------------------------------------
  check("page loads and data arrives", await until(`(document.getElementById("freshness")?.textContent || "").match(/FRESH|STALE/)`));
  // First visit (D-091): the notice states the essentials and closes; it does not come back after a reload.
  const notice = await until(`!!document.getElementById("first-visit")`, 15000);
  check("first-visit notice: education only, high risk, hypothetical results", notice
    && /Research and education only.*High risk.*Simulated results/.test(await text("first-visit")), (await text("first-visit")).slice(0, 120));
  await click("first-visit-ok");
  await sleep(200);
  check("first-visit notice closes when confirmed", !(await js(`!!document.getElementById("first-visit")`)));
  await until(`(document.getElementById("readout")?.textContent || "").length > 0`);
  await sleep(800);
  check("freshness badge shows data-as-of and staleness", /data as of .*staleness \d+ min/.test(await text("freshness")), await text("freshness"));
  check("readout shows OHLCV for ES 5m", /ES 5m.*O .*H .*L .*C .*V /.test(await text("readout")), await text("readout"));
  check("price and volume panes render", (await js(`document.querySelectorAll("#chart table tr td canvas").length`)) >= 4);
  check("chart credits its data source (Yahoo, owner's personal use)", (await text("data-credit")).includes("Yahoo Finance"), await text("data-credit"));
  check("attribution notice present", await js(`!!document.querySelector("#chart a[href*='tradingview']")`));
  check("continuity disclosure shown", (await text("continuity")).includes("NOT back-adjusted"), await text("continuity"));
  check("data-check line shown", /Data check: [\d.]+% of expected bars present/.test(await text("quality-info")), await text("quality-info"));
  
  const shading = await js(`(() => {
    const c = [...document.querySelectorAll("#chart canvas")].sort((a, b) => b.width * b.height - a.width * a.height)[0];
    const ctx = c.getContext("2d"); let plain = 0, shaded = 0;
    for (const yf of [0.04, 0.5, 0.96]) for (let x = 0; x < c.width; x += 2) {
      const [r, g, b] = ctx.getImageData(x, Math.round(c.height * yf), 1, 1).data;
      // Theme (D-084): chart surface #0c0d10; overnight = surface + 3.5% of the yellow accent.
      if (Math.abs(r - 12) <= 2 && Math.abs(g - 13) <= 2 && Math.abs(b - 16) <= 2) plain++;
      if (Math.abs(r - 20) <= 3 && Math.abs(g - 19) <= 3 && Math.abs(b - 16) <= 3) shaded++;
    }
    return { plain, shaded };
  })()`);
  check("session shading is painted", shading.plain > 50 && shading.shaded > 50, JSON.stringify(shading));

  // Longer timeframes (D-085): every button present, 4h and 1D load.
  check("timeframes 1m to 1D offered", (await js(`[...document.querySelectorAll("#timeframes button")].map(b => b.textContent).join(",")`)) === "1m,5m,15m,30m,1h,2h,4h,1D",
    await js(`[...document.querySelectorAll("#timeframes button")].map(b => b.textContent).join(",")`));
  for (const tf of ["4h", "1D"]) {
    await clickTimeframe(tf);
    const label = tf === "1D" ? "ES 1d" : `ES ${tf}`;
    const ok = await until(`(document.getElementById("readout")?.textContent || "").startsWith(${JSON.stringify(label)})`, 120000);
    check(`ES ${tf} chart loads`, ok, await text("readout"));
  }
  await clickTimeframe("5m");
  await until(`(document.getElementById("readout")?.textContent || "").startsWith("ES 5m")`, 60000);
  await snap("01-chart-es-5m");
  
  const a = await hover(500, 350), b = await hover(900, 350);
  check("crosshair updates readout", a !== b && /O .*H .*L .*C .*V /.test(b), `${a} || ${b}`);
  // The wheel zooms around the cursor, so the bar UNDER the cursor stays put.
  // Compare a point well away from it instead.
  const beforeZoom = await hover(300, 350);
  await send("Input.dispatchMouseEvent", { type: "mouseWheel", x: 900, y: 350, deltaX: 0, deltaY: -600 });
  await sleep(500);
  const afterZoom = await hover(300, 350);
  check("mouse wheel zoom changes the view", beforeZoom !== afterZoom, `${beforeZoom} || ${afterZoom}`);
  const beforePan = await hover(700, 350);
  await mouse("mousePressed", 700, 350, { button: "left", clickCount: 1 });
  for (let x = 680; x >= 480; x -= 20) { await mouse("mouseMoved", x, 350, { button: "left", buttons: 1 }); await sleep(20); }
  await mouse("mouseReleased", 480, 350, { button: "left", clickCount: 1 });
  await sleep(400);
  check("drag pans the chart", beforePan !== await hover(700, 350));
  await mouse("mouseMoved", 5, 5);
  
  for (const tf of ["1m", "15m", "1h", "5m"]) {
    await clickTimeframe(tf);
    const ok = await until(`(document.getElementById("readout")?.textContent || "").includes("ES ${tf}")`);
    await sleep(400);
    check(`timeframe switch to ${tf}`, ok, `${await text("freshness")} | ${await text("cache-info")}`);
  }
  await setValue("range", 5);
  check("range selector changes the loaded period", await until(`/\\/(5|6) days local/.test(document.getElementById("cache-info").textContent)`), await text("cache-info"));
  const esClose = await readoutClose();
  await setValue("symbol", "NQ");
  const nqShown = await until(`(document.getElementById("readout")?.textContent || "").includes("NQ 5m")`);
  await sleep(600);
  const nqClose = await readoutClose();
  // NQ trades near 28,000 and ES near 7,500: the readout must show NQ's own prices.
  check("symbol switch to NQ shows NQ prices", nqShown && nqClose > 15000 && nqClose !== esClose, `ES close ${esClose}, NQ close ${nqClose}`);
  await setValue("symbol", "ES");
  await until(`(document.getElementById("readout")?.textContent || "").includes("ES 5m")`);
  await sleep(400);
  const ct = await text("readout");
  await setValue("timezone", "UTC");
  await sleep(700);
  check("time zone switch changes display", ct !== await text("readout") && (await text("readout")).includes("UTC"), await text("readout"));
  await setValue("timezone", "America/Chicago");
  check("Databento option disabled without a key", await js(`[...document.getElementById("source").options].find(o => o.value === "databento").disabled`));
  await setValue("source", "yfinance-contracts");
  check("Yahoo contracts source loads a back-adjusted series", await until(`document.getElementById("continuity").textContent.includes("Back-adjusted")`), await text("continuity"));
  await setValue("source", "yfinance");
  await until(`document.getElementById("continuity").textContent.includes("NOT back-adjusted")`);
  
  // Real server and freshness rule; only the as_of being asked about is made old.
  await js(`(() => { const real = window.fetch; window.__realFetch = real; window.fetch = (u, o) => real(String(u).replace(/as_of=[^&]*/, "as_of=2026-11-01T00%3A00%3A00Z"), o); })()`);
  const staleSeen = await until(`document.getElementById("freshness").className.includes("stale")`, 40000);
  check("stale data turns badge red with a banner", staleSeen && await js(`!!document.getElementById("banner")`), `${await text("freshness")} | ${await text("banner")}`);
  await snap("02-stale-warning");
  await js(`window.fetch = window.__realFetch`);
  await js(`(() => { const real = window.fetch; window.fetch = (u, o) => String(u).includes("/api/bars") ? Promise.resolve(new Response(JSON.stringify({error:"x",message:"Simulated provider failure"}),{status:502})) : real(u,o); })()`);
  await clickTimeframe("15m");
  await until(`(document.getElementById("banner")?.textContent || "").includes("Simulated")`, 8000);
  await sleep(300);
  check("failed load clears chart and says NO DATA", (await text("freshness")) === "NO DATA" && (await text("readout")) === "", await text("banner"));
  await js(`window.fetch = window.__realFetch`);
  await clickTimeframe("5m");
  
  // ---- backtest tab ------------------------------------------------------------------
  await click("tab-backtest");
  await setValue("bt-strategy", "sma_crossover");
  await click("bt-run");
  const ran = await until(`!!document.getElementById("bt-metrics")`, 90000);
  await sleep(800);
  const btMetrics = await text("bt-metrics");
  check("SMA crossover runs end to end from the UI", ran && /Net P&L.*Trades\d+/.test(btMetrics), btMetrics);
  check("backtest results carry the hypothetical-results notice", await js(`!!document.querySelector("#bt-results [data-notice=hypothetical]")`));
  check("equity and drawdown charts render", await js(`document.querySelectorAll("#bt-equity canvas").length > 0 && document.querySelectorAll("#bt-drawdown canvas").length > 0`));
  const tradeRows = await js(`document.querySelectorAll("#bt-trades tbody tr").length`);
  check("trade list shown", tradeRows > 0, `${tradeRows} rows`);
  const csv = await js(`fetch(document.getElementById("bt-csv").href).then(r => r.text())`);
  check("CSV export downloads the trade list", csv.startsWith("direction,quantity,entry_time") && csv.trim().split("\n").length === tradeRows + 1 || csv.trim().split("\n").length > 500, csv.split("\n")[0]);
  await snap("03-backtest-sma");
  const firstFingerprint = await text("bt-fingerprint");
  await click("bt-rerun");
  const repro = await until(`(document.getElementById("bt-repro")?.textContent || "").length > 0`, 90000);
  check("re-run on the same data is identical", repro && (await text("bt-repro")).startsWith("Identical") && firstFingerprint === await text("bt-fingerprint"), `${await text("bt-repro")} | ${firstFingerprint}`);
  await setValue("bt-strategy", "breakout_atr");
  await sleep(200);
  await click("bt-run");
  const breakout = await until(`(document.getElementById("bt-status")?.textContent || "").startsWith("Done") && document.getElementById("bt-fingerprint").textContent !== ${JSON.stringify(firstFingerprint)}`, 90000);
  check("breakout with ATR stop runs end to end from the UI", breakout && /Trades\d+/.test(await text("bt-metrics")), await text("bt-status"));
  check("backtest says the commission is an estimate", (await text("bt-warnings")).includes("high estimate"), await text("bt-warnings"));
  await snap("04-backtest-breakout");
  
  // ---- optimize tab ------------------------------------------------------------------
  await click("tab-optimize");
  check("overfitting warning shown before running", (await text("opt-warning")).includes("overfits"), await text("opt-warning"));
  await setValue("opt-grid-fast", "5, 10");
  await setValue("opt-grid-slow", "30, 50");
  await click("opt-run");
  const swept = await until(`document.querySelectorAll("#opt-table tbody tr").length > 0`, 120000);
  const headers = await js(`[...document.querySelectorAll("#opt-table thead th")].map(t => t.textContent).join("|")`);
  check("sweep shows in-sample and out-of-sample side by side", swept && headers.includes("In-sample") && headers.includes("Out-of-sample"),
    `${await js(`document.querySelectorAll("#opt-table tbody tr").length`)} rows | ${headers.slice(0, 120)}`);
  await snap("05-optimize-split");
  await setValue("opt-mode", "walk_forward");
  await setValue("opt-folds", "3");
  await click("opt-run");
  check("walk-forward runs and reports combined out-of-sample", await until(`!!document.getElementById("opt-combined")`, 120000), await text("opt-combined"));
  await snap("06-optimize-walk-forward");

  // ---- crypto on the chart (Phase 3) ------------------------------------------------
  await click("tab-chart");
  await setValue("symbol", "BTC");
  const btcShown = await until(`(document.getElementById("readout")?.textContent || "").includes("BTC 5m")`, 60000);
  await sleep(600);
  const btcReadout = await text("readout");
  const btcClose = await readoutClose();
  const btcSource = await js(`document.getElementById("source").value`);
  const btcParts = { shown: btcShown, label: btcReadout.includes("24/7"), close: btcClose, source: btcSource };
  check("BTC chart loads from Binance with 24/7 session and BTC prices",
    btcParts.shown && btcParts.label && btcClose > 10000 && btcSource === "binance", `${JSON.stringify(btcParts)} | ${btcReadout}`);
  check("BTC source list offers only Binance", await js(`[...document.getElementById("source").options].map(o => o.value).join(",")`) === "binance");
  await snap("07-chart-btc");
  await setValue("symbol", "ES");
  await until(`(document.getElementById("readout")?.textContent || "").includes("ES 5m")`);

  // ---- crypto backtest with a percentage commission -------------------------------------
  await click("tab-backtest");
  await setValue("bt-symbol", "BTC");
  await sleep(300);
  check("percentage commission field shown for BTC", await js(`!!document.getElementById("bt-commission-rate") && !document.getElementById("bt-commission")`));
  await setValue("bt-strategy", "sma_crossover");
  const beforeBtc = await text("bt-fingerprint");
  await click("bt-run");
  const btcRan = await until(`(document.getElementById("bt-status")?.textContent || "").startsWith("Done") && document.getElementById("bt-fingerprint").textContent !== ${JSON.stringify(beforeBtc)}`, 120000);
  check("BTC backtest runs end to end", btcRan && /Trades\d+/.test(await text("bt-metrics")), await text("bt-status"));

  // ---- risk management, fees reset, and Backtest -> Optimize hand-over ----------------
  await setValue("bt-symbol", "ES");
  await setValue("bt-strategy", "sma_crossover");
  await sleep(300);
  await click("bt-risk-enabled");
  await sleep(300);
  check("risk section appears with ATR stop and 2R target defaults",
    (await js(`document.getElementById("bt-risk-stop-mode").value`)) === "atr" &&
    (await js(`document.getElementById("bt-risk-target-mode").value`)) === "r_multiple");
  await setValue("bt-slippage", "2");
  await sleep(200);
  const resetEnabled = await js(`!document.getElementById("bt-reset-costs").disabled`);
  await click("bt-reset-costs");
  await sleep(200);
  check("fees show standard values and reset to them", resetEnabled && (await js(`document.getElementById("bt-slippage").value`)) === "1");
  const beforeRisk = await text("bt-fingerprint");
  await click("bt-run");
  const riskRan = await until(`(document.getElementById("bt-status")?.textContent || "").startsWith("Done") && document.getElementById("bt-fingerprint").textContent !== ${JSON.stringify(beforeRisk)}`, 120000);
  const exits = await js(`[...document.querySelectorAll("#bt-trades tbody tr td:last-child")].map(td => td.textContent)`);
  check("backtest with risk management: summary shown and take-profit exits occur",
    riskRan && (await text("bt-risk-summary")).includes("2× the stop distance") && exits.includes("take profit"),
    `${await text("bt-risk-summary")} | exits: ${[...new Set(exits)].join(", ")}`);
  check("steps are numbered 1 to 5 in order", await js(`["strategy", "market", "risk", "costs", "run"]
    .map((s) => document.querySelector("#bt-step-" + s + " .step-no")?.textContent).join("") === "12345"`));
  await snap("10-backtest-risk");
  await click("bt-optimize");
  const handed = await until(`!!document.getElementById("opt-seed-note")`, 10000);
  check("Optimize this setup opens the optimizer with the same strategy, market and risk",
    handed && (await js(`document.getElementById("opt-strategy").value`)) === "sma_crossover"
      && (await js(`document.getElementById("opt-symbol").value`)) === "ES"
      && (await js(`document.getElementById("opt-risk-enabled").checked`))
      && (await js(`!!document.getElementById("opt-grid-risk.target_value")`)),
    await text("opt-seed-note"));
  await click("opt-run");
  check("optimizer runs the handed-over setup", await until(`document.querySelectorAll("#opt-table tbody tr").length > 0`, 180000),
    `${await js(`document.querySelectorAll("#opt-table tbody tr").length`)} rows`);
  await snap("11-optimize-seeded");

  // ---- Phase 5: order-flow strategies --------------------------------------------------
  await click("tab-backtest");
  await click("bt-risk-enabled"); // back to no risk layer
  await setValue("bt-strategy", "stacked_imbalance");
  await sleep(400);
  check("order-flow strategy switches the market to BTC with whole past days",
    (await js(`document.getElementById("bt-symbol").value`)) === "BTC"
      && (await js(`[...document.getElementById("bt-symbol").options].map(o => o.value).join(",")`)) === "BTC,ETH"
      && (await text("bt-step-market")).includes("Whole past days") && !!(await text("bt-orderflow-note")),
    await js(`[...document.getElementById("bt-symbol").options].map(o => o.value).join(",")`));
  await setValue("bt-range", "2");
  const beforeOf = await text("bt-fingerprint");
  await click("bt-run");
  const ofRan = await until(`(document.getElementById("bt-status")?.textContent || "").startsWith("Done") && document.getElementById("bt-fingerprint").textContent !== ${JSON.stringify(beforeOf)}`, 300000);
  check("order-flow backtest runs on exact trade data", ofRan && (await text("bt-warnings")).includes("Order-flow data: exact Binance trade files"),
    `${await text("bt-status")} | ${(await text("bt-warnings")).slice(0, 120)}`);
  await click("bt-rerun");
  await until(`(document.getElementById("bt-repro")?.textContent || "").length > 0`, 120000);
  check("order-flow re-run repeats exactly", (await text("bt-repro")).startsWith("Identical"), await text("bt-repro"));
  await snap("13-backtest-orderflow");
  await click("bt-optimize");
  await until(`!!document.getElementById("opt-seed-note")`, 10000);
  await click("opt-run");
  check("order-flow setup optimizes", await until(`document.querySelectorAll("#opt-table tbody tr").length > 0`, 300000)
    && (await js(`document.getElementById("opt-strategy").value`)) === "stacked_imbalance",
    `${await js(`document.querySelectorAll("#opt-table tbody tr").length`)} rows`);
  await snap("14-optimize-orderflow");

  // ---- Phase 6: robustness lab -----------------------------------------------------------
  await click("tab-backtest");
  await setValue("bt-strategy", "sma_crossover");
  await sleep(300);
  await setValue("bt-symbol", "ES");
  await sleep(300);
  await setValue("bt-range", "20"); // Sharpe tests need at least 5 trading days
  await sleep(200);
  await click("bt-robustness");
  check("Test robustness opens the Robustness tab with the setup", await until(`!!document.getElementById("rb-setup")`, 10000)
    && (await text("rb-setup")).includes("ES"), await text("rb-setup"));
  await click("rb-run");
  const rbDone = await until(`!!document.getElementById("rb-stress") && !document.getElementById("rb-run").disabled`, 300000);
  check("robustness report: stress table, bootstrap and reshuffle",
    rbDone && (await js(`document.querySelectorAll("#rb-stress tbody tr").length`)) === 5
      && (await text("rb-bootstrap")).includes("Losing money") && (await text("rb-reshuffle")).includes("max drawdown"),
    `${await js(`document.querySelectorAll("#rb-stress tbody tr").length`)} stress rows | ${(await text("rb-bootstrap")).slice(0, 90)}`);
  check("bootstrap histogram drawn", (await js(`document.querySelectorAll("#rb-histogram rect").length`)) >= 10);
  await snap("15-robustness");
  await click("tab-optimize");
  await setValue("opt-strategy", "sma_crossover");
  await sleep(300);
  await setValue("opt-symbol", "ES");
  await setValue("opt-range", "20");
  await setValue("opt-mode", "split");
  await sleep(200);
  await setValue("opt-grid-fast", "5, 10, 20");
  await setValue("opt-grid-slow", "30, 50");
  await setValue("opt-grid-quantity", "1");
  await click("opt-run");
  await until(`!!document.getElementById("opt-heatmap")`, 300000);
  check("stability heatmap: 3 x 2 grid of out-of-sample results",
    (await js(`document.querySelectorAll("#opt-heatmap tbody td").length`)) === 6
      && (await js(`document.querySelectorAll("#opt-heatmap td.chosen").length`)) === 1,
    `${await js(`document.querySelectorAll("#opt-heatmap tbody td").length`)} cells`);
  await snap("16-optimize-heatmap");
  await click("opt-robustness");
  await until(`!!document.getElementById("rb-setup")`, 10000);
  check("optimizer hands the top setting over with 6 settings tried", (await js(`document.getElementById("rb-trials").value`)) === "6",
    await js(`document.getElementById("rb-trials").value`));
  await click("rb-run");
  await until(`!!document.getElementById("rb-stress") && !document.getElementById("rb-run").disabled`, 300000);
  const sharpeText = await text("rb-sharpe");
  check("deflated Sharpe accounts for the 6 settings tried", sharpeText.includes("after 6 setting(s) tried") && sharpeText.includes("DSR"),
    sharpeText.slice(0, 160));
  await snap("17-robustness-from-optimizer");

  // ---- Phase 7: strategy builder ---------------------------------------------------------
  // Pick from a combo box: open it, type, then click the matching option.
  const pickCombo = async (id, query, value) => {
    await js(`(() => { const el = document.getElementById(${JSON.stringify(id)}); el.focus(); el.click(); })()`);
    await sleep(150);
    await setValue(id, query);
    await sleep(200);
    return js(`(() => {
      const opt = document.querySelector('#${id}-list [data-value="${value}"]');
      if (!opt) return false;
      opt.dispatchEvent(new MouseEvent("mousedown", { bubbles: true }));
      return true;
    })()`);
  };
  await click("tab-builder");
  await until(`!!document.getElementById("bd-name")`, 20000);
  await js(`document.getElementById("bd-long_entry-0-left-ind").focus()`);
  await sleep(200);
  const optionCount = await js(`document.querySelectorAll("#bd-long_entry-0-left-ind-list [role=option]").length`);
  check("builder combo box offers 160+ indicator choices", optionCount >= 160, `${optionCount} options`);
  await js(`document.body.dispatchEvent(new MouseEvent("mousedown", { bubbles: true }))`);
  await setValue("bd-name", "UI check RSI");
  const picked = await pickCombo("bd-long_entry-0-left-ind", "rsi relative", "rsi|value");
  await sleep(200);
  await setValue("bd-long_entry-0-op", "lt");
  await sleep(150);
  await setValue("bd-long_entry-0-right-kind", "value");
  await sleep(150);
  await setValue("bd-long_entry-0-right-value", "30");
  await click("bd-long_exit-add");
  await sleep(200);
  const picked2 = await pickCombo("bd-long_exit-0-left-ind", "rsi", "rsi|value");
  await sleep(200);
  await setValue("bd-long_exit-0-right-kind", "value");
  await sleep(150);
  await setValue("bd-long_exit-0-right-value", "60");
  check("rules built with the combo box (search 'rsi relative' finds RSI)", picked && picked2
    && (await js(`!!document.getElementById("bd-long_entry-0-left-p-period")`)),
    `${picked} ${picked2}`);
  await setValue("bd-symbol", "ES");
  await sleep(200);
  await setValue("bd-range", "20");
  await click("bd-save");
  await until(`(document.getElementById("bd-status")?.textContent || "").startsWith("Saved")`, 20000);
  check("strategy saves and shows a readable summary", (await text("bd-status")).includes("ui-check-rsi.json")
    && (await text("bd-summary")).includes("RSI(close,14) is below 30") && (await text("bd-summary")).includes("is above 60"),
    `${await text("bd-status")} | ${await text("bd-summary")}`);
  check("builder stages are numbered 1 to 8", await js(`[...document.querySelectorAll("#tab-builder, .builder .step-no")].length >= 8 &&
    [...document.querySelectorAll(".builder section.step .step-no")].map(e => e.textContent).join("") === "12345678"`));
  await snap("18-builder");
  await click("bd-backtest");
  await until(`document.getElementById("bt-strategy")?.value === "builder:ui-check-rsi"`, 20000);
  check("Save and backtest opens Backtest with the builder strategy", (await js(`document.getElementById("bt-strategy").value`)) === "builder:ui-check-rsi"
    && !!(await js(`document.getElementById("bt-param-le1.right")?.value === "30"`)), await js(`document.getElementById("bt-strategy").value`));
  const beforeBd = await text("bt-fingerprint");
  await click("bt-run");
  const bdRan = await until(`(document.getElementById("bt-status")?.textContent || "").startsWith("Done") && document.getElementById("bt-fingerprint").textContent !== ${JSON.stringify(beforeBd)}`, 300000);
  check("builder strategy backtests and passes the automatic look-ahead check",
    bdRan && (await text("bt-lookahead")).startsWith("Look-ahead check passed"), `${await text("bt-status")} | ${await text("bt-lookahead")}`);
  await snap("19-backtest-builder");
  await click("tab-builder");
  await click("bd-optimize");
  await until(`document.getElementById("opt-strategy")?.value === "builder:ui-check-rsi"`, 20000);
  await setValue("opt-mode", "split");
  await click("opt-run");
  check("builder strategy optimizes (first two settings varied, stability map shown)",
    await until(`!!document.getElementById("opt-heatmap")`, 300000), `${await js(`document.querySelectorAll("#opt-table tbody tr").length`)} rows`);
  await snap("20-optimize-builder");
  await js(`fetch("/api/builder/strategies/ui-check-rsi", { method: "DELETE" })`);

  // ---- Phase 8: portfolio --------------------------------------------------------------------
  await click("tab-backtest");
  await setValue("bt-strategy", "sma_crossover");
  await sleep(300);
  await setValue("bt-symbol", "ES");
  await sleep(200);
  await setValue("bt-range", "20");
  await click("bt-portfolio");
  await until(`!!document.getElementById("pf-leg-0")`, 10000);
  await click("tab-backtest");
  await setValue("bt-symbol", "BTC");
  await sleep(300);
  await click("bt-portfolio");
  await until(`!!document.getElementById("pf-leg-1")`, 10000);
  check("Add to portfolio builds legs from Backtest (ES and BTC)",
    (await js(`document.querySelectorAll(".leg").length`)) === 2
      && (await js(`document.getElementById("pf-leg-0-symbol").value`)) === "ES" && (await js(`document.getElementById("pf-leg-1-symbol").value`)) === "BTC",
    `${await js(`document.querySelectorAll(".leg").length`)} legs`);
  await setValue("pf-name", "UI check portfolio");
  await click("pf-run");
  const pfDone = await until(`!!document.getElementById("pf-legs") && !document.getElementById("pf-run").disabled`, 300000);
  check("portfolio runs: legs, correlation, diversification and stress",
    pfDone && (await js(`document.querySelectorAll("#pf-legs tbody tr").length`)) === 2 && !!(await text("pf-correlation"))
      && (await text("pf-diversification")).startsWith("Diversification") && (await js(`document.querySelectorAll("#pf-stress tbody tr").length`)) === 5,
    `${await text("pf-status")} | ${(await text("pf-diversification")).slice(0, 120)}`);
  check("portfolio equity chart drawn", await js(`!!document.querySelector("#pf-equity canvas")`));
  await snap("21-portfolio");
  await setValue("pf-weighting", "custom");
  await sleep(200);
  await setValue("pf-weight-0", "3");
  await click("pf-run");
  await until(`[...document.querySelectorAll("#pf-legs tbody tr td:nth-child(2)")].map(t => t.textContent).join(",") === "75.0%,25.0%"`, 300000);
  check("custom weights 3 : 1 become 75% / 25%",
    (await js(`[...document.querySelectorAll("#pf-legs tbody tr td:nth-child(2)")].map(t => t.textContent).join(",")`)) === "75.0%,25.0%",
    await js(`[...document.querySelectorAll("#pf-legs tbody tr td:nth-child(2)")].map(t => t.textContent).join(",")`));
  await click("pf-save");
  await until(`(document.getElementById("pf-status")?.textContent || "").startsWith("Saved")`, 20000);
  check("portfolio saves", (await text("pf-status")).includes("ui-check-portfolio.json"), await text("pf-status"));
  await js(`fetch("/api/portfolios/ui-check-portfolio", { method: "DELETE" })`);

  // ---- Phase 9: signal research with positioning data -------------------------------------
  await click("tab-research");
  await until(`!!document.getElementById("rs-feature-ind")`, 20000);
  await click("rs-reset-trials");
  const pickedFunding = await pickCombo("rs-feature-ind", "funding 8", "alt_funding_8h|value");
  await sleep(500);
  check("picking a positioning feature switches the market to BTC/ETH",
    pickedFunding && ["BTC", "ETH"].includes(await js(`document.getElementById("rs-symbol").value`)),
    await js(`document.getElementById("rs-symbol").value`));
  await setValue("rs-symbol", "BTC");
  await sleep(200);
  await setValue("rs-interval", "1h");
  await sleep(200);
  await setValue("rs-range", "180");
  await click("rs-run");
  const rsDone = await until(`!!document.getElementById("rs-verdict") && !document.getElementById("rs-run").disabled`, 600000);
  check("signal lab: verdict, horizon table and bucket chart",
    rsDone && (await js(`document.querySelectorAll("#rs-table tbody tr").length`)) === 5
      && (await js(`document.querySelectorAll("#rs-buckets-chart rect").length`)) >= 5 && !!(await text("rs-verdict")),
    (await text("rs-verdict")).slice(0, 160));
  check("signals-tried counter goes up after a run", (await js(`document.getElementById("rs-trials").value`)) === "2",
    await js(`document.getElementById("rs-trials").value`));
  await snap("22-research");
  await click("rs-use");
  await until(`(document.getElementById("bd-status")?.textContent || "").startsWith("Draft from the signal lab")`, 20000);
  check("Use in a strategy opens a draft in the Builder",
    (await js(`document.getElementById("bd-name").value`)).startsWith("Signal - Funding")
      && (await js(`!!document.getElementById("bd-long_entry-0-left-ind")`)), await js(`document.getElementById("bd-name").value`));
  await setValue("bd-name", "UI check signal");
  await click("bd-backtest");
  await until(`document.getElementById("bt-strategy")?.value === "builder:ui-check-signal"`, 30000);
  const beforeSig = await text("bt-fingerprint");
  await click("bt-run");
  const sigRan = await until(`(document.getElementById("bt-status")?.textContent || "").startsWith("Done") && document.getElementById("bt-fingerprint").textContent !== ${JSON.stringify(beforeSig)}`, 600000);
  check("positioning strategy backtests on BTC and passes the look-ahead check",
    sigRan && (await text("bt-lookahead")).startsWith("Look-ahead check passed")
      && !(await text("bt-warnings")).includes("roll jumps"),
    `${await text("bt-status")} | ${await text("bt-lookahead")}`);
  await js(`fetch("/api/builder/strategies/ui-check-signal", { method: "DELETE" })`);

  // ---- footprint candles inside the Chart tab ------------------------------------------
  await click("tab-chart");
  await setValue("chart-type", "footprint");
  await setValue("symbol", "ES");
  await click("fp-load");
  await until(`!!document.getElementById("fp-message")`, 20000);
  check("ES footprint says trade data not configured", (await text("fp-message")).includes("Trade data not configured"), await text("fp-message"));
  for (const sym of ["BTC", "ETH"]) {
    await setValue("symbol", sym);
    await sleep(300);
    await setValue("fp-mode", "day");
    await clickTimeframe("15m");
    await click("fp-load");
    const loaded = await until(`(document.getElementById("readout")?.textContent || "").includes("footprint") && !document.getElementById("fp-load").disabled`, 240000);
    await sleep(800);
    const colours = await js(`(() => {
      const c = [...document.querySelectorAll("#chart canvas")].sort((a, b) => b.width * b.height - a.width * a.height)[0];
      const ctx = c.getContext("2d"); const d = ctx.getImageData(0, 0, c.width, c.height).data;
      let green = 0, red = 0;
      for (let i = 0; i < d.length; i += 16) {
        const [r, g, b] = [d[i], d[i + 1], d[i + 2]];
        if (g > r + 25 && g > 60 && b > r) green++;
        if (r > g + 25 && r > 60) red++;
      }
      return { green, red };
    })()`);
    check(`${sym} footprint candles drawn in the chart (buyer and seller colours, readout with POC)`,
      loaded && colours.green > 200 && colours.red > 200 && (await text("readout")).includes("POC"),
      `${JSON.stringify(colours)} | ${(await text("readout")).slice(0, 90)}`);
    if (sym === "BTC") await snap("08-footprint-chart-btc");
  }
  await setValue("symbol", "BTC");
  await setValue("fp-mode", "live");
  await setValue("fp-minutes", "5");
  await clickTimeframe("1m");
  await click("fp-load");
  const live = await until(`(document.getElementById("readout")?.textContent || "").includes("footprint") && !document.getElementById("fp-load").disabled`, 240000);
  await sleep(500);
  check("live footprint loads, labelled approximate, fresh",
    live && (await text("readout")).includes("approximate") && (await text("fp-freshness")).startsWith("FRESH"),
    `${await text("fp-freshness")} | ${(await text("readout")).slice(0, 120)}`);
  await snap("09-footprint-chart-live");
  // 24-hour live window (D-086): shows what is ready at once, loads older hours in the background.
  await setValue("fp-minutes", "1440");
  await clickTimeframe("1h");
  await click("fp-load");
  const day = await until(`(document.getElementById("readout")?.textContent || "").includes("footprint") && !document.getElementById("fp-load").disabled`, 240000);
  const historyText = await text("fp-history");
  check("24-hour live footprint loads at once and reports background loading",
    day && (historyText.includes("hours ready") || (await text("fp-info")).length > 0),
    historyText.slice(0, 160) || (await text("fp-info")));
  await snap("09b-footprint-24h");
  await setValue("chart-type", "candles");

  // ---- Phase 4: gamma levels (estimates) -----------------------------------------------
  await setValue("symbol", "BTC");
  await clickTimeframe("15m");
  await click("gamma-toggle");
  const gammaOk = await until(`!!document.getElementById("gamma-summary")`, 60000);
  const summary = gammaOk ? await text("gamma-summary") : "";
  check("BTC gamma panel labelled ESTIMATE with walls and zero gamma",
    gammaOk && (await text("gamma-panel")).includes("ESTIMATE") && /Call wall \d/.test(summary) && /Put wall \d/.test(summary)
      && (await text("gamma-assumptions")).startsWith("ESTIMATE ONLY"),
    summary.slice(0, 160));
  check("gamma by-strike plot drawn", (await js(`document.querySelectorAll("#gamma-strikes rect").length`)) > 10,
    `${await js(`document.querySelectorAll("#gamma-strikes rect").length`)} bars`);
  await snap("12-gamma-btc");
  await setValue("symbol", "ES");
  await until(`!!document.getElementById("gamma-message")`, 30000);
  check("ES gamma says options data not configured", (await text("gamma-message")).includes("Options data not configured"),
    await text("gamma-message"));
  await click("gamma-toggle");
  // ---- Appearance: layout templates and colours (D-087) -------------------------------------
  const cssVar = (name) => js(`getComputedStyle(document.documentElement).getPropertyValue("${name}").trim()`);
  await click("tab-appearance");
  await until(`!!document.getElementById("layout-tabs")`, 10000);
  check("appearance page: 5 layouts, 6 themes, 14 colour pickers",
    (await js(`document.querySelectorAll("[id^=layout-]").length`)) === 5 && (await js(`document.querySelectorAll("[id^=theme-]").length`)) === 6
      && (await js(`document.querySelectorAll("input[type=color]").length`)) === 14,
    `${await js(`document.querySelectorAll("[id^=layout-]").length`)} / ${await js(`document.querySelectorAll("[id^=theme-]").length`)} / ${await js(`document.querySelectorAll("input[type=color]").length`)}`);
  await snap("23-appearance");
  await click("layout-tabs");
  await sleep(300);
  check("Top tabs layout: sections move into the top bar, no ribbon",
    (await js(`document.documentElement.dataset.layout`)) === "tabs" && (await js(`!!document.querySelector(".topbar #tab-chart") && !document.querySelector(".ribbon")`)));
  await snap("24-layout-tabs");
  await click("layout-sidebar");
  await sleep(300);
  check("Wide sidebar layout shows names and descriptions",
    (await js(`document.querySelector(".ribbon").getBoundingClientRect().width`)) >= 200
      && (await js(`getComputedStyle(document.querySelector("#tab-research .tab-hint")).display`)) !== "none",
    `${await js(`document.querySelector(".ribbon").getBoundingClientRect().width`)} px`);
  await click("theme-paper");
  await sleep(300);
  check("light theme applies to the page", (await cssVar("--bg")) === "#f6f5f1" && (await js(`getComputedStyle(document.body).backgroundColor`)) === "rgb(246, 245, 241)",
    `${await cssVar("--bg")} | ${await js(`getComputedStyle(document.body).backgroundColor`)}`);
  await click("tab-chart");
  await sleep(1500);
  const chartBg = await js(`(() => {
    const c = [...document.querySelectorAll("#chart canvas")].sort((a, b) => b.width * b.height - a.width * a.height)[0];
    const d = c.getContext("2d").getImageData(Math.round(c.width * 0.98), Math.round(c.height * 0.02), 1, 1).data;
    return [d[0], d[1], d[2]];
  })()`);
  check("charts follow the theme (light chart background)", chartBg[0] > 200 && chartBg[1] > 200 && chartBg[2] > 200, JSON.stringify(chartBg));
  await snap("25-theme-paper-chart");
  await click("tab-appearance");
  await setValue("color-accent", "#ff00ff");
  await sleep(300);
  check("a custom colour applies everywhere", (await cssVar("--accent")) === "#ff00ff" && (await js(`!!document.querySelector("code.changed")`)), await cssVar("--accent"));
  await send("Page.reload");
  await until(`!!document.getElementById("tab-appearance")`, 30000);
  await sleep(800);
  check("layout and colours are remembered after a reload",
    (await js(`document.documentElement.dataset.layout`)) === "sidebar" && (await cssVar("--accent")) === "#ff00ff" && (await cssVar("--bg")) === "#f6f5f1");
  await click("tab-appearance");
  await until(`!!document.getElementById("appearance-reset")`, 10000);
  await click("appearance-reset");
  await sleep(300);
  check("restore all defaults", (await cssVar("--accent")) === "#f0b90b" && (await js(`document.documentElement.dataset.layout`)) === "ribbon"
    && (await cssVar("--bg")) === "#07080a", `${await cssVar("--accent")} ${await js(`document.documentElement.dataset.layout`)}`);

  // ---- Academy (D-090) ----------------------------------------------------------------------
  const accentPixels = () => js(`(() => {
    const c = [...document.querySelectorAll("#chart canvas")].sort((a, b) => b.width * b.height - a.width * a.height)[0];
    const d = c.getContext("2d").getImageData(0, 0, c.width, c.height).data;
    let n = 0;
    for (let i = 0; i < d.length; i += 8) if (d[i] > 170 && d[i + 1] > 120 && d[i + 2] < 70) n++;
    return n;
  })()`);
  await click("tab-academy");
  await until(`!!document.getElementById("academy-home")`, 10000);
  const cards = await js(`document.querySelectorAll(".ac-card").length`);
  check("Academy: cap tab sits right above the settings gear, 40+ lessons on the home page",
    (await js(`document.getElementById("tab-academy").nextElementSibling?.id`)) === "tab-appearance" && cards >= 40, `${cards} lessons`);
  check("Academy: five required phases first, then electives by relevance",
    (await js(`[...document.querySelectorAll(".ac-track")].slice(0, 5).every((t) => t.classList.contains("core"))`))
    && (await js(`document.querySelectorAll(".ac-track.elective").length`)) >= 8);
  await click("lesson-candles");
  await until(`document.getElementById("academy-lesson")?.dataset.lesson === "candles"`, 5000);
  check("Academy: a lesson opens with steps, a diagram and step navigation",
    (await js(`!!document.querySelector("#ac-step .figure svg")`)) && (await js(`document.querySelectorAll(".ac-outline li").length`)) >= 4);
  await snap("27-academy-lesson");
  await click("ac-step-1");
  await sleep(200);
  await click("ac-show-0");
  const demoNotes = await until(`!!document.querySelector("#guide-notes ul li")`, 60000);
  await sleep(1200);
  const withDemo = await accentPixels();
  check("Academy: Show on the chart opens the chart with a guide card reading real numbers",
    demoNotes && (await text("guide-notes")).includes("opened at"), (await text("guide-notes")).slice(0, 140));
  await snap("28-academy-demo");
  await click("guide-close");
  await sleep(800);
  const withoutDemo = await accentPixels();
  check("Academy: the demonstration draws on the chart and is removed when the guide closes", withDemo > withoutDemo * 1.2 + 20,
    `${withDemo} vs ${withoutDemo} highlight pixels`);
  await click("learn-backtest-basics");
  await until(`document.getElementById("academy-lesson")?.dataset.lesson === "backtest-basics"`, 5000);
  await click("ac-step-1");
  await sleep(200);
  await click("ac-show-0");
  await sleep(1200);
  check("Academy: a tour opens its tab and outlines the element", (await js(`document.querySelector('[role="tab"][aria-selected="true"]')?.id`)) === "tab-backtest"
    && (await js(`!!document.getElementById("spotlight")`)));
  await snap("29-academy-tour");
  await click("guide-lesson");
  await until(`!!document.getElementById("academy-lesson")`, 5000);
  await click("ac-step-quiz");
  await sleep(200);
  const questions = await js(`document.querySelectorAll(".ac-question").length`);
  for (let q = 0; q < questions; q++) await click(`ac-q-${q}-0`);
  await sleep(300);
  check("Academy: the quiz scores and marks the lesson done", !!(await js(`document.getElementById("ac-result")?.textContent`)), await js(`document.getElementById("ac-result")?.textContent ?? ""`));
  await click("ac-home");
  await sleep(300);
  check("Academy: progress is shown on the home page", await js(`document.getElementById("lesson-backtest-basics").classList.contains("done")`));
  await click("ac-reset");
  await click("ac-reset");
  await sleep(200);
  check("Academy: progress can be reset", !(await js(`document.getElementById("lesson-backtest-basics").classList.contains("done")`)));

  // ---- Legal (D-091) ------------------------------------------------------------------------
  await click("tab-legal");
  await until(`!!document.getElementById("legal-page")`, 10000);
  check("Legal: scales tab sits right above the Academy cap, 12 texts",
    (await js(`document.getElementById("tab-legal").nextElementSibling?.id`)) === "tab-academy"
    && (await js(`document.querySelectorAll("[id^=lg-doc-]").length`)) === 12);
  check("Legal: new logo (three candles) in the ribbon and as the tab icon",
    (await js(`document.querySelectorAll(".ribbon-brand svg rect").length`)) === 4
    && (await js(`document.querySelector("link[rel=icon]").href.includes("rect")`)));
  await click("lg-doc-imprint");
  await sleep(150);
  check("Legal: imprint marks missing details; only the owner sees the reminder",
    (await text("lg-doc")).includes("not provided yet") && (await js(`!!document.getElementById("lg-reminder")`)), (await text("lg-reminder")).slice(0, 100));
  await snap("30-legal-imprint");
  await click("footer-privacy");
  await sleep(150);
  check("Legal: footer link opens the privacy policy", (await js(`document.getElementById("lg-doc").dataset.doc`)) === "privacy"
    && /Art\. 6\(1\)\(f\)/.test(await text("lg-doc")));
  await click("lg-doc-licences");
  await sleep(150);
  const licenceRows = await js(`document.querySelectorAll("#lg-doc table tbody tr").length`);
  check("Legal: licence list with the TradingView notice", licenceRows >= 40 && (await text("lg-doc")).includes("TradingView Lightweight Charts"), `${licenceRows} packages`);
  await click("lg-doc-owner");
  await sleep(300);
  check("Legal: owner access says this computer has full access", (await text("lg-whoami")).includes("on this computer"), await text("lg-whoami"));
  const pageHeaders = await js(`fetch("/").then(r => [r.headers.get("content-security-policy"), r.headers.get("x-frame-options"), r.headers.get("referrer-policy")])`);
  check("security headers on the page", pageHeaders[0]?.includes("frame-ancestors 'none'") && pageHeaders[1] === "DENY" && pageHeaders[2] === "no-referrer",
    JSON.stringify(pageHeaders));
  // A visitor relayed by a proxy (as Vercel and Funnel do): licensed data refused, read-only, no local paths.
  const visitor = await js(`(async () => {
    const h = { "X-Forwarded-For": "203.0.113.9" };
    const bars = await fetch("/api/bars?symbol=ES&interval=5m&days=2", { headers: h });
    const access = await (await fetch("/api/access", { headers: h })).json();
    const save = await fetch("/api/portfolios", { method: "PUT", headers: { ...h, "Content-Type": "application/json" }, body: "{}" });
    const folder = (await (await fetch("/api/builder/strategies", { headers: h })).json()).folder;
    return { bars: bars.status, error: (await bars.json()).error, remote: access.remote, save: save.status, folder };
  })()`);
  check("public visitor: Yahoo data refused, read-only, folder path hidden",
    visitor.bars === 403 && visitor.error === "owner_only_data" && visitor.remote === true && visitor.save === 403 && visitor.folder === null, JSON.stringify(visitor));
  await click("lg-doc-storage");
  await sleep(150);
  await click("lg-clear-storage");
  check("Legal: clearing the site's browser storage removes every key",
    await js(`["appearance.v1", "academy.v1", "legal.ack", "research.trials"].every((k) => localStorage.getItem(k) === null)`));
  await send("Page.reload");
  check("first-visit notice returns after the storage was cleared", await until(`!!document.getElementById("first-visit")`, 30000));
  await click("first-visit-ok");
} catch (error) {
  check("checker ran to the end", false, error.message);
}
// Expected errors: the simulated 502, the 503 the ES footprint/gamma checks trigger on purpose, and the
// 403s of the simulated public visitor (D-091). Only the others are reported.
const unexpected = problems.filter((p) => !/502|Simulated|Bad Gateway/.test(p)
  && !(/status of 503/.test(p) && /api\/(footprint|gamma)\?symbol=ES/.test(p))
  && !(/status of 403/.test(p) && /api\/(bars\?symbol=ES&interval=5m&days=2|portfolios)/.test(p)));
check("no JavaScript or browser errors", unexpected.length === 0, unexpected.join(" ; "));
const report = results.join("\n");
console.log(report);
writeFileSync(`${OUT}/results.txt`, report + "\n");
ws.close(); browser.kill();
process.exit(results.some((r) => r.startsWith("FAIL")) ? 1 : 0);
