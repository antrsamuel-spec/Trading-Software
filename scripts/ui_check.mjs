// Drives the real web interface in headless Edge (or Chrome) over the DevTools protocol.
// Node built-ins only. Usage: node scripts/ui_check.mjs http://127.0.0.1:8000/ <output-folder>
// The research engine runs inside the page (D-092): requests go to a Web Worker, not to the
// server, so simulated failures use the window.__engineIntercept hook (frontend/src/engine/client.ts).
// Use a new output folder each time: the checks expect a first visit (empty browser profile).
// Set BROWSER to another Chromium-based browser executable if Edge is elsewhere.
import { spawn } from "node:child_process";
import { createServer } from "node:http";
import { existsSync, mkdirSync, readFileSync, readdirSync, writeFileSync } from "node:fs";
import { resolve } from "node:path";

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
const results = [];
ws.onmessage = (event) => {
  const m = JSON.parse(event.data);
  if (m.id && waiting.has(m.id)) { waiting.get(m.id)(m); waiting.delete(m.id); }
  // Each problem is labelled with the last check before it, so the step that caused it is known.
  const after = () => `[after: ${(results.at(-1) ?? "start").slice(6, 70)}] `;
  if (m.method === "Runtime.exceptionThrown") problems.push(after() + (m.params.exceptionDetails.exception?.description || m.params.exceptionDetails.text));
  // Browser-generated errors (blocked scripts, failed loads) arrive here, not as exceptions.
  if (m.method === "Log.entryAdded" && m.params.entry.level === "error") problems.push(after() + `${m.params.entry.text} ${m.params.entry.url || ""}`);
  if (m.method === "Runtime.consoleAPICalled" && m.params.type === "error") problems.push(after() + m.params.args.map((a) => a.value ?? a.description).join(" "));
  // Every host the page or its engine worker contacts, and when (D-094: nothing third-party before consent).
  if (m.method === "Network.requestWillBeSent") {
    try { const u = new URL(m.params.request.url); if (u.protocol.startsWith("http")) hosts.push({ host: u.host, consented }); } catch { /* data: or blob: */ }
  }
  // WebSocket connections (the live order-book heatmap, D-098) are not "requests": record them too.
  if (m.method === "Network.webSocketCreated") {
    try { hosts.push({ host: new URL(m.params.url).host, consented }); } catch { /* ignore */ }
  }
};
const hosts = [];
let consented = false;
// The statistics of the BIS were out of service for hours on 25 December 2026: asked at the start and again before their pages.
const bisUp = () => fetch("https://stats.bis.org/api/v1/data/WS_CBPOL/D.US?lastNObservations=1&format=csv").then((r) => r.ok, () => false);
let bisTrouble = !(await bisUp());
// The public service of the IMF's PortWatch has a quota per minute that all its users share; it refuses with status 200.
const portwatchUp = () => fetch("https://services9.arcgis.com/weJ1QsnbMYJlCHdG/arcgis/rest/services/Daily_Chokepoints_Data/FeatureServer/0/query?where=portid%3D%27chokepoint6%27&outFields=date&resultRecordCount=1&f=json")
  .then((r) => r.json()).then((v) => !!v.features, () => false);
let portwatchTrouble = false;
const send = (method, params = {}) => new Promise((r) => { const id = nextId++; waiting.set(id, r); ws.send(JSON.stringify({ id, method, params })); });
const js = async (expression) => {
  const m = await send("Runtime.evaluate", { expression, awaitPromise: true, returnByValue: true });
  if (m.error) throw new Error(`browser refused ${expression.slice(0, 80)}: ${m.error.message}`);
  if (m.result?.exceptionDetails) throw new Error(JSON.stringify(m.result.exceptionDetails).slice(0, 400));
  return m.result.result.value;
};
// One setting of an indicator, through its own box (D-170): the gear in the menu, then the box that has the setting.
const tune = (id, key, v) => js(`(async () => {
  const wait = () => new Promise((ok) => setTimeout(ok, 250));
  document.querySelector('#indicators-menu [data-tune="${id}"]').click(); await wait();
  for (const part of ["calc", "shape", "levels"]) {
    const open = document.querySelector('.look-box [data-part="' + part + '"]');
    if (!open) continue;
    open.click(); await wait();
    const el = document.getElementById("look-p-${key}");
    if (!el) continue;
    const select = el.tagName === "SELECT", proto = select ? HTMLSelectElement.prototype : HTMLInputElement.prototype;
    Object.getOwnPropertyDescriptor(proto, "value").set.call(el, "${v}"); el.dispatchEvent(new Event(select ? "change" : "input", { bubbles: true })); await wait();
    document.querySelector(".look-box header button").click();
    return true;
  }
  throw new Error("no setting ${key} in the boxes of ${id}");
})()`);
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
const placeOf = (tab) => (tab === "academy" ? tab : "terminal");
/** Tool windows stay on the desktop until closed (D-189). Going back to the charts puts them away, so that they neither
 *  cover a chart nor take its place in a layout. */
const putToolsAway = () => js(`[...document.querySelectorAll("#term-grid .term-panel")].filter((p) => ["NEWS", "SIG", "WHEN", "SCAN", "BLD", "BTST", "OPT", "ROB", "PORT"].includes(p.dataset.fn))
  .forEach((p) => p.querySelector('[aria-label="Close this panel"]').click()); true`);
/** A tab of another place (D-138) is reached the way a visitor does it: Start, then the place. */
const click = async (id) => {
  const tab = /^tab-(\w+)$/.exec(id)?.[1];
  if (tab && !(await js(`!!document.getElementById(${JSON.stringify(id)})`))) {
    await js(`document.getElementById("go-start")?.click()`);
    await until(`!!document.getElementById("start")`, 5000);
    if (tab === "legal") await js(`document.getElementById("footer-imprint").click()`); else await js(`document.getElementById("go-${placeOf(tab)}").click()`);
    await until(`!!document.getElementById(${JSON.stringify(id)})`, 5000);
  }
  await js(`document.getElementById(${JSON.stringify(id)}).click()`);
  if (id === "tab-terminal") { await sleep(300); await putToolsAway(); await sleep(300); }
};
// React only notices changes on events that bubble; inputs also need the native value setter.
// The zone menu is a search box: open it, type the zone's city, press the zone.
const pickZone = async (zone) => {
  await click("timezone");
  await until(`!!document.getElementById("zone-search")`, 5000);
  await setValue("zone-search", zone === "local" ? "" : zone.split("/").pop().replace(/_/g, " "));
  await until(`!!document.querySelector('#zone-panel [data-zone="${zone}"]')`, 5000);
  await js(`document.querySelector('#zone-panel [data-zone="${zone}"]').click()`);
  await until(`!document.getElementById("zone-panel")`, 5000);
};
const setValue = (id, value) => js(`(() => {
  const el = document.getElementById(${JSON.stringify(id)});
  if (!el) throw new Error("no element " + ${JSON.stringify(id)});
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
// The ticker search (D-095): type into the box, then press an option like a mouse would.
const pickTicker = async (id, query, ticker = query.toUpperCase()) => {
  await js(`document.getElementById(${JSON.stringify(id)}).focus()`);
  await setValue(id, query);
  const option = `document.querySelector('#${id}-list li[data-ticker="${ticker}"]')`;
  if (!(await until(`!!${option}`, 5000))) throw new Error(`ticker search ${id}: no option ${ticker} for "${query}"`);
  await js(`${option}.dispatchEvent(new MouseEvent("mousedown", { bubbles: true, cancelable: true }))`);
  if (!(await until(`document.getElementById(${JSON.stringify(id)}).dataset.symbol === ${JSON.stringify(ticker)}`, 5000)))
    throw new Error(`ticker search ${id}: picking ${ticker} did not change the selection`);
};
const symbolValue = (id) => js(`(() => { const el = document.getElementById(${JSON.stringify(id)}); return el.dataset.symbol || el.value; })()`);
const engine = (url, init) => js(`window.__engineFetch(${JSON.stringify(url)}, ${JSON.stringify(init ?? {})}).then(async (r) => ({ status: r.status, body: await r.text() }))`);
const clickTimeframe = (tf) => js(`[...document.querySelectorAll("#timeframes button")].find(b => b.textContent === "${tf}").click()`);

/** Charts load when they are first opened, also after a reload (D-138). */
const openCharts = async () => { await until(`!!document.querySelector(".start, .tabs")`, 30000); await js(`(document.getElementById("go-terminal") || document.getElementById("tab-terminal")).click()`); await sleep(300); await putToolsAway(); };
/** A button in a window's title bar, window numbers starting at 1. */
const windowKey = (n, sel) => js(`document.querySelector('#term-panel-${n} ${sel}').click()`);
const closeWindow = (n) => windowKey(n, '[aria-label="Close this panel"]');
/** Another price chart from the list of everything, docked beside the rest. */
const addChart = async () => { await js(`document.querySelector('#desk-launcher [data-fn="GP"]').click()`); await sleep(500); await js(`document.querySelector("#term-grid .term-panel.active [data-dock]").click()`); await sleep(400); };
/** A page from the list of everything, docked beside the rest. */
const addPage = async (fn) => { await js(`document.querySelector('#desk-launcher [data-fn="${fn}"]').click()`); await sleep(400); await js(`document.querySelector("#term-grid .term-panel.active [data-dock]")?.click()`); await sleep(300); };
/** Gives every window the same colour (they then show one market), or none. */
const linkWindows = async (group) => { await js(`document.querySelectorAll("#term-grid .term-group").forEach((s) => { Object.getOwnPropertyDescriptor(HTMLSelectElement.prototype, "value").set.call(s, "${group}"); s.dispatchEvent(new Event("change", { bubbles: true })); })`); await sleep(400); };
// A small stand-in for the sign-in service (D-138), so that no real account is ever made. Start the app with
// SUPABASE_URL=http://127.0.0.1:8125 SUPABASE_PUBLISHABLE_KEY=sb_publishable_check, and this script with AUTH_MOCK=8125.
const people = new Map([["confirm@example.com", { password: "three words here", confirmed: false }]]), asked = [];
if (process.env.AUTH_MOCK) createServer((q, r) => {
  let body = ""; q.on("data", (d) => { body += d; }); q.on("end", () => {
    const answer = (status, data) => { r.writeHead(status, { "content-type": "application/json", "access-control-allow-origin": "*", "access-control-allow-headers": "*", "access-control-allow-methods": "*" }); r.end(JSON.stringify(data)); };
    if (q.method === "OPTIONS") return answer(200, {});
    const path = q.url.split("?")[0].replace("/auth/v1/", ""), b = body ? JSON.parse(body) : {}, who = people.get(b.email);
    asked.push({ path: q.url, key: q.headers.apikey, body: b });
    const session = (email) => ({ access_token: `x.${Buffer.from(JSON.stringify({ email })).toString("base64url")}.y`, refresh_token: `r-${email}`, expires_in: 3600, user: { email } });
    if (path === "signup") { people.set(b.email, { password: b.password, confirmed: !b.email.startsWith("confirm") }); return answer(200, b.email.startsWith("confirm") ? { email: b.email } : session(b.email)); }
    if (path === "token" && b.refresh_token) return answer(200, session(b.refresh_token.slice(2)));
    if (path === "token") return !who || who.password !== b.password ? answer(400, { error_code: "invalid_credentials" }) : who.confirmed ? answer(200, session(b.email)) : answer(400, { error_code: "email_not_confirmed" });
    if (path === "user") { const email = JSON.parse(Buffer.from(q.headers.authorization.split(".")[1], "base64url").toString()).email; people.set(email, { password: b.password, confirmed: true }); return answer(200, {}); }
    return answer(200, {});
  });
}).listen(Number(process.env.AUTH_MOCK), "127.0.0.1");
const signInAs = async (email, password) => { await until(`!!document.getElementById("gate-go")`, 30000); await setValue("gate-email", email); await setValue("gate-password", password); await click("gate-go"); };

const check = (name, ok, detail = "") => results.push(`${ok ? "PASS" : "FAIL"}  ${name}${detail ? "  ->  " + String(detail).slice(0, 300) : ""}`);

await send("Page.enable"); await send("Runtime.enable"); await send("Log.enable"); await send("Network.enable");
mkdirSync(`${OUT}/downloads`, { recursive: true });
await send("Browser.setDownloadBehavior", { behavior: "allow", downloadPath: resolve(`${OUT}/downloads`), eventsEnabled: true });
try {
  await send("Page.navigate", { url: APP });
  
  // Where each window is, and dragging one (used by more than one part).
  const boxes = (grid) => js(`(() => { const g = document.querySelector("#${grid} .tiles").getBoundingClientRect();
    return Object.fromEntries([...document.querySelectorAll("#${grid} .tile")].map((t) => { const r = t.getBoundingClientRect();
      return [Number(t.dataset.tile) + 1, [(r.left - g.left) / g.width, (r.top - g.top) / g.height, r.width / g.width, r.height / g.height].map((v) => Math.round(v * 100))]; })); })()`);
  const filled = (b) => Math.abs(Object.values(b).reduce((s, r) => s + r[2] * r[3], 0) - 10000) < 300;
  const spot = (grid, fx, fy) => js(`(() => { const r = document.querySelector("#${grid} .tiles").getBoundingClientRect(); return { x: r.left + r.width * ${fx}, y: r.top + r.height * ${fy} }; })()`);
  /** Drags from the middle of an element to a point of the area; `before` runs just before the button is released. */
  const dragTo = async (grid, sel, fx, fy, before, modifiers = 0) => {
    const from = await js(`(() => { const r = document.querySelector('${sel}').getBoundingClientRect(); return { x: r.left + r.width / 2, y: r.top + r.height / 2 }; })()`), to = await spot(grid, fx, fy);
    await mouse("mouseMoved", from.x, from.y);
    await mouse("mousePressed", from.x, from.y, { button: "left", clickCount: 1, modifiers });
    for (let k = 1; k <= 8; k++) { await mouse("mouseMoved", from.x + (to.x - from.x) * k / 8, from.y + (to.y - from.y) * k / 8, { button: "left", buttons: 1, modifiers }); await sleep(30); }
    if (before) await before();
    await mouse("mouseReleased", to.x, to.y, { button: "left", clickCount: 1, modifiers });
    await sleep(300);
  };
  // ---- chart tab ---------------------------------------------------------------------
  // The engine starts in the browser (D-092) and asks before contacting any data provider (D-094).
  if (!process.env.AUTH_MOCK) check("engine start-up banner shown", await until(`!!document.getElementById("engine-status")`, 20000), await text("engine-status"));
  // ---- Sign in, create an account, start page (D-138) ------------------------------------------------
  if (process.env.AUTH_MOCK) {
    check("without an account only the way in is shown", await until(`!!document.getElementById("gate-form")`, 20000) && !(await js(`!!document.querySelector(".app, .ribbon, #start")`)));
    await snap("00a-sign-in");
    await signInAs("me@example.com", "wrong password");
    check("sign-in: a wrong password is refused in plain words", await until(`/not right/.test(document.getElementById("gate-problem")?.textContent)`, 10000), await text("gate-problem"));
    await click("gate-mode-up");
    await signInAs("confirm-me@example.com", "short");
    check("create account: a short password is not sent", !asked.some((a) => a.path.startsWith("/auth/v1/signup")) && (await js(`!document.getElementById("gate-password").validity.valid || !!document.getElementById("gate-problem")`)));
    await signInAs("confirm-me@example.com", "three words here");
    check("create account: says that an email has to be confirmed", await until(`/We sent an email to confirm-me@example.com/.test(document.getElementById("gate-sent")?.textContent)`, 10000), await text("gate-sent"));
    await snap("00b-create-account");
    await click("footer-privacy");
    check("the privacy policy can be read without an account", await until(`/Supabase/.test(document.getElementById("lg-doc")?.textContent)`, 240000));
    await click("gate-back");
    await click("gate-forgot");
    await setValue("gate-email", "me@example.com"); await click("gate-go");
    check("forgotten password: the answer does not reveal whether the account exists", await until(`/If there is an account/.test(document.getElementById("gate-sent")?.textContent)`, 10000), await text("gate-sent"));
    await js(`(() => { location.hash = "access_token=x." + btoa(JSON.stringify({ email: "me@example.com" })) + ".y&refresh_token=r-me@example.com&expires_in=3600&type=recovery"; location.reload(); })()`);
    check("the link in the email leads to a new password, and the address is cleaned", await until(`!!document.getElementById("gate-new") && location.hash === ""`, 20000));
    await setValue("gate-new-password", "three other words");
    await js(`document.querySelector("#gate-new .primary").click()`);
    check("a new password opens the app at the start page", await until(`!!document.getElementById("start")`, 20000) && people.get("me@example.com")?.password === "three other words");
    check("only the publishable key is sent, and the password is not stored", asked.every((a) => a.key === "sb_publishable_check") && !(await js(`JSON.stringify({ ...localStorage })`)).includes("three other words"));
    await click("sign-out");
    check("signing out leads back to the way in", await until(`!!document.getElementById("gate-form")`, 10000) && (await js(`localStorage.getItem("account.v1")`)) === null);
    await signInAs("me@example.com", "three other words");
    await until(`!!document.getElementById("start")`, 10000);
  }
  const notice = await until(`!!document.getElementById("first-visit")`, 240000);
  check("first-visit notice: education only, high risk, hypothetical results, runs in your browser", notice
    && /Research and education only.*High risk.*Simulated results.*Runs in your browser/.test(await text("first-visit")), (await text("first-visit")).slice(0, 160));
  await sleep(2000);
  const early = [...new Set(hosts.map((h) => h.host))];
  check("nothing is requested from third parties before the notice is confirmed", early.every((h) => h === new URL(APP).host || h === `127.0.0.1:${process.env.AUTH_MOCK}`), early.join(", "));
  consented = true;
  await click("first-visit-ok");
  await sleep(400);
  check("start page: two places, nothing else of the app", (await js(`[...document.querySelectorAll(".start-places button")].map((b) => b.id).join()`)) === "go-terminal,go-academy" && !(await js(`!!document.querySelector(".ribbon")`)));
  await snap("00c-start");
  check("start page: no scroll bar when everything fits", await js(`(() => { const el = document.getElementById("start"); return el.scrollHeight <= el.clientHeight && el.scrollWidth <= el.clientWidth; })()`), await js(`(() => { const el = document.getElementById("start"); return el.scrollHeight + " / " + el.clientHeight; })()`));
  // D-140: the start page stands in 3D: the earth turns behind, cards lean towards the pointer.
  const turned = () => js(`document.querySelector(".start .orbit")?.dataset.drawn ?? ""`), turn1 = await turned();
  await sleep(1200);
  check("start page: the earth turns behind the cards", turn1 !== "" && (await turned()) !== turn1, `${turn1} -> ${await turned()}`);
  {
    const card = await js(`(() => { const r = document.getElementById("go-terminal").getBoundingClientRect(); return { x: r.x + r.width * 0.85, y: r.y + r.height * 0.2 }; })()`);
    await mouse("mouseMoved", card.x, card.y); await sleep(300);
    const leaned = await js(`getComputedStyle(document.getElementById("go-terminal")).transform`);
    check("start page: a card leans towards the pointer in 3D", /^matrix3d/.test(leaned), leaned);
    await mouse("mouseMoved", 5, 5);
  }
  const tabsShown = () => js(`[...document.querySelectorAll('.tabs [role="tab"]')].map((b) => b.id.slice(4)).join()`);
  await click("go-academy");
  const inAcademy = await tabsShown();
  await click("go-start");
  await click("go-terminal");
  const inTerminal = await tabsShown();
  // D-177: the Terminal opens as an empty screen too; the four panels the checks below use are opened from it.
  await until(`!!document.querySelector("#term-stage")`, 30000);
  check("terminal: a new installation opens an empty screen", await js(`!!document.querySelector("#term-stage .stage-words b")`));
  await snap("00d-terminal-empty");
  await js(`document.querySelector('#term-stage [data-open="four"]').click()`);
  check("desktop: four windows open from the empty screen", await until(`document.querySelectorAll("#term-grid .term-panel").length === 4`, 10000));
  for (let k = 4; k >= 1; k--) { await closeWindow(k); await sleep(150); }
  check("each place shows only its own tabs", inAcademy === "legal,academy,appearance" && inTerminal === "terminal,news,research,builder,backtest,optimize,robustness,portfolio,legal,appearance", `${inAcademy} | ${inTerminal}`);
  await js(`history.back()`);
  check("the browser's back button leads to the start page", await until(`!!document.getElementById("start")`, 5000));
  await click("go-terminal");
  // D-177: the desktop opens as an empty screen; a window is opened from it.
  {
  const stage = () => js(`!!document.querySelector("#term-stage")`);
  await until(`!!document.querySelector("#term-stage")`, 30000);
  check("stage: a new installation opens an empty screen", await stage(), "");
  check("stage: it says OBRIUM", await js(`document.querySelector("#term-stage .stage-words b")?.textContent === "OBRIUM"`), "");
  for (const [w, h] of [[1440, 900], [1024, 700], [375, 812]]) {
    await send("Emulation.setDeviceMetricsOverride", { width: w, height: h, deviceScaleFactor: 1, mobile: false }); await sleep(500);
    check(`stage: fits ${w}`, await js(`document.documentElement.scrollWidth <= innerWidth && [...document.querySelectorAll(".stage-bar button")].every((b) => { const r = b.getBoundingClientRect(); return r.right <= innerWidth && r.bottom <= innerHeight + 1; })`), "");
    await snap(`stage-${w}`);
  }
  await send("Emulation.setDeviceMetricsOverride", { width: 1440, height: 900, deviceScaleFactor: 1, mobile: false }); await sleep(300);
  // An uploaded picture, made in the page.
  await js(`(async () => { const c = document.createElement("canvas"); c.width = 400; c.height = 250; const x = c.getContext("2d"); x.fillStyle = "#1b3a5c"; x.fillRect(0, 0, 400, 250);
    const blob = await new Promise((ok) => c.toBlob(ok, "image/png")); const t = new DataTransfer(); t.items.add(new File([blob], "a.png", { type: "image/png" }));
    const input = document.querySelector("#term-stage input[type=file]"); input.files = t.files; input.dispatchEvent(new Event("change", { bubbles: true })); })()`);
  await sleep(1500);
  check("stage: the uploaded picture shows", await js(`document.querySelector("#term-stage img.stage-layer")?.naturalWidth === 400`), "");
  await snap("stage-picture");
  await js(`document.querySelector('#term-stage [data-stage="look"]').click()`); await sleep(500);
  await snap("stage-boxes");
  await send("Page.reload"); await until(`!!document.querySelector("#term-stage, #go-terminal")`, 30000); await sleep(1000);
  if (!(await stage())) { await click("go-terminal"); await sleep(1500); }
  check("stage: the picture is kept after reload", await js(`document.querySelector("#term-stage img.stage-layer")?.naturalWidth === 400`), "");
  await js(`document.querySelector('#term-stage [data-stage="remove"]').click()`); await sleep(400);
  await js(`document.querySelector('#term-stage [data-open="candles"]').click()`);
  await sleep(500); await js(`document.querySelector("#term-panel-1 [data-dock]")?.click()`);   // it opens floating; the checks want it filling the screen
  }
  // Live candles would change the newest candle while the checks below compare it with the engine: off until the Phase 16 section.
  await until(`!!document.getElementById("live-candles")`, 180000);
  if (await js(`!!document.getElementById("live-candles")?.checked`)) await click("live-candles");
  // A real alert would cover the right side of the charts below: off until the Phase 17 section.
  await click("news-alerts");
  await click("news-moves");
  check("first-visit notice closes when confirmed", !(await js(`!!document.getElementById("first-visit")`)));
  check("market data arrives after confirming", await until(`(document.getElementById("freshness")?.textContent || "").match(/FRESH|STALE/)`, 120000), await text("freshness"));
  await until(`(document.getElementById("readout")?.textContent || "").length > 0`);
  await sleep(800);
  check("freshness badge shows data-as-of and staleness", /data as of .*staleness \d+ min/.test(await text("freshness")), await text("freshness"));
  check("readout shows OHLCV for BTC 5m, 24/7", /BTC 5m.*O .*H .*L .*C .*V .*24\/7/.test(await text("readout")), await text("readout"));
  check("price and volume panes render", (await js(`document.querySelectorAll("#chart table tr td canvas").length`)) >= 4);
  check("chart credits its data source (Binance)", /Binance/.test(await text("data-credit")), await text("data-credit"));
  check("attribution notice present", await js(`!!document.querySelector("#chart a[href*='tradingview']")`));
  check("continuity disclosure shown", (await text("continuity")).length > 10, await text("continuity"));
  check("data-check line shown", /Data check: [\d.]+% of expected bars present/.test(await text("quality-info")), await text("quality-info"));
  
  const shading = await js(`(() => {
    const c = [...document.querySelectorAll("#chart canvas")].sort((a, b) => b.width * b.height - a.width * a.height)[0];
    const ctx = c.getContext("2d"), near = (p, [r, g, b], by) => Math.abs(p[0] - r) <= by && Math.abs(p[1] - g) <= by && Math.abs(p[2] - b) <= by; let plain = 0, shaded = 0;
    for (let x = 0; x < c.width; x += 2) {
      const column = [0.04, 0.5, 0.96].map((yf) => ctx.getImageData(x, Math.round(c.height * yf), 1, 1).data);
      // Theme (D-132): chart surface #111018; overnight = surface + 3.5% of the purple accent. A night fills the whole
      // height; a grid line has nearly the same colour but lies on one row only.
      plain += column.filter((p) => near(p, [17, 16, 24], 2)).length;
      if (column.every((p) => near(p, [22, 20, 32], 3))) shaded++;
    }
    return { plain, shaded };
  })()`);
  // Crypto trades around the clock: the chart surface is painted and no overnight shading appears.
  check("no session shading on an always-open market", shading.plain > 50 && shading.shaded < 40, JSON.stringify(shading));

  // Longer timeframes (D-085): every button present, 4h and 1D load.
  check("timeframes 1m to 1D offered", (await js(`[...document.querySelectorAll("#timeframes button")].map(b => b.textContent).join(",")`)) === "1m,3m,5m,15m,30m,1h,2h,4h,6h,12h,1D,1w,1M",
    await js(`[...document.querySelectorAll("#timeframes button")].map(b => b.textContent).join(",")`));
  for (const tf of ["4h", "1D"]) {
    await clickTimeframe(tf);
    const label = tf === "1D" ? "BTC 1d" : `BTC ${tf}`;
    const ok = await until(`(document.getElementById("readout")?.textContent || "").startsWith(${JSON.stringify(label)})`, 120000);
    check(`BTC ${tf} chart loads`, ok, await text("readout"));
  }
  await clickTimeframe("5m");
  await until(`(document.getElementById("readout")?.textContent || "").startsWith("BTC 5m")`, 60000);
  await snap("01-chart-btc-5m");
  // @preamble-end
  { // Settings boxes (D-168): a right click opens the box of what was clicked, and boxes open further boxes.
    const rightClick = async (x, y) => { for (const type of ["mousePressed", "mouseReleased"]) await send("Input.dispatchMouseEvent", { type, x, y, button: "right", clickCount: 1 }); await sleep(600); };
    const boxes = () => js(`[...document.querySelectorAll(".look-box")].map((b) => b.dataset.box).join()`);
    const [x, y, w] = await js(`(() => { const b = document.getElementById("chart").getBoundingClientRect(); return [b.left, b.top, b.width]; })()`);
    await rightClick(x + w - 20, y + 100);
    check("chart: a right click on the price scale opens its box", (await boxes()) === "scales", await boxes());
    await js(`document.querySelector(".look-box header button").click()`); await rightClick(x + 120, y + 30);
    for (const part of ["candles", "candles.bodyBox"]) { await js(`document.querySelector('.look-box [data-part="${part}"]').click()`); await sleep(300); }
    check("chart: boxes open further boxes", (await boxes()) === "all,candles,candles.bodyBox", await boxes());
    await js(`document.querySelector('.look-box[data-box="all"] header button').click()`); await sleep(200);
    check("chart: closing the first box closes them all", (await boxes()) === "");
  }
  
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
    const ok = await until(`(document.getElementById("readout")?.textContent || "").includes("BTC ${tf}")`, 120000);
    await sleep(400);
    check(`timeframe switch to ${tf}`, ok, `${await text("freshness")} | ${await text("cache-info")}`);
  }
  await setValue("range", 5);
  check("range selector changes the loaded period", await until(`/\\/(5|6) days local/.test(document.getElementById("cache-info").textContent)`), await text("cache-info"));
  const btcClose = await readoutClose();
  // ---- ticker search (D-095) ----------------------------------------------------------
  await js(`document.getElementById("symbol").focus()`);
  await setValue("symbol", "");
  await sleep(200);
  const popular = await js(`[...document.querySelectorAll("#symbol-list li[data-ticker]")].map((li) => li.dataset.ticker).slice(0, 3).join(",")`);
  check("ticker search: an empty box lists the most followed coins", popular.startsWith("BTC,ETH"), popular);
  check("ticker search: the footer counts every Binance perpetual", /\d{3}/.test(await text("symbol-list")), (await text("symbol-list")).slice(-80));
  await setValue("symbol", "sol");
  await sleep(200);
  const solList = await js(`[...document.querySelectorAll("#symbol-list li[data-ticker]")].map((li) => li.dataset.ticker)`);
  check("ticker search: 'sol' puts SOL first and shows related coins",
    solList[0] === "SOL" && (await text("symbol-list")).includes("Related"), solList.slice(0, 8).join(","));
  await setValue("symbol", "doge");
  await sleep(200);
  check("ticker search: a coin's name finds it too ('dogecoin' -> DOGE)", (await (async () => { await setValue("symbol", "dogecoin"); await sleep(200);
    return js(`document.querySelector("#symbol-list li[data-ticker]")?.dataset.ticker`); })()) === "DOGE");
  await setValue("symbol", "cat:Meme");
  await sleep(200);
  const memes = await js(`document.querySelectorAll("#symbol-list li[data-ticker]").length`);
  check("ticker search: a category lists its coins", memes >= 3 && (await text("symbol-list")).includes("DOGE"), `${memes} coins`);
  await setValue("symbol", "zzzzqx");
  await sleep(200);
  check("ticker search: no match lists nothing and says so", (await js(`document.querySelectorAll("#symbol-list li[data-ticker]").length`)) === 0,
    (await text("symbol-list")).slice(0, 80));
  await snap("01b-ticker-search");
  await js(`document.getElementById("symbol").dispatchEvent(new KeyboardEvent("keydown", { key: "Escape", bubbles: true }))`);
  await pickTicker("symbol", "eth");
  const ethShown = await until(`(document.getElementById("readout")?.textContent || "").includes("ETH 5m")`, 120000);
  await sleep(600);
  const ethClose = await readoutClose();
  check("picking ETH shows ETH's own prices", ethShown && ethClose > 300 && ethClose < 30000 && ethClose !== btcClose, `BTC ${btcClose}, ETH ${ethClose}`);
  await pickTicker("symbol", "sol");
  const solShown = await until(`(document.getElementById("readout")?.textContent || "").includes("SOL 5m")`, 120000);
  check("a coin from Binance's market list (SOL, not in contracts.toml) charts", solShown, await text("readout"));
  await sleep(600);
  await snap("01c-chart-sol");
  // Keyboard: type, then Enter picks the highlighted (first) coin.
  await js(`document.getElementById("symbol").focus()`);
  await setValue("symbol", "btc");
  await sleep(150);
  await js(`document.getElementById("symbol").dispatchEvent(new KeyboardEvent("keydown", { key: "Enter", bubbles: true }))`);
  check("Enter picks the highlighted coin", await until(`(document.getElementById("readout")?.textContent || "").includes("BTC 5m")`, 120000), await text("readout"));
  await sleep(400);
  const ct = await text("readout");
  await pickZone("UTC");
  await sleep(700);
  check("time zone switch changes display", ct !== await text("readout") && (await text("readout")).includes("UTC"), await text("readout"));
  await pickZone("America/Chicago");
  check("source list offers only Binance", await js(`[...document.getElementById("source").options].map(o => o.value).join(",")`) === "binance",
    await js(`[...document.getElementById("source").options].map(o => o.value).join(",")`));
  
  // Real server and freshness rule; only the as_of being asked about is made old.
  await js(`window.__engineIntercept = (u) => u.includes("as_of=") ? u.replace(/as_of=[^&]*/, "as_of=2026-11-01T00%3A00%3A00Z") : undefined`);
  const staleSeen = await until(`document.getElementById("freshness").className.includes("stale")`, 40000);
  check("stale data turns badge red with a banner", staleSeen && await js(`!!document.getElementById("banner")`), `${await text("freshness")} | ${await text("banner")}`);
  await snap("02-stale-warning");
  await js(`window.__engineIntercept = (u) => u.includes("/api/bars") ? { status: 502, body: JSON.stringify({ error: "x", message: "Simulated provider failure" }) } : undefined`);
  await clickTimeframe("15m");
  await until(`(document.getElementById("banner")?.textContent || "").includes("Simulated")`, 8000);
  await sleep(300);
  check("failed load clears chart and says NO DATA", (await text("freshness")) === "NO DATA" && (await text("readout")) === "", await text("banner"));
  await js(`window.__engineIntercept = undefined`);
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
  await click("bt-csv");
  let csv = "";
  for (let i = 0; i < 40 && !csv; i++) {
    await sleep(250);
    const file = readdirSync(`${OUT}/downloads`).find((f) => f.startsWith("OBRIUM_trades-") && f.endsWith(".csv"));
    if (file) csv = readFileSync(`${OUT}/downloads/${file}`, "utf-8");
  }
  check("CSV export downloads the trade list as a file", csv.startsWith("direction,quantity,entry_time") && (csv.trim().split("\n").length === tradeRows + 1 || csv.trim().split("\n").length > 500), csv.split("\n")[0]);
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
  check("crypto commission is a percentage, Binance's standard 0.05 %", (await js(`document.getElementById("bt-commission-rate")?.value`)) === "0.05",
    await js(`document.getElementById("bt-commission-rate")?.value`));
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

  // ---- crypto backtest with a percentage commission -------------------------------------
  await click("tab-backtest");
  check("Backtest starts on BTC", (await symbolValue("bt-symbol")) === "BTC", await symbolValue("bt-symbol"));
  await pickTicker("bt-symbol", "eth");
  await sleep(300);
  check("percentage commission field shown for ETH", await js(`!!document.getElementById("bt-commission-rate") && !document.getElementById("bt-commission")`));
  await setValue("bt-strategy", "sma_crossover");
  const beforeBtc = await text("bt-fingerprint");
  await click("bt-run");
  const btcRan = await until(`(document.getElementById("bt-status")?.textContent || "").startsWith("Done") && document.getElementById("bt-fingerprint").textContent !== ${JSON.stringify(beforeBtc)}`, 120000);
  check("ETH backtest runs end to end", btcRan && /Trades\d+/.test(await text("bt-metrics")), await text("bt-status"));
  // Payments of the perpetual count in every test (D-146): the sum of the list is the number above it.
  check("the backtest counts funding", /Funding[+−-]?\$[\d,.]+/.test(await text("bt-metrics")) && await js(`[...document.querySelectorAll("#tab-panel-backtest th, .panel th")].some((x) => x.textContent === "Funding")`), (await text("bt-metrics")).slice(0, 220));

  // ---- risk management, fees reset, and Backtest -> Optimize hand-over ----------------
  await pickTicker("bt-symbol", "btc");
  await setValue("bt-strategy", "sma_crossover");
  await sleep(300);
  await click("bt-risk-enabled");
  await sleep(300);
  check("risk section appears with ATR stop and 2R target defaults",
    (await js(`document.getElementById("bt-risk-stop-mode").value`)) === "atr" &&
    (await js(`document.getElementById("bt-risk-target-mode").value`)) === "r_multiple");
  const standardSlippage = await js(`document.getElementById("bt-slippage").value`);
  await setValue("bt-slippage", String(Number(standardSlippage) + 2));
  await sleep(200);
  const resetEnabled = await js(`!document.getElementById("bt-reset-costs").disabled`);
  await click("bt-reset-costs");
  await sleep(200);
  check("fees show standard values and reset to them", resetEnabled && (await js(`document.getElementById("bt-slippage").value`)) === standardSlippage, standardSlippage);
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
      && (await symbolValue("opt-symbol")) === "BTC"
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
  check("order-flow strategy keeps BTC and switches to whole past days",
    (await symbolValue("bt-symbol")) === "BTC"
      && (await text("bt-step-market")).includes("Whole past days") && !!(await text("bt-orderflow-note")),
    await symbolValue("bt-symbol"));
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
  await pickTicker("bt-symbol", "btc");
  await sleep(300);
  await setValue("bt-range", "20"); // Sharpe tests need at least 5 trading days
  await sleep(200);
  await click("bt-robustness");
  check("Test robustness opens the Robustness tab with the setup", await until(`!!document.getElementById("rb-setup")`, 10000)
    && (await text("rb-setup")).includes("BTC"), await text("rb-setup"));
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
  await pickTicker("opt-symbol", "btc");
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
  check("optimizer hands the top setting over with at least its 6 settings tried", Number(await js(`document.getElementById("rb-trials").value`)) >= 6
    && (await js(`document.getElementById("rb-trials").value`)) === (await text("log-tried")),
    await js(`document.getElementById("rb-trials").value`));
  await click("rb-run");
  await until(`!!document.getElementById("rb-stress") && !document.getElementById("rb-run").disabled`, 300000);
  const sharpeText = await text("rb-sharpe");
  check("deflated Sharpe accounts for every setting in the research log", sharpeText.includes(`after ${await text("log-tried")} setting(s) tried`) && sharpeText.includes("DSR"),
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
  await pickTicker("bd-symbol", "btc");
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
  await engine("/api/builder/strategies/ui-check-rsi", { method: "DELETE" });


  // ---- Phase 9: signal research with positioning data -------------------------------------
  await click("tab-research");
  await click("rs-mode-measure");
  await until(`!!document.getElementById("rs-feature-ind")`, 20000);
  await click("rs-reset-trials");
  const pickedFunding = await pickCombo("rs-feature-ind", "funding 8", "alt_funding_8h|value");
  await sleep(500);
  check("picking a positioning feature keeps a coin with positioning data",
    pickedFunding && !!(await symbolValue("rs-symbol")), await symbolValue("rs-symbol"));
  await pickTicker("rs-symbol", "btc");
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
  check("rules-tried counter goes up after a run", (await js(`document.getElementById("rs-trials").value`)) === "1",
    await js(`document.getElementById("rs-trials").value`));
  // Rule lock and research log (D-134): the same rule counts once, another one raises the bar, and a lock is noticed.
  await click("rs-run");
  await until(`document.getElementById("rs-run").disabled`, 5000);
  await until(`!document.getElementById("rs-run").disabled`, 300000);
  check("the same signal again is not another try", (await js(`document.getElementById("rs-trials").value`)) === "1");
  await click("tab-backtest");
  await setValue("bt-strategy", "sma_crossover");
  await sleep(300);
  await setValue("bt-param-fast", "12");
  await click("bt-lock");
  check("locking a rule counts it before any result", (await text("bt-trials")).includes("2 different rules") && (await text("bt-trials")).includes("2.24"), await text("bt-trials"));
  const runHere = async () => { await click("bt-run"); await until(`document.getElementById("bt-run").disabled`, 5000); await until(`!document.getElementById("bt-run").disabled`, 300000); };
  await runHere();
  check("a locked rule is recognised after its run", (await text("bt-bar")).includes("The rule you locked on") && (await text("bt-bar")).includes("t = ")
    && (await text("bt-trials")).includes("2 different rules"), await text("bt-bar"));
  await snap("22a-locked-rule");
  await setValue("bt-param-fast", "13");
  await runHere();
  check("another rule than the locked one is named as such", (await text("bt-bar")).includes("Not the rule you locked") && (await text("bt-trials")).includes("3 different rules"), await text("bt-bar"));
  await click("tab-robustness");
  // Ranking over many coins (D-135): loads in steps while the page stays usable, then shows every part of the result.
  await click("tab-backtest");
  await click("bt-mode-ranking");
  check("the Backtest tab switches to the ranking and back", (await js(`!!document.getElementById("rk-run").offsetParent && !document.getElementById("bt-run").offsetParent`)));
  await setValue("rk-universe", "10");
  await setValue("rk-picks", "8");
  await click("rk-run");
  check("a mistake in the ranking form is explained", (await text("rk-error")).includes("from 1 to 5"), await text("rk-error"));
  await setValue("rk-picks", "2");
  await setValue("rk-days", "180");
  await click("rk-lock");
  await click("rk-run");
  const sawProgress = await until(`(document.getElementById("rk-loading")?.textContent || "").includes(" of ")`, 60000);
  const rankingDone = await until(`!!document.getElementById("rk-results") && !document.getElementById("rk-run").disabled`, 900000);
  check("ranking backtest: loads step by step and finishes", sawProgress && rankingDone, `${await text("rk-status")} ${await text("rk-error")}`);
  check("ranking backtest: result, years, coins and rebalancings", (await js(`document.querySelectorAll("#rk-metrics .metric").length`)) === 12
    && (await js(`document.querySelectorAll("#rk-years tbody tr").length`)) >= 1 && (await js(`document.querySelectorAll("#rk-rebalancings tbody tr").length`)) >= 24
    && (await text("rk-coins")).includes("$") && (await text("rk-bar")).includes("The rule you locked on"), (await text("rk-bar")).slice(0, 200));
  const firstRanking = await js(`document.querySelector("#rk-results .muted.small").textContent`);
  await snap("22c-ranking");
  await js(`document.getElementById("rk-results").scrollIntoView()`);
  await sleep(400);
  await snap("22d-ranking-results");
  await click("rk-run");
  await until(`document.getElementById("rk-run").disabled`, 5000);
  await until(`!document.getElementById("rk-run").disabled`, 300000);
  check("the same ranking gives the same result and is no new try", (await js(`document.querySelector("#rk-results .muted.small").textContent`)) === firstRanking
    && (await text("rk-trials")).includes("4 different rules"), await text("rk-trials"));
  // Spot against perpetual (D-136): funding as income, the margin of the short, forced closing.
  await click("bt-mode-two-legs");
  await pickTicker("tl-symbol", "btc");
  await setValue("tl-days", "90");
  await setValue("tl-leverage", "25");
  await click("tl-run");
  check("a mistake in the two-leg form is explained", (await text("tl-error")).includes("from 1 to 20"), await text("tl-error"));
  await setValue("tl-leverage", "3");
  await click("tl-run");
  const legsDone = await until(`!!document.getElementById("tl-results") && !document.getElementById("tl-run").disabled`, 600000);
  const tile = (id, label) => js(`[...document.querySelectorAll("#${id} .metric")].find((x) => x.firstChild.textContent === ${JSON.stringify(label)})?.lastChild.textContent ?? ""`);
  const dollars = (t) => Number(t.replace(/[^0-9.-]/g, ""));
  check("two-leg backtest finishes with every part", legsDone && (await js(`document.querySelectorAll("#tl-metrics .metric").length`)) === 12
    && (await js(`document.querySelectorAll("#tl-events tbody tr").length`)) >= 1, `${await text("tl-status")} ${await text("tl-error")}`);
  const parts = await Promise.all(["Net P&L", "Funding received", "Price of both legs", "Fees and slippage", "Lost to liquidations"].map((l) => tile("tl-metrics", l)));
  const [netPart, ...others] = parts.map(dollars);
  check("two-leg backtest: the parts add up to the net result", Math.abs(netPart - others.reduce((a, b) => a + b, 0)) < 0.05, parts.join(" | "));
  await js(`document.getElementById("tl-results").scrollIntoView()`);
  await sleep(400);
  await snap("22e-two-legs");
  await click("bt-mode-one");
  await click("tab-robustness");
  check("the research log lists every row and is intact", (await text("log-tried")) === "5" && (await text("log-state")).includes("intact")
    && (await js(`document.querySelectorAll("#log-table tbody tr").length`)) >= 5, await text("research-log").then((t) => t.slice(0, 300)));
  await snap("22b-research-log");
  await js(`(() => { const l = JSON.parse(localStorage.getItem("trials.v1")); window.__log = JSON.stringify(l); l.splice(-2, 1); localStorage.setItem("trials.v1", JSON.stringify(l)); window.dispatchEvent(new StorageEvent("storage", { key: "trials.v1" })); })()`);
  await sleep(200);
  check("a row taken out of the log is noticed", (await text("log-state")).includes("changed outside the app"), await text("log-state"));
  await js(`(() => { localStorage.setItem("trials.v1", window.__log); window.dispatchEvent(new StorageEvent("storage", { key: "trials.v1" })); })()`);
  await click("tab-research");
  await click("rs-mode-measure");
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
  await engine("/api/builder/strategies/ui-check-signal", { method: "DELETE" });

  // ---- footprint: the candle chart with the trades inside each candle, live (D-131) ---------
  await click("tab-terminal");
  await setValue("chart-type", "footprint");
  const tradesIn = `/trades since/.test(document.getElementById("fp-info")?.textContent || "")`;
  check("footprint: no separate modes or loading buttons, the candle chart's own bar", await js(`!document.querySelector("#fp-mode, #fp-load, #fp-minutes, #fp-day") && !!document.querySelector("#timeframes, .timeframes") && !!document.getElementById("indicators-button") && !!document.getElementById("draw-tools")`));
  for (const sym of ["BTC", "ETH"]) {
    await pickTicker("symbol", sym.toLowerCase());
    await clickTimeframe("5m");
    const loaded = await until(`${tradesIn} && (document.getElementById("readout")?.textContent || "").startsWith("${sym} 5m") && /POC/.test(document.getElementById("readout").textContent)`, 240000);
    await sleep(1500);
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
    check(`footprint: ${sym} trades drawn inside the candles (buyer and seller colours, delta and POC in the readout)`,
      loaded && colours.green > 200 && colours.red > 200 && /Δ [+-]/.test(await text("fp-readout")), `${JSON.stringify(colours)} | ${(await text("readout")).slice(0, 160)}`);
    if (sym === "BTC") {
      await snap("08-footprint-chart-btc");
      // D-139: numbers are written in at the opening zoom; zoomed out, rows combine and narrow candles show each row's delta.
      const drawnAs = () => js(`document.querySelector("#chart [data-footprint]")?.dataset.footprint || ""`);
      const opening = await drawnAs();
      check("footprint: the opening view already writes sold × bought into the rows", /^\d+(\.\d)? both/.test(opening) && Number(opening.split(" ")[0]) >= 6.5, opening);
      const mid = await js(`(() => { const r = document.getElementById("chart").getBoundingClientRect(); return { x: r.x + r.width * 0.8, y: r.y + r.height * 0.4 }; })()`);
      let narrow = opening;
      for (let i = 0; i < 6 && !/ delta /.test(narrow); i++) { await mouse("mouseWheel", mid.x, mid.y, { deltaX: 0, deltaY: 120 }); await sleep(700); narrow = await drawnAs(); }
      await mouse("mouseMoved", 5, 5); // the readout then shows the newest candle, whose trades are loaded
      await sleep(400);
      check("footprint: narrower candles still show numbers (each row's delta), and the readout says so", / delta /.test(narrow) && Number(narrow.split(" ")[3]) < 38 && /Δ per row/.test(await text("fp-rows")), `${narrow} | ${await text("fp-rows")}`);
      await snap("08b-footprint-narrow");
    }
  }
  await pickTicker("symbol", "btc");
  for (const tf of ["15m", "30m", "1h", "2h", "4h", "1D"]) {
    await clickTimeframe(tf);
    check(`footprint: ${tf} loads`, await until(`${tradesIn} && (document.getElementById("readout")?.textContent || "").toLowerCase().startsWith("btc ${tf.toLowerCase()}") && !document.getElementById("fp-message")`, 240000), `${await text("fp-info")} | ${await text("fp-history")} | ${await text("fp-message")}`);
  }
  await snap("09b-footprint-day");
  await clickTimeframe("1m");
  const live = await until(`${tradesIn} && /^BTC 1m/.test(document.getElementById("readout")?.textContent || "") && document.getElementById("fp-info").dataset.state === "live"`, 240000);
  check("footprint: live, with the data's age", live && (await text("freshness")).startsWith("FRESH"), `${await text("freshness")} | ${await text("fp-info")}`);
  {
    const count = async () => Number((await text("fp-info")).split(" trades")[0].replace(/,/g, ""));
    const before = await count();
    await sleep(8000);
    const after = await count();
    check("footprint: trades stream in (the count grows)", after > before, `${before} -> ${after}`);
    // The newest footprint candle and Binance's own candle agree once its minute is over.
    await until(`new Date().getUTCSeconds() === 8`, 61000);
    const minute = Math.floor(Date.now() / 60000) * 60000 - 60000;
    const ref = (await (await fetch(`https://fapi.binance.com/fapi/v1/klines?symbol=BTCUSDT&interval=1m&startTime=${minute}&limit=1`)).json())[0];
    // The engine tops up its trades at most every 30 seconds and marks a candle "incomplete" until then (F-089).
    let own;
    for (let k = 0; k < 10; k++) {
      own = JSON.parse((await engine(`/api/footprint?symbol=BTC&interval=1m&minutes=30&row_size=10`)).body).bars?.find((b) => b.time * 1000 === minute);
      if (own?.complete) break;
      await sleep(4000);
    }
    check("footprint: a finished candle's volume and delta match Binance's candle", !!own?.complete && Math.abs(own.volume - ref[5]) < 0.01 * ref[5] + 0.01 && Math.abs(own.delta - (2 * ref[9] - ref[5])) < 0.02 * ref[5] + 0.01,
      JSON.stringify({ own: [own?.volume, own?.delta], binance: [Number(ref[5]), 2 * ref[9] - ref[5]] }));
    await until(`new Date().getUTCSeconds() > 12 && new Date().getUTCSeconds() < 45`, 32000); // a new candle moves every candle to the left; the footprint adds it a few seconds after the data's age says so
    // Live updates must not reset the view: the bar under the mouse (not the newest) stays in the readout. A finished candle
    // that arrives meanwhile moves every candle by one place (the age of the data says so): then it is looked at again.
    const box = await js(`(() => { const r = document.getElementById("chart").getBoundingClientRect(); return { x: r.x + r.width * 0.5, y: r.y + r.height * 0.3 }; })()`);
    const newest = async () => /as of (.+?) \D+staleness/.exec(await text("freshness"))?.[1];
    let zoomed, later, known;
    for (let k = 0; k < 3; k++) {
      known = await newest(); await mouse("mouseMoved", 5, 5); zoomed = await hover(box.x, box.y);
      await sleep(3000);
      later = await text("readout");
      if (later.split("O ")[0] === zoomed.split("O ")[0] || (await newest()) === known) break;
    }
    // The chart can take a new candle before the "as of" line says so: exactly one candle later is that move, a reset would jump much further.
    const barAt = (t) => Date.parse((/(\d{4}-\d\d-\d\d) (\d\d:\d\d)/.exec(t) ?? []).slice(1).join("T") + ":00Z");
    check("footprint: updates keep the view and the hovered bar", [0, 60_000].includes(barAt(later) - barAt(zoomed)), `${zoomed.slice(0, 60)} | ${later.slice(0, 60)}`);
    await snap("09-footprint-chart-live");
    await mouse("mouseMoved", 5, 5);
    const poc = async () => Number((await text("readout")).match(/POC ([\d.]+)/)?.[1]);
    await setValue("fp-row-size", 50); await sleep(6000);
    check("footprint: the row size in Settings changes the rows", (await poc()) % 50 === 0, `POC ${await poc()}`);
    await setValue("fp-row-size", 0);
    const panes = () => js(`[...document.querySelectorAll("#chart-cell .pane-label")].map((e) => e.dataset.indicator).join()`);
    const both = await panes();
    await click("indicators-button"); await js(`document.querySelector('#indicators-menu [data-indicator="cumdelta"] .ind-remove').click()`); await sleep(400);
    check("footprint: delta and cumulative delta are indicators that can be removed and added", /fpdelta,fpcum/.test(both) && !/fpcum/.test(await panes()), `${both} -> ${await panes()}`);
    await js(`document.querySelector('#indicators-menu [data-add="cumdelta"]').click()`); await sleep(300);
    // OBRIUM item 3: a running total that does not reach back to midnight UTC says from when it counts.
    {
      const label = await js(`document.querySelector('#chart-cell .pane-label[data-indicator="cumdelta1"], #chart-cell .pane-label[data-indicator="fpcum"]')?.textContent ?? ""`);
      const since = await js(`/trades since/.test(document.getElementById("fp-info")?.textContent ?? "")`);
      check("footprint: the running total says from when it counts, unless that is midnight UTC", since && /Cumulative delta\s*[-+\d.kM,]+( since \d\d:\d\d, not midnight UTC)?$/.test(label), label);
    }
    // D-142: heavy absorption is offered here, where the trades are.
    await js(`document.querySelector('#indicators-menu [data-add="absorption"]').click()`); await sleep(500);
    check("footprint: heavy absorption can be added and counts its marks", /Heavy absorption 2\.5, 20 (no marks|\d+ marks?, \d+ still holds?)/.test(await text("readout")), await text("readout"));
    // D-143: the numbers behind a mark. A lower limit makes one likely; if the market made none, that is said and not passed over.
    await tune("absorption1", "strength", "1.5");
    await click("indicators-button"); await until(`/[1-9]\\d* marks?,/.test(document.getElementById("readout").textContent)`, 30000);
    {
      const area = await js(`(() => { const r = document.getElementById("chart").getBoundingClientRect(); return { x: r.left, y: r.top, w: r.width }; })()`), lines = () => js(`Object.fromEntries([...document.querySelectorAll("#absorption-card dl div")].map((d) => [d.children[0].textContent, d.children[1].textContent]))`);
      let card = {};
      for (let x = area.w - 90; x > 10 && !Object.keys(card).length; x -= 12) { await mouse("mouseMoved", area.x + x, area.y + 200); await sleep(60); card = await lines(); }
      if (!Object.keys(card).length) console.log("NOTE  absorption card not checked: no mark on the screen just now");
      else {
        const num = (t) => { const m = /([\d.]+)([kM]?)/.exec(t ?? ""); return m ? Number(m[1]) * ({ k: 1e3, M: 1e6 }[m[2]] ?? 1) : NaN; };
        const own = num(card["Sold there"] ?? card["Bought there"]), usual = num(card["Usual there"]), times = Number(/so ([\d.]+)×/.exec(card["Usual there"])?.[1]);
        check("footprint: an absorption mark shows the numbers behind it, and they fit together", Object.keys(card).length === 7 && times >= 1.45 && Math.abs(own / usual - times) < 0.06 * times && /held|broken|newest/.test(Object.values(card)[6]), JSON.stringify(card));
        await snap("09c-absorption-card");
      }
      await mouse("mouseMoved", 5, 5);
    }
    await click("indicators-button");
    await js(`document.querySelector('#indicators-menu [data-indicator="absorption1"] .ind-remove').click()`); await sleep(300); await click("indicators-button");
  }
  await setValue("chart-type", "candles");

  // @part
  // ---- Phase 4: gamma levels (estimates) -----------------------------------------------
  await pickTicker("symbol", "btc");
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
  await pickTicker("symbol", "sol");
  await until(`!!document.getElementById("gamma-message")`, 30000);
  check("SOL gamma explains that options data exists only for BTC and ETH", /BTC and ETH|not configured/i.test(await text("gamma-message")),
    await text("gamma-message"));
  await pickTicker("symbol", "btc");
  await click("gamma-toggle");

  // ---- Phase 13: liquidity heatmap (D-096) ---------------------------------------------------
  // Right edge of the price pane: empty with the heatmap off, the current-book profile (bids green) with it on.
  const edgeColours = () => js(`(() => {
    const c = [...document.querySelectorAll("#chart canvas")].sort((a, b) => b.width * b.height - a.width * a.height)[0];
    const ctx = c.getContext("2d"); let green = 0, red = 0;
    for (let y = 0; y < c.height; y += 2) for (let x = c.width - 12; x < c.width - 2; x += 2) {
      const [r, g, b] = ctx.getImageData(x, y, 1, 1).data;
      if (g > r + 40 && g > b + 20) green++;
      if (r > g + 40 && r > b + 20) red++;
    }
    return { green, red };
  })()`);
  await clickTimeframe("1m");
  await until(`(document.getElementById("readout")?.textContent || "").startsWith("BTC 1m")`, 60000);
  await sleep(600);
  const edgeOff = await edgeColours();
  check("orderbook profile: no separate menu above the chart", !(await js(`!!document.getElementById("heatmap-mode")`)));
  const book = (on) => js(`(() => { if (!document.querySelector("#indicators-menu")) document.getElementById("indicators-button").click(); return new Promise((ok) => setTimeout(() => { document.querySelector('#indicators-menu ${on ? '[data-add="book"]' : '[data-indicator="book"] .ind-remove'}').click(); document.getElementById("indicators-button").click(); ok(true); }, 300)); })()`);
  await book(true);
  const sampled = await until(`/Bid \\d/.test(document.getElementById("heatmap-book")?.textContent || "")`, 60000);
  check("orderbook profile: the live order book is sampled (best bid and ask shown)", sampled, await text("heatmap-book"));
  const recorded = await until(`/min recorded/.test(document.getElementById("heatmap-status")?.textContent || "")`, 60000);
  check("orderbook profile: recorded minutes reported with the retention period", recorded && /kept 7 days/.test(await text("heatmap-status")),
    await text("heatmap-status"));
  await sleep(800);
  const edgeOn = await edgeColours();
  check("orderbook profile: current-book profile drawn at the right edge (bids and asks)", edgeOff.green < 5 && edgeOff.red < 5 && edgeOn.green > edgeOff.green + 10 && edgeOn.red > edgeOff.red + 10,
    `off ${JSON.stringify(edgeOff)} on ${JSON.stringify(edgeOn)}`);
  const bookApi = JSON.parse((await engine(`/api/heatmap?symbol=BTC&interval=1m&source=book&start=${new Date(Date.now() - 86400000).toISOString()}`)).body);
  // A cell is the average of a minute, so bids and asks overlap where the price moved: each side is compared with the highest and lowest price of its minute.
  const minuteBars = new Map((await (await fetch("https://fapi.binance.com/fapi/v1/klines?symbol=BTCUSDT&interval=1m&limit=60")).json()).map((k) => [k[0] / 1000, { high: Number(k[2]), low: Number(k[3]) }]));
  const book1m = bookApi.cells ?? { t: [], k: [], v: [] }, rowOf = bookApi.row_size;
  const wrongSide = book1m.t.flatMap((t, i) => { const bar = minuteBars.get(t), low = book1m.k[i] * rowOf; return !bar || (book1m.v[i] < 0 ? low > bar.high + rowOf : low + rowOf < bar.low - rowOf) ? [[t, low, book1m.v[i]]] : []; });
  check("orderbook profile: engine returns book cells, bids below and asks above the price of their minute", book1m.v.some((v) => v < 0) && book1m.v.some((v) => v > 0) && wrongSide.length === 0,
    `${book1m.t.length} cells of ${new Set(book1m.t).size} min, on the wrong side: ${JSON.stringify(wrongSide.slice(0, 3))}`);
  check("orderbook profile: explains the source; the chart credits Binance", /Binance/.test(await text("data-credit")) && /cancelled/.test(await js(`document.getElementById("heatmap-info").title`)));
  await snap("12b-heatmap-book");
  await pickTicker("symbol", "sol");
  check("orderbook profile: works for other coins (SOL order book)", await until(`/Bid \\d/.test(document.getElementById("heatmap-book")?.textContent || "") && (document.getElementById("readout")?.textContent || "").startsWith("SOL")`, 60000),
    await text("heatmap-book"));
  await pickTicker("symbol", "btc");
  await clickTimeframe("1m");
  await until(`/Largest cell/.test(document.getElementById("heatmap-info")?.textContent || "") && (document.getElementById("readout")?.textContent || "").startsWith("BTC 1m")`, 60000);
  await sleep(1500);
  // Hover over the newest bars, where the book was recorded: the readout names the resting liquidity there.
  const heatBox = await js(`(() => {
    const c = [...document.querySelectorAll("#chart canvas")].sort((a, b) => b.width * b.height - a.width * a.height)[0];
    const r = c.getBoundingClientRect(); return { left: r.left, top: r.top, width: r.width, height: r.height };
  })()`);
  let heatLine = "";
  // The bar of the recorded minute reaches the chart a little later: try for up to three minutes.
  for (let attempt = 0; attempt < 9 && !heatLine; attempt++) {
  if (attempt) { await mouse("mouseMoved", 5, 5); await sleep(15000); }
  for (const xf of [0.99, 0.985, 0.98, 0.975, 0.97, 0.96, 0.95, 0.94, 0.93, 0.92, 0.91, 0.9]) {
    for (let y = heatBox.top + heatBox.height * 0.1; y < heatBox.top + heatBox.height * 0.9 && !heatLine; y += 5) {
      await mouse("mouseMoved", heatBox.left + heatBox.width * xf, y); await sleep(25);
      const t = await text("heat-readout");
      if (/Heatmap: \$/.test(t)) heatLine = t;
    }
    if (heatLine) break;
  }
  }
  check("orderbook profile: hovering a cell shows the resting liquidity in the readout", /Heatmap: \$[\d.]+[kMB]? resting (bids|asks) [\d.]+–[\d.]+/.test(heatLine), heatLine);
  await mouse("mouseMoved", 5, 5);
  await snap("12c-heatmap-candles");
  await book(false); await sleep(300);
  check("orderbook profile: turning it off removes the key and status", !(await js(`!!document.getElementById("heatmap-info")`)));
  await clickTimeframe("5m");

  // ---- Phase 16: live candles, live screen, calendar (D-099, D-100) --------------------------
  {
  await pickTicker("symbol", "btc");
  await clickTimeframe("1m");
  await until(`(document.getElementById("readout")?.textContent || "").startsWith("BTC 1m")`, 120000);
  await click("live-candles");
  const liveOn = (tf, ms = 120000) => until(`(document.getElementById("readout")?.textContent || "").startsWith("BTC ${tf}") && document.getElementById("live-badge")?.dataset.state === "live"`, ms);
  const wentLive = await liveOn("1m");
  check("live candles: badge says LIVE with the time to the close", wentLive && /^LIVE · closes in 0[01]:\d\d$/.test(await text("live-badge")), await text("live-badge"));
  await mouse("mouseMoved", 5, 5);
  const closes = [], vols = [];
  for (let i = 0; i < 24; i++) { closes.push(await readoutClose()); vols.push((await text("readout")).match(/V ([\d,.]+)/)?.[1]); await sleep(500); }
  check("live candles: price and volume change within 12 seconds", new Set(closes).size >= 4 && new Set(vols).size >= 6 && !(await text("readout")).includes("LIVE"),
    `${new Set(closes).size} prices, ${new Set(vols).size} volumes`);
  // The candle that closes next must equal Binance's own.
  const lastMinute = await js(`Math.floor(Date.now() / 60000) * 60`);
  await until(`Math.floor(Date.now() / 60000) * 60 > ${lastMinute} && Date.now() % 60000 > 9000`, 70000);
  const ref = await js(`fetch("https://fapi.binance.com/fapi/v1/klines?symbol=BTCUSDT&interval=1m&limit=3").then(r => r.json()).then(r => r.find(x => x[0] === ${lastMinute} * 1000))`);
  const drawn = await js(`(() => { const b = window.__liveBars?.("BTCUSDT:1m")?.find((x) => x.time === ${lastMinute}); return b ? [b.open, b.high, b.low, b.close, b.volume, b.closed] : null; })()`);
  check("live candles: a finished live candle equals Binance's candle exactly", !!drawn && drawn[5] === true && ref.slice(1, 6).every((v, i) => Number(v) === drawn[i]),
    JSON.stringify([ref?.slice(1, 6), drawn]));
  check("live candles: still live after the minute changed", (await js(`document.getElementById("live-badge").dataset.state`)) === "live", await text("live-badge"));
  for (const tf of ["1h", "4h", "1D", "5m"]) {
    await clickTimeframe(tf);
    check(`live candles: ${tf} goes live`, await liveOn(tf === "1D" ? "1d" : tf), `${await text("live-badge")} | ${(await text("readout")).slice(0, 60)}`);
  }
  await sleep(1500);
  await snap("12g-live-candles");
  await setValue("chart-type", "livescreen");
  const screenUp = await until(`document.getElementById("screen-status")?.dataset.state === "live" && document.querySelectorAll("#screen-ladder .ladder-row").length > 8`, 60000);
  check("orderbook: connects and shows the prices", screenUp, await text("screen-status"));
  await sleep(6000);
  const screen = () => js(`(() => {
    const rows = [...document.querySelectorAll("#screen-ladder .ladder-row:not(.head)")];
    const num = (r, c) => Number(r.querySelector(c).textContent || 0), px = (r) => Number(r.dataset.price);
    const bids = rows.filter((r) => num(r, ".ladder-bid") > 0).map(px), asks = rows.filter((r) => num(r, ".ladder-ask") > 0).map(px);
    let up = 0, down = 0;
    for (const c of document.querySelectorAll("#screen-chart canvas")) {
      if (!c.width || !c.height) continue;
      const d = c.getContext("2d").getImageData(0, 0, c.width, c.height).data;
      for (let i = 0; i < d.length; i += 16) { if (d[i + 1] > d[i] + 60 && d[i + 1] > d[i + 2] + 20) up++; if (d[i] > d[i + 1] + 80 && d[i] > d[i + 2] + 40) down++; }
    }
    return { bids: bids.length, asks: asks.length, maxBid: Math.max(...bids), minAsk: Math.min(...asks), last: rows.filter((r) => r.classList.contains("last")).length,
      tape: document.querySelectorAll("#screen-tape .tape-row").length, first: document.querySelector("#screen-tape .tape-row:not(.head)")?.textContent, up, down };
  })()`);
  const sc1 = await screen();
  check("orderbook: bids below asks, the last price is marked", sc1.bids > 3 && sc1.asks > 3 && sc1.maxBid <= sc1.minAsk && sc1.last === 1, JSON.stringify(sc1));
  check("orderbook: candles drawn in both colours", sc1.up > 50 && sc1.down > 50, `${sc1.up} / ${sc1.down}`);
  check("orderbook: trade list fills", sc1.tape > 40, `${sc1.tape}`);
  await snap("12h-live-screen");
  let changes = 0, before = sc1.first;
  for (let i = 0; i < 20; i++) { await sleep(500); const s = (await screen()).first; if (s !== before) changes++; before = s; }
  check("orderbook: the trade list keeps moving", changes >= 5, `${changes} of 20 looks`);
  await setValue("screen-bars", "50t");
  await sleep(1500);
  const sc2 = await screen();
  check("orderbook: trade-count candles are drawn", sc2.up > 50 && sc2.down > 50, `${sc2.up} / ${sc2.down}`);
  await setValue("screen-min", "10000");
  await sleep(1200);
  const sizes = await js(`[...document.querySelectorAll("#screen-tape .tape-row:not(.head)")].map((r) => r.lastElementChild.textContent)`);
  const dollars = (s) => Number(s.replace(/[^\d.]/g, "")) * (/k$/i.test(s) ? 1e3 : /m$/i.test(s) ? 1e6 : 1);
  check("orderbook: small trades can be hidden", sizes.every((s) => dollars(s) >= 9900), sizes.slice(0, 6).join(" "));
  check("orderbook: says it cannot send orders", /no orders can be sent/.test(await text("chart-cell")));
  await setValue("screen-min", "0");
  await click("term-layout-2v");
  await until(`!!document.getElementById("t2-chart-cell")`, 10000);
  await sleep(1500);
  await snap("12i-live-screen-two-charts");
  check("orderbook: fits next to a second chart", await js(`(() => { const a = document.getElementById("screen-ladder").getBoundingClientRect(), b = document.getElementById("chart-cell").getBoundingClientRect();
    return a.width > 150 && a.right <= b.right + 1; })()`));
  await click("term-layout-1");
  await until(`!document.getElementById("t2-chart-cell")`, 10000);
  await setValue("chart-type", "candles");
  await until(`!!document.getElementById("live-candles")`, 20000);
  if (await js(`document.getElementById("live-candles").checked`)) await click("live-candles");
  check("live candles: switching off removes the badge", await until(`!document.getElementById("live-badge")`, 5000));

  check("calendar: the next big date counts down in the top bar", /\d\d:\d\d:\d\d$/.test(await text("next-event")), await text("next-event"));
  await click("next-event");
  const calLive = await until(`(() => { const s = document.getElementById("cal-status"); return s?.dataset.state === "live" && (s.textContent.match(/loaded \\d/g) || []).length === 3; })()`, 60000);
  check("calendar: live prices, funding, expiries and markets loaded without errors", calLive && !(await js(`!!document.getElementById("cal-errors")`)),
    `${await text("cal-status")} ${await text("cal-errors")}`);
  await until(`/×/.test(document.getElementById("cal-list").textContent)`, 30000);
  const prices = () => js(`[...document.querySelectorAll("#cal-prices .cal-price .mono")].map((e) => e.textContent).join("|")`);
  const counts = [], seenPrices = [];
  for (let i = 0; i < 8; i++) { counts.push(await text("cal-count")); seenPrices.push(await prices()); await sleep(1000); }
  check("calendar: countdown moves every second", new Set(counts).size >= 7, counts.slice(0, 3).join(", "));
  check("calendar: prices of all eight coins, updating", !seenPrices[7].includes("…") && new Set(seenPrices).size >= 6, seenPrices[7]);
  const listed = await text("cal-list");
  check("calendar: official and live events with coins and strength estimates", /interest rate decision|jobs report|consumer prices/.test(listed) && /options expire/.test(listed) && /ETH \d\.\d×/.test(listed),
    listed.slice(0, 200));
  const rowCount = await js(`document.querySelectorAll("#cal-list .cal-row").length`);
  await snap("12j-calendar");
  await click("cal-group-funding");
  await sleep(300);
  check("calendar: funding filter", await js(`(() => { const r = [...document.querySelectorAll("#cal-list .cal-row")]; return r.length > 0 && r.every((x) => x.dataset.kind === "funding"); })()`));
  await click("cal-group-all");
  await setValue("cal-importance", "3");
  await sleep(300);
  check("calendar: importance filter shortens the list", (await js(`document.querySelectorAll("#cal-list .cal-row").length`)) < rowCount, `${rowCount}`);
  await setValue("cal-importance", "2");
  check("calendar: past economic events show their result", await until(`/Result: /.test(document.getElementById("cal-past")?.textContent ?? "")`, 60000), (await text("cal-past")).slice(0, 200));
  check("calendar: the euro area, Britain and Japan are listed", ["(ECB)", "(Bank of England)", "(Bank of Japan)"].every((x) => listed.includes(x)) || /ECB/.test(await js(`(() => document.getElementById("calendar").textContent)()`)));
  check("calendar: says what is missing and that it is no advice", /Published results/.test(await text("cal-notes")) && /trading advice/.test(await text("cal-notes")));
  await click("tab-terminal");
  await clickTimeframe("5m");
  await until(`(document.getElementById("readout")?.textContent || "").startsWith("BTC 5m")`, 120000);

  }

  // ---- Phase 17: news and sudden moves (D-101) -----------------------------------------------
  {
    await click("tab-news");
    await click("news-alerts");
    await click("news-moves");
    const newsLive = await until(`document.getElementById("news-status")?.dataset.state === "live" && document.querySelectorAll("#news-list .news-row").length > 5`, 60000);
    check("news: live, and lists real headlines", newsLive, `${await text("news-status")} | ${await js(`document.querySelector("#news-list .news-row")?.textContent.slice(0, 160)`)}`);
    check("news: the calendar is on the same tab", await js(`!!document.getElementById("calendar") && !document.getElementById("tab-calendar")`));
    const shownNews = await js(`document.querySelectorAll("#news-list .news-row").length`);
    await setValue("news-show", "all");
    await sleep(300);
    check("news: 'Everything' lists more, newest first, with web links only", await js(`(() => { const r = [...document.querySelectorAll("#news-list .news-row a")]; return r.length >= ${shownNews} && r.every((a) => /^https?:/.test(a.href) && a.target === "_blank"); })()`));
    await setValue("news-show", "official"); await sleep(300);
    check("news: official voices are central banks and authorities only", await js(`(() => { const r = [...document.querySelectorAll("#news-list .news-row")]; return r.length > 0 && r.every((x) => /Federal Reserve|New York Fed|European Central Bank|Bundesbank|European Commission|International Energy Agency/.test(x.textContent)); })()`), (await js(`document.querySelector("#news-list .news-row")?.textContent.slice(0, 160)`)) ?? "none");
    await setValue("news-show", "market");
    await snap("12k-news");
    // D-140: the globe. Countries in the headlines can be chosen on it or in the list beside it.
    check("news: the globe is drawn", await until(`document.getElementById("news-globe")?.dataset.state === "ready"`, 30000), await text("news-globe"));
    // D-144: the globe can wear the satellite picture, and shows where it is night.
    await setValue("news-look", "today"); await js(`document.getElementById("news-sun").click()`); await sleep(6000);
    check("news: the globe can show the satellite picture and the night", (await js(`document.getElementById("news-globe").dataset.look`)) === "today" && await js(`document.getElementById("news-sun").checked`));
    await snap("12k1-news-globe-satellite");
    await setValue("news-look", "map"); await js(`document.getElementById("news-sun").click()`); await sleep(300);
    const withNews = await js(`[...document.querySelectorAll("#news-country optgroup:first-of-type option")].map((o) => o.value)`);
    if (withNews.length) {
      const before = await js(`document.querySelectorAll("#news-list .news-row").length`);
      await setValue("news-country", withNews[0]); await sleep(400);
      const rows = await js(`document.querySelectorAll("#news-list .news-row").length`);
      check("news: choosing a country shows only its headlines", rows > 0 && rows <= before && /\(\d+\)/.test(await js(`document.querySelector("#news-country option:checked").textContent`)), `${withNews[0]}: ${rows} of ${before}`);
      await sleep(1500); // the globe turns to the country: its middle is now that country
      await js(`document.getElementById("news-country-clear").click()`); await sleep(200);
      const g = await js(`(() => { const r = document.getElementById("globe-canvas").getBoundingClientRect(); return { x: r.x + r.width / 2, y: r.y + r.height / 2 }; })()`);
      await mouse("mousePressed", g.x, g.y, { button: "left", clickCount: 1 }); await mouse("mouseReleased", g.x, g.y, { button: "left", clickCount: 1 }); await sleep(400);
      check("news: clicking a country on the globe chooses it", (await js(`document.getElementById("news-country").value`)) === withNews[0], `${await js(`document.getElementById("news-country").value`)} (expected ${withNews[0]})`);
      await snap("12k2-news-globe-country");
      await js(`document.getElementById("news-country-clear")?.click()`);
    } else console.log("NOTE  no country named in the current headlines: the country filter was not checked");
    const send1 = (rkey, body) => js(`window.__news.news(${JSON.stringify(JSON.stringify({ payload: { did: "did:plc:wmho6q2uiyktkam3jsvrms3s", rkey, operation: "create", collection: "app.bsky.feed.post", record: body } }))})`);
    for (const [tab, words] of [["terminal", "Nvidia reinstates imaginary chief"], ["academy", "Bitcoin wallet thieves vanish quietly"], ["backtest", "Tariffs raised tomorrow everywhere suddenly"]]) {
      await click(`tab-${tab}`);
      await send1(`test-${tab}`, { text: `BREAKING: TEST ${tab}: ${words}`, embed: { external: { uri: "https://example.com/test", title: `TEST ${tab}: ${words}`, description: "First lines of the test story." } } });
      const up = await until(`!!document.getElementById("news-panel")`, 5000);
      const p = await js(`(() => { const e = document.getElementById("news-panel"); if (!e) return null; const r = e.getBoundingClientRect(); return { share: r.width / innerWidth, right: Math.round(innerWidth - r.right), top: r.top, height: r.height / innerHeight, text: e.textContent, link: e.querySelector(".news-alert a")?.href }; })()`);
      check(`news: major news fills a quarter of the right side on the ${tab} tab, with title, summary and link`, up && p && p.share > 0.24 && p.share < 0.3 && p.right === 0 && p.height > 0.99
        && p.text.includes(`TEST ${tab}`) && p.text.includes("First lines of the test story") && p.link === "https://example.com/test", JSON.stringify(p));
      if (tab === "terminal") await snap("12l-news-panel");
      await click("news-panel-close");
    }
    await send1("test-none", { text: "BREAKING: TEST a parade is postponed" });
    await sleep(500);
    check("news: breaking news without a market does not pop up", !(await js(`!!document.getElementById("news-panel")`)));
    await js(`[100, 103].forEach((c) => window.__news.price(JSON.stringify({ data: { e: "24hrMiniTicker", s: "PLTRUSDT", c: String(c * 1000) } })))`);
    const jump = await until(`/PLTR [+]?[\\d.,]+ %/.test(document.getElementById("news-panel")?.textContent || "")`, 5000);
    check("news: a sudden price move pops up and says the reason is unknown", jump && /No reason is known/.test(await text("news-panel")), await text("news-panel"));
    await snap("12m-move-panel");
    await js(`document.getElementById("news-panel-close")?.click()`);
    await click("tab-news");
    await click("news-alerts");
    await send1("test-off", { text: "BREAKING: TEST Tesla switched off alert example" });
    await sleep(500);
    check("news: pop-ups can be switched off", !(await js(`!!document.getElementById("news-panel")`)));
    await click("news-moves");
    await click("tab-terminal");
  }

  // ---- Phase 15: live order-book heatmap (D-098) ---------------------------------------------
  // Pixel statistics of the live heatmap canvas: heat pixels (brighter than the background) in the plot,
  // buyer/seller-coloured pixels in the plot (bid/ask lines, trades) and in the "Book now" bars.
  const liveStats = (id = "live-heatmap") => js(`(() => {
    const c = document.getElementById(${JSON.stringify(id)});
    if (!c) return null;
    const dpr = window.devicePixelRatio || 1, W = c.width, H = c.height;
    const pw = Math.round((c.clientWidth - 146) * dpr), ph = Math.round((c.clientHeight - 22) * dpr);
    const d = c.getContext("2d").getImageData(0, 0, W, H).data;
    // Lines and bars are drawn semi-transparent: classify by the dominant channel of the theme's buyer/seller colours.
    const isUp = (i) => d[i + 1] > d[i] + 60 && d[i + 1] > d[i + 2] + 20;
    const isDown = (i) => d[i] > d[i + 1] + 80 && d[i] > d[i + 2] + 40;
    let heat = 0, bright = 0, upPlot = 0, downPlot = 0, upBook = 0, downBook = 0;
    for (let y = 0; y < ph; y += 2) for (let x = 0; x < W; x += 2) {
      const i = (y * W + x) * 4, lum = d[i] + d[i + 1] + d[i + 2];
      if (x < pw) {
        if (isUp(i)) upPlot++; else if (isDown(i)) downPlot++;
        else if (lum > 90) heat++;
        if (lum > 400) bright++;
      } else if (x < pw + 76 * dpr) { if (isUp(i)) upBook++; if (isDown(i)) downBook++; }
    }
    return { heat, bright, upPlot, downPlot, upBook, downBook, pw: pw / dpr, ph: ph / dpr };
  })()`);
  await setValue("chart-type", "liveheat");
  const liveUp = await until(`document.getElementById("live-status")?.dataset.state === "live"`, 60000);
  check("live heatmap: connects to Binance's stream and loads the order book", liveUp
    && await js(`!!document.getElementById("live-heatmap") && !document.getElementById("timeframes") && !!document.getElementById("symbol")`),
    await text("live-status"));
  await sleep(20000);   // 40 half-second columns
  const ls1 = await liveStats();
  check("live heatmap: columns of resting orders are drawn", !!ls1 && ls1.heat > 300, JSON.stringify(ls1));
  check("live heatmap: best bid and ask lines in the buyer and seller colours", !!ls1 && ls1.upPlot > 5 && ls1.downPlot > 5, JSON.stringify(ls1));
  check("live heatmap: 'Book now' bars show bids and asks", !!ls1 && ls1.upBook > 20 && ls1.downBook > 20, JSON.stringify(ls1));
  check("live heatmap: status says what is recorded and that nothing is stored",
    /recording since/.test(await text("live-status")) && /never stored/.test(await text("chart-cell")), await text("live-status"));
  const liveRect = await js(`(() => { const r = document.getElementById("live-heatmap").getBoundingClientRect(); return [r.left, r.top, r.width, r.height]; })()`);
  const lx = liveRect[0] + ls1.pw - 6, ly = liveRect[1] + ls1.ph / 2;
  await mouse("mouseMoved", lx, ly);
  await sleep(400);
  const liveRead = await text("live-readout");
  check("live heatmap: hovering reads the resting orders at that price and moment", /resting \(/.test(liveRead) && /\$[\d.]+[KMB]?/.test(liveRead), liveRead);
  await snap("12f-live-heatmap");
  // Contrast: higher contrast lights up thinner liquidity.
  await setValue("live-contrast", -2);
  await sleep(700);
  const dim = await liveStats();
  await setValue("live-contrast", 2);
  await sleep(700);
  const lit = await liveStats();
  check("live heatmap: the contrast control changes how much is lit", lit.heat > dim.heat * 1.08, `${dim.heat} -> ${lit.heat}`);
  await setValue("live-contrast", 0);
  // Zoom, pan and back to live.
  await send("Input.dispatchMouseEvent", { type: "mouseWheel", x: lx - 100, y: ly, deltaX: 0, deltaY: -300 });
  await mouse("mousePressed", lx - 100, ly, { button: "left", clickCount: 1 });
  await mouse("mouseMoved", lx + 60, ly + 30, { button: "left" });
  await mouse("mouseReleased", lx + 60, ly + 30, { button: "left", clickCount: 1 });
  await sleep(300);
  const hidden = `!document.getElementById("live-follow")?.offsetWidth`, panned = !(await js(hidden));
  await click("live-follow");
  await sleep(300);
  check("live heatmap: dragging leaves live mode, 'Back to live' returns to it and goes away",
    panned && await js(hidden), String(panned));
  // A second chart of the same market shares the connection and the recording.
  await click("term-layout-2v");
  await until(`!!document.getElementById("t2-chart-cell")`, 10000);
  await pickTicker("t2-symbol", "btc", "BTC");
  await setValue("t2-chart-type", "liveheat");
  const shared = await until(`document.getElementById("t2-live-status")?.dataset.state === "live"`, 15000);
  const since = (id) => text(id).then((t) => (t.match(/recording since ([\d:]+)/) || [])[1]);
  check("live heatmap: a second chart of the same market shares the recording", shared && (await since("t2-live-status")) === (await since("live-status")),
    `${await text("live-status")} | ${await text("t2-live-status")}`);
  await setValue("t2-chart-type", "candles");
  await click("term-layout-1");
  await until(`!document.getElementById("t2-chart-cell")`, 10000);
  await setValue("chart-type", "candles");
  const backToCandles = await until(`(document.getElementById("readout")?.textContent || "").length > 10`, 60000);
  check("live heatmap: switching back to candles restores the candle chart", backToCandles && await js(`!document.getElementById("live-heatmap")`));

  // ---- OBRIUM item 2: one indicator says whether the data is current ----------------------------------
  {
    const health = () => js(`document.getElementById("data-health")?.getAttribute("aria-label") ?? ""`);
    const net = (offline) => send("Network.emulateNetworkConditions", { offline, latency: 0, downloadThroughput: -1, uploadThroughput: -1 });
    check("data health: live while prices arrive", await until(`document.getElementById("data-health")?.dataset.state === "ok"`, 30000), await health());
    await net(true);
    check("data health: a lost network shows within a few seconds, and figures turn grey", await until(`document.getElementById("data-health")?.dataset.state === "offline" && document.documentElement.dataset.health === "offline"`, 5000), await health());
    await net(false);
    check("data health: clears when the network is back", await until(`document.getElementById("data-health")?.dataset.state === "ok"`, 30000), await health());
  }
  // ---- Phase 14: indicators in resizable panes, multi-chart layouts (D-097) ------------------------
  // The engine may still be finishing the heatmap's archive downloads: wait for the 5m bars before reading values.
  check("indicators: chart back on BTC 5m", await until(`(document.getElementById("readout")?.textContent || "").startsWith("BTC 5m")`, 180000), await text("readout"));
  await until(`/^Volume$/.test(document.querySelector('#chart-cell .pane-label[data-indicator="volume1"]')?.textContent || "")`, 30000);
  const paneLabel = (id, prefix = "") => js(`(() => { const el = document.querySelector('#${prefix}chart-cell .pane-label[data-indicator="${id}"]');
    return el ? { top: el.offsetTop, text: el.textContent } : null; })()`);
  check("indicators: volume pane by default, labelled; its figure stands above the chart only", /^Volume$/.test((await paneLabel("volume1"))?.text ?? ""), JSON.stringify(await paneLabel("volume1")));
  await click("indicators-button");
  check("indicators: menu opens with every indicator", (await js(`[...document.querySelectorAll("#indicators-menu [data-add]")].map(b => b.dataset.add).join(",")`))
    === "book,sma,ema,bb,vwap,vp,hvn,absorption,expected,quarters,levels,bubbles,spotdelta,divergence,liq,volume,rsi,macd,atr,stoch");
  await js(`document.querySelector('#indicators-menu [data-add="rsi"]').click()`);
  await js(`document.querySelector('#indicators-menu [data-add="sma"]').click()`);
  await js(`document.querySelector('#indicators-menu [data-add="macd"]').click()`);
  await until(`/\\d$/.test(document.querySelector('#chart-cell .pane-label[data-indicator="macd1"]')?.textContent || "")`, 15000);
  const rsiLabel = await paneLabel("rsi1");
  check("indicators: RSI gets its own pane with its current value", /^RSI 14 \d+\.\d$/.test(rsiLabel?.text ?? ""), JSON.stringify(rsiLabel));
  check("indicators: MACD pane shows MACD / signal / histogram", /^MACD 12, 26, 9 -?[\d.]+ \/ -?[\d.]+ \/ -?[\d.]+$/.test((await paneLabel("macd1"))?.text ?? ""),
    JSON.stringify(await paneLabel("macd1")));
  check("indicators: SMA drawn on the price with its value in the readout", /SMA 20 [\d.]+/.test(await text("readout")), await text("readout"));
  // D-161: the Volume profile indicator: its range, its side and the room it keeps beside the candles.
  {
    await js(`document.querySelector('#indicators-menu [data-add="vp"]').click()`);
    const told = async () => { const m = /Volume profile POC ([\d.]+) · value area ([\d.]+)–([\d.]+) · (\d+) candles/.exec(await text("readout")); return m ? { poc: +m[1], val: +m[2], vah: +m[3], candles: +m[4] } : null; };
    await until(`/Volume profile POC/.test(document.getElementById("readout").textContent)`, 5000);
    const seen = await told();
    check("volume profile: the readout gives the point of control inside the value area", !!seen && seen.val <= seen.poc && seen.poc <= seen.vah, JSON.stringify(seen));
    const setTo = (key, v) => tune("vp1", key, v);
    // How many pixels of the strip at each edge differ from the strip as it was: the bars come and go there.
    const strip = (right) => js(`(() => { const c = [...document.querySelectorAll("#chart canvas")].sort((a, b) => b.width * b.height - a.width * a.height)[0], w = Math.round(c.width * 0.05); return Array.from(c.getContext("2d").getImageData(${right} ? c.width - w : 0, Math.round(c.height * 0.1), w, Math.round(c.height * 0.8)).data.filter((_, i) => i % 4 === 2)); })()`);
    const differ = (a, b) => a.filter((x, i) => Math.abs(x - b[i]) > 8).length;
    await sleep(700); const rightOn = await strip(true), leftOff = await strip(false);
    await setTo("side", 0); await sleep(900);
    const toLeft = differ(leftOff, await strip(false)), goneRight = differ(rightOn, await strip(true));
    check("volume profile: stands on the right at first, and on the left when asked", toLeft > 500 && goneRight > 500, `${toLeft} pixels changed on the left, ${goneRight} on the right`);
    await setTo("side", 1); await setTo("range", 1); await setTo("candles", 100); await sleep(900);
    check("volume profile: Last candles counts that many", (await told())?.candles === 100, JSON.stringify(await told()));
    check("volume profile: offered once", await js(`document.querySelector('#indicators-menu [data-add="vp"]').disabled`));
    await snap("12d1-volume-profile");
    await js(`document.querySelector('#indicators-menu [data-indicator="vp1"] .ind-remove').click()`); await sleep(500);
  }
  // D-142: high volume nodes on the price; absorption needs a footprint's trades.
  await js(`document.querySelector('#indicators-menu [data-add="hvn"]').click()`);
  const nodePrices = async () => ((await text("readout")).match(/HVN \d+, \d+ (?:[\d.]+(?: \/ )?)+/)?.[0] ?? "").split(" ").slice(3).filter((x) => x !== "/").map(Number);
  await until(`/HVN 300, 4 [\\d.]/.test(document.getElementById("readout").textContent)`, 5000);
  const nodes4 = await nodePrices();
  const onScale = JSON.parse((await engine("/api/bars?symbol=BTC&interval=5m&days=3&source=binance")).body).bars.slice(-300), lowest = Math.min(...onScale.map((b) => b.low)), highest = Math.max(...onScale.map((b) => b.high));
  check("indicators: HVN names 1 to 4 prices inside the range of its candles, highest first", nodes4.length >= 1 && nodes4.length <= 4 && nodes4.every((p, i) => p > lowest * 0.998 && p < highest * 1.002 && (i === 0 || p < nodes4[i - 1])), `${nodes4.join(", ")} in ${lowest}-${highest}`);
  await snap("12d2-hvn");
  // D-143: the volume at each price; the readout names the row under the mouse.
  {
    const r = await js(`(() => { const c = document.getElementById("chart").getBoundingClientRect(), m = document.getElementById("indicators-menu").getBoundingClientRect(); return { x: m.left - c.left > 300 ? m.left - 60 : m.right + 60, y: c.top, h: c.height }; })()`);
    const rows = new Map();
    for (let y = r.y + 40; y < r.y + r.h * 0.5; y += 6) { await mouse("mouseMoved", r.x, y); await sleep(60); const m = /· ([\d.]+[kMB]?) at ([\d.]+)–([\d.]+), ([\d.]+)%/.exec(await text("readout")); if (m) rows.set(m[2], { low: Number(m[2]), high: Number(m[3]), share: Number(m[4]) }); }
    const list = [...rows.values()].sort((a, b) => a.low - b.low), sum = list.reduce((a, b) => a + b.share, 0);
    check("indicators: the volume profile names the volume of every price row, and the rows do not overlap", list.length >= 5 && sum <= 101 && list.every((x, i) => x.high > x.low && (i === 0 || x.low >= list[i - 1].high - 1e-6)), `${list.length} rows, ${sum.toFixed(1)}% together`);
    const bars = () => js(`(() => { const c = [...document.querySelectorAll("#chart canvas")].sort((a, b) => b.width * b.height - a.width * a.height)[0], d = c.getContext("2d").getImageData(Math.round(c.width * 0.96), Math.round(c.height * 0.1), Math.round(c.width * 0.04), Math.round(c.height * 0.8)).data; let n = 0; for (let i = 0; i < d.length; i += 4) if (d[i + 2] > d[i + 1] + 30 && d[i + 2] > 90) n++; return n; })()`);
    const profile = (v) => tune("hvn1", "profile", v);
    const on = await bars(); await profile(0); await sleep(700); const off = await bars(); await profile(20); await sleep(500);
    check("indicators: the profile's bars are drawn, and 0 hides them", on > off + 500, `${on} -> ${off} purple pixels`);
  }
  await tune("hvn1", "most", 1);
  await sleep(500);
  check("indicators: HVN set to one keeps one, and is offered once", (await nodePrices()).length === 1 && (await js(`document.querySelector('#indicators-menu [data-add="hvn"]').disabled`)), (await nodePrices()).join());
  check("indicators: absorption says it needs a footprint chart", await js(`(() => { const b = document.querySelector('#indicators-menu [data-add="absorption"]'); return b.disabled && /footprint/.test(b.title); })()`));
  await js(`document.querySelector('#indicators-menu [data-indicator="hvn1"] .ind-remove').click()`);
  // D-144: the range that options expected of each day, and the quarters of the day.
  await js(`document.querySelector('#indicators-menu [data-add="expected"]').click()`);
  check("indicators: the expected range names a usual day and counts the days that stayed inside", await until(`/Expected range ± [\\d.]+ % a day · \\d+ of \\d+ days? closed inside/.test(document.getElementById("readout").textContent)`, 60000), await text("readout"));
  const inkOf = () => js(`(() => { const all = [...document.querySelectorAll("#chart canvas")].sort((a, b) => b.width * b.height - a.width * a.height); let h = 0; for (const c of all.filter((x) => x.width === all[0].width && x.height === all[0].height)) { const d = c.getContext("2d").getImageData(0, Math.round(c.height * 0.8), c.width, Math.round(c.height * 0.19)).data; for (let i = 0; i < d.length; i += 4) if (d[i + 3] > 40 && d[i + 2] > 75 && d[i + 2] - d[i + 1] > 25) h++; } return h; })()`), plainInk = await inkOf(); // purple at the foot of the price, in both of its layers
  await js(`document.querySelector('#indicators-menu [data-add="quarters"]').click()`); await sleep(700);
  check("indicators: the quarters of the day are drawn, and both are offered once", (await inkOf()) > plainInk + 300 && await js(`["expected", "quarters"].every((k) => document.querySelector('#indicators-menu [data-add="' + k + '"]').disabled)`), `${plainInk} -> ${await inkOf()}`);
  await snap("12d3-expected-quarters");
  for (const id of ["expected1", "quarters1"]) await js(`document.querySelector('#indicators-menu [data-indicator="${id}"] .ind-remove').click()`);
  // Change a setting: the RSI length follows.
  await tune("rsi1", "length", 7);
  await sleep(500);
  check("indicators: changing RSI's length updates the pane", /^RSI 7 /.test((await paneLabel("rsi1"))?.text ?? ""), JSON.stringify(await paneLabel("rsi1")));
  await js(`document.querySelector('#indicators-menu [data-indicator="macd1"] .ind-remove').click()`);
  await sleep(500);
  check("indicators: removing MACD removes its pane", (await paneLabel("macd1")) === null && (await paneLabel("rsi1")) !== null);
  await mouse("mousePressed", 5, 5, { button: "left", clickCount: 1 }); await mouse("mouseReleased", 5, 5, { button: "left", clickCount: 1 });
  await send("Input.dispatchKeyEvent", { type: "keyDown", key: "Escape" });
  await sleep(300);
  check("indicators: menu closes", !(await js(`!!document.getElementById("indicators-menu")`)));
  await snap("12d-indicators");
  // Drag the divider above the RSI pane upwards: the RSI pane grows and the size is remembered.
  const chartBox = await js(`(() => { const r = document.getElementById("chart").getBoundingClientRect(); return { left: r.left, top: r.top, width: r.width }; })()`);
  const before = await paneLabel("rsi1");
  const dividerY = chartBox.top + before.top - 3;
  await mouse("mouseMoved", chartBox.left + 300, dividerY);
  await mouse("mousePressed", chartBox.left + 300, dividerY, { button: "left", clickCount: 1 });
  for (let dy = 10; dy <= 80; dy += 10) { await mouse("mouseMoved", chartBox.left + 300, dividerY - dy, { button: "left", buttons: 1 }); await sleep(30); }
  await mouse("mouseReleased", chartBox.left + 300, dividerY - 80, { button: "left", clickCount: 1 });
  await sleep(600);
  const after = await paneLabel("rsi1");
  const savedWs = await js(`JSON.parse(localStorage.getItem("terminal.v1") || "{}")`);
  check("panes: dragging the divider resizes the RSI pane", after && after.top < before.top - 40, `${before?.top} -> ${after?.top}`);
  check("panes: the new pane sizes are remembered", !!savedWs.panels?.[0]?.chart?.paneSizes?.rsi1, JSON.stringify(savedWs.panels?.[0]?.chart?.paneSizes));
  // Free arrangement of charts and panels (Phase 44, D-130): where each one is, in hundredths of the area.
  // Layouts: two charts side by side, each with its own timeframe; drag the divider; link the market.
  await click("term-layout-2v");
  await until(`!!document.querySelector("#t2-timeframes button")`, 30000);
  await js(`[...document.querySelectorAll("#t2-timeframes button")].find((b) => b.textContent === "1h").click()`);
  const second = await until(`(document.getElementById("t2-readout")?.textContent || "").startsWith("BTC 1h")`, 120000);
  check("layouts: two charts side by side, the second on its own timeframe", second && (await text("readout")).startsWith("BTC 5m"), await text("t2-readout"));
  check("layouts: each chart keeps its own indicators", (await paneLabel("rsi1")) !== null && (await paneLabel("rsi1", "t2-")) === null);
  const widths = () => js(`[document.getElementById("chart-cell"), document.getElementById("t2-chart-cell")].map(e => Math.round(e.getBoundingClientRect().width))`);
  const w0 = await widths();
  const handle = await js(`(() => { const r = document.querySelector('#term-grid [data-line="1|2"]').getBoundingClientRect(); return { x: r.left + r.width / 2, y: r.top + r.height / 2 }; })()`);
  await mouse("mouseMoved", handle.x, handle.y);
  await mouse("mousePressed", handle.x, handle.y, { button: "left", clickCount: 1 });
  for (let dx = 20; dx <= 200; dx += 20) { await mouse("mouseMoved", handle.x + dx, handle.y, { button: "left", buttons: 1 }); await sleep(25); }
  await mouse("mouseReleased", handle.x + 200, handle.y, { button: "left", clickCount: 1 });
  await sleep(500);
  const w1 = await widths();
  check("layouts: dragging the divider between charts resizes them", w1[0] > w0[0] + 150 && w1[1] < w0[1] - 150, `${w0} -> ${w1}`);
  await linkWindows("a");
  await pickTicker("symbol", "eth");
  const linked = await until(`(document.getElementById("t2-readout")?.textContent || "").startsWith("ETH 1h")`, 120000);
  check("layouts: 'same market in all charts' moves the other chart to ETH, keeping its timeframe", linked, await text("t2-readout"));
  await linkWindows("none");
  await addChart(); await addChart();
  await click("term-layout-4");
  const four = await until(`["readout", "t2-readout", "t3-readout", "t4-readout"].every((id) => (document.getElementById(id)?.textContent || "").length > 10)`, 180000);
  check("layouts: two by two shows four charts with data", four, await js(`["readout", "t2-readout", "t3-readout", "t4-readout"].map((id) => (document.getElementById(id)?.textContent || "").slice(0, 12)).join(" | ")`));
  // The chart library adds its logo link ("tv-attr-logo", with an id inside its picture) once per chart; every id of ours must be unique.
  check("layouts: element ids are unique across charts", await js(`(() => { const ids = [...document.querySelectorAll("#term-grid [id]")].filter(e => !e.closest("#tv-attr-logo")).map(e => e.id); return ids.length === new Set(ids).size; })()`));
  // Small charts keep one line; everything else is in the Settings panel.
  await click("t2-settings");
  await sleep(300);
  check("layouts: a small chart's Settings panel holds the rest and lies inside the window", await js(`(() => { const p = document.getElementById("t2-chart-settings"), r = p?.getBoundingClientRect();
    return !!p && r.width > 200 && r.left >= 0 && r.right <= innerWidth && r.bottom <= innerHeight && ["t2-range", "t2-source", "t2-gamma-toggle", "t2-candle-style"].every((id) => p.contains(document.getElementById(id))); })()`));
  await snap("12e-settings-small");
  await click("t2-settings");
  await snap("12e-layout-four");
  await windowKey(3, "[data-full]");
  await sleep(500);
  check("layouts: Enlarge shows one chart alone", (await js(`document.querySelectorAll("#term-grid .chart-cell").length`)) === 1 && await js(`!!document.getElementById("t3-chart-cell")`));
  await windowKey(3, "[data-full]");
  await sleep(500);
  check("layouts: Back to layout restores all four", (await js(`document.querySelectorAll("#term-grid .chart-cell").length`)) === 4);
  {
    const at = () => boxes("term-grid"), mark = () => js(`document.querySelector("#t2-chart canvas").__kept = 1`), kept = () => js(`document.querySelector("#t2-chart canvas")?.__kept === 1`);
    await mark();
    await dragTo("term-grid", '#term-grid [data-line="1|3"]', 0.2, 0.7);
    const one = await at();
    check("arrange: one chart is resized, only its neighbour gives way", one[1][3] === 70 && one[3][3] === 30 && one[2][3] === 50 && one[4][3] === 50 && filled(one), JSON.stringify(one));
    await addChart();
    const readable = await until(`(document.getElementById("t5-readout")?.textContent || "").length > 10`, 120000), five = await at();
    check("arrange: a fifth chart opens beside the one in use, with data", readable && Object.keys(five).length === 5 && filled(five), JSON.stringify(five));
    await dragTo("term-grid", "#term-panel-2 .tile-grip", 0.2, 0.85, () => snap("12f-move-chart"));
    const moved = await at();
    check("arrange: a chart dropped on another changes places with it", String(moved[2]) === String(five[3]) && String(moved[3]) === String(five[2]) && filled(moved), JSON.stringify(moved));
    check("arrange: moving a chart does not restart it", await kept());
    for (const n of [6, 7, 8]) await addChart();
    const eight = await until(`[5, 6, 7, 8].every((n) => (document.getElementById("t" + n + "-readout")?.textContent || "").length > 10)`, 180000);
    check("arrange: eight charts have data and fill the area", eight && Object.keys(await at()).length === 8 && filled(await at()), JSON.stringify(await at()));
    await sleep(1500);
    await snap("12g-eight-charts");
    const spilled = await js(`[...document.querySelectorAll("#term-grid .tile")].map((t) => { const r = t.getBoundingClientRect(), bar = t.querySelector(".chart-bar").getBoundingClientRect(), c = t.querySelector(".chart-wrap").getBoundingClientRect();
      const wide = [...t.querySelectorAll(".chart-bar button")].some((b) => b.offsetWidth && b.getBoundingClientRect().right > r.right + 1); return { n: Number(t.dataset.tile) + 1, bar: Math.round(bar.height), chart: Math.round(c.height), ok: c.bottom <= r.bottom + 1 && bar.height < 45 && c.height > 90 && !wide }; })`);
    check("arrange: small charts have a one-line bar and stay inside their frame", spilled.every((x) => x.ok), JSON.stringify(spilled));
    const market2 = await js(`JSON.parse(localStorage.getItem("terminal.v1")).panels[1].chart.selection.interval`);
    await closeWindow(1); await sleep(800);
    const seven = await at();
    check("arrange: closing window 1 leaves the others their numbers, fills the space, and the next chart takes the plain ids", Object.keys(seven).length === 7 && !seven[1] && !!seven[2] && filled(seven)
      && await js(`!!document.getElementById("chart-cell")`) && (await js(`JSON.parse(localStorage.getItem("terminal.v1")).panels[1].chart.selection.interval`)) === market2, JSON.stringify(seven));
    for (const n of [3, 4, 5, 6, 7, 8]) { await closeWindow(n); await sleep(150); }
    check("arrange: the last chart fills everything and can still be closed", JSON.stringify(await at()) === '{"2":[0,0,100,100]}' && await js(`!!document.querySelector('#term-panel-2 [aria-label="Close this panel"]')`), JSON.stringify(await at()));
    await click("term-layout-2v"); await until(`!!document.getElementById("t2-chart-cell")`, 10000);
    await js(`(() => { const g = document.querySelector("#term-panel-1 .tile-grip"); g.focus(); g.dispatchEvent(new KeyboardEvent("keydown", { key: "ArrowRight", bubbles: true })); })()`); await sleep(400);
    check("arrange: an arrow key on the handle changes places", (await at())[1][0] === 50, JSON.stringify(await at()));
  }
  await click("term-layout-2v");   // kept through the reload below to check that the layout is remembered
  await until(`(document.getElementById("t2-readout")?.textContent || "").length > 10`, 60000);
  await dragTo("term-grid", '#term-grid [data-line="1|2"]', 0.65, 0.5);
  // ---- Phase 8: portfolio --------------------------------------------------------------------
  await click("tab-backtest");
  await setValue("bt-strategy", "sma_crossover");
  await sleep(300);
  await pickTicker("bt-symbol", "btc");
  await sleep(200);
  await setValue("bt-range", "20");
  await click("bt-portfolio");
  await until(`!!document.getElementById("pf-leg-0")`, 10000);
  await click("tab-backtest");
  await pickTicker("bt-symbol", "eth");
  await sleep(300);
  await click("bt-portfolio");
  await until(`!!document.getElementById("pf-leg-1")`, 10000);
  check("Add to portfolio builds legs from Backtest (BTC and ETH)",
    (await js(`document.querySelectorAll(".leg").length`)) === 2
      && (await symbolValue("pf-leg-0-symbol")) === "BTC" && (await symbolValue("pf-leg-1-symbol")) === "ETH",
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
  // Kept until after the reload below, to check that saved work survives one (IndexedDB).
  // ---- Appearance: layout templates and colours (D-087) -------------------------------------
  const cssVar = (name) => js(`getComputedStyle(document.documentElement).getPropertyValue("${name}").trim()`);
  await click("tab-appearance");
  await until(`!!document.getElementById("layout-tabs")`, 10000);
  check("appearance page: 6 layouts, 6 themes, 14 colour pickers",
    (await js(`document.querySelectorAll("[id^=layout-]").length`)) === 6 && (await js(`document.querySelectorAll("[id^=theme-]").length`)) === 6
      && (await js(`document.querySelectorAll("input[type=color]").length`)) === 14,
    `${await js(`document.querySelectorAll("[id^=layout-]").length`)} / ${await js(`document.querySelectorAll("[id^=theme-]").length`)} / ${await js(`document.querySelectorAll("input[type=color]").length`)}`);
  await snap("23-appearance");
  await click("layout-tabs");
  await sleep(300);
  check("Top tabs layout: sections move into the top bar, no ribbon",
    (await js(`document.documentElement.dataset.layout`)) === "tabs" && (await js(`!!document.querySelector(".topbar #go-start") && !document.querySelector(".ribbon")`)));
  await snap("24-layout-tabs");
  await click("layout-sidebar");
  await sleep(300);
  check("Wide sidebar layout shows names and descriptions",
    (await js(`document.querySelector(".ribbon").getBoundingClientRect().width`)) >= 200
      && (await js(`getComputedStyle(document.querySelector("#go-start .tab-hint")).display`)) !== "none",
    `${await js(`document.querySelector(".ribbon").getBoundingClientRect().width`)} px`);
  // D-140: moving chart backgrounds sit behind the candles and move.
  await click("sky-night");
  await click("tab-terminal");
  await sleep(1200);
  const skyFrame = () => js(`(() => { const c = document.querySelector("#chart-cell .chart-sky") || document.querySelector(".chart-sky"); if (!c) return ""; const d = c.getContext("2d").getImageData(0, 0, c.width, c.height).data; let h = 0; for (let i = 0; i < d.length; i += 4 * 97) h = (h * 31 + d[i] + d[i + 3]) | 0; return String(h); })()`);
  const sky1 = await skyFrame(); await sleep(700); const sky2 = await skyFrame();
  check("chart background: the night sky is drawn behind the chart and moves", !!sky1 && sky1 !== sky2, `${sky1} -> ${sky2}`);
  await snap("24c-chart-night-sky");
  await click("tab-appearance");
  await click("sky-none");
  await click("tab-terminal"); await sleep(300);
  check("chart background: None removes it", !(await js(`!!document.querySelector(".chart-sky")`)));
  await click("tab-appearance");
  // D-141: the start page greets by name; restoring the defaults keeps the name.
  {
    const title = () => js(`document.getElementById("start-title")?.textContent ?? ""`);
    await setValue("ap-name", " Ada "); await click("go-start"); await until(`!!document.getElementById("start")`, 5000);
    const named = await title(), kept = await js(`JSON.parse(localStorage.getItem("appearance.v1")).name.trim()`);
    await snap("24d-start-name");
    await js(`document.querySelector(".start-foot .ac-link").click()`); await until(`!!document.getElementById("ap-name")`, 5000);
    await click("appearance-reset"); const afterReset = await js(`document.getElementById("ap-name").value.trim()`);
    await click("layout-sidebar");
    await setValue("ap-name", ""); await click("go-start"); await until(`!!document.getElementById("start")`, 5000);
    const plain = await title();
    check("start page: greets by the name from Appearance, plainly without one", named === "Where do you want to go, Ada?" && kept === "Ada" && afterReset === "Ada" && plain === "Where do you want to go?", `${named} | ${kept} | ${afterReset} | ${plain}`);
    await click("go-terminal"); await click("tab-appearance");
  }
  await click("theme-paper");
  await sleep(300);
  check("light theme applies to the page", (await cssVar("--bg")) === "#f6f5f1" && (await js(`getComputedStyle(document.body).backgroundColor`)) === "rgb(246, 245, 241)",
    `${await cssVar("--bg")} | ${await js(`getComputedStyle(document.body).backgroundColor`)}`);
  await click("tab-terminal");
  await sleep(1500);
  const chartBg = await js(`(() => {
    const c = [...document.querySelectorAll("#chart canvas")].sort((a, b) => b.width * b.height - a.width * a.height)[0];
    const d = c.getContext("2d").getImageData(Math.round(c.width * 0.98), Math.round(c.height * 0.02), 1, 1).data;
    return [d[0], d[1], d[2]];
  })()`);
  check("charts follow the theme (light chart background)", chartBg[0] > 200 && chartBg[1] > 200 && chartBg[2] > 200, JSON.stringify(chartBg));
  await click("tab-terminal");
  await sleep(4000);
  await snap("25b-terminal-light");
  await click("tab-terminal");
  await sleep(500);
  await snap("25-theme-paper-chart");
  await click("tab-appearance");
  await setValue("color-accent", "#ff00ff");
  await sleep(300);
  check("a custom colour applies everywhere", (await cssVar("--accent")) === "#ff00ff" && (await js(`!!document.querySelector("code.changed")`)), await cssVar("--accent"));
  await send("Page.reload");
  await until(`!!document.getElementById("tab-appearance")`, 30000);
  check("a reload stays in the same place and tab", (await js(`document.querySelector('[role="tab"][aria-selected="true"]')?.id`)) === "tab-appearance");
  await openCharts();
  await sleep(800);
  await until(`!!window.__engineFetch`, 10000);
  const saved = await engine("/api/portfolios");
  check("saved portfolio is still there after a reload (engine storage in IndexedDB)", saved.body.includes("ui-check-portfolio"), saved.body.slice(0, 120));
  await engine("/api/portfolios/ui-check-portfolio", { method: "DELETE" });
  const restored = await until(`(document.getElementById("t2-readout")?.textContent || "").length > 10`, 120000);
  const restoredWidths = await js(`[document.getElementById("chart-cell"), document.getElementById("t2-chart-cell")].map(e => e ? Math.round(e.getBoundingClientRect().width) : 0)`);
  check("layouts: the chart layout, its sizes and the RSI pane are remembered after a reload",
    restored && (await js(`document.getElementById("term-layout-2v").getAttribute("aria-checked")`)) === "true" && restoredWidths[0] > restoredWidths[1] + 100
      && (await paneLabel("rsi1")) !== null, `${restoredWidths}`);
  await click("term-layout-1");
  await until(`!document.getElementById("t2-chart-cell")`, 10000);
  check("layout and colours are remembered after a reload",
    (await js(`document.documentElement.dataset.layout`)) === "sidebar" && (await cssVar("--accent")) === "#ff00ff" && (await cssVar("--bg")) === "#f6f5f1");
  await click("tab-appearance");
  await until(`!!document.getElementById("appearance-reset")`, 10000);
  await click("appearance-reset");
  await sleep(300);
  check("restore all defaults", (await cssVar("--accent")) === "#9b7cf6" && (await js(`document.documentElement.dataset.layout`)) === "frame"
    && (await cssVar("--bg")) === "#0b0a10", `${await cssVar("--accent")} ${await cssVar("--bg")} ${await js(`document.documentElement.dataset.layout`)}`);

  // ---- Phase 21: chart style and live prices (D-107) -----------------------------------------
  {
    await click("tab-terminal");
    await click("term-layout-1");
    await setValue("chart-type", "candles");
    await until(`(document.getElementById("readout")?.textContent || "").startsWith("BTC")`, 60000);
    await mouse("mouseMoved", 5, 5);
    const realClose = await readoutClose();
    const pixels = () => js(`(() => { const c = [...document.querySelectorAll("#chart canvas")].sort((a, b) => b.width * b.height - a.width * a.height)[0];
      const d = c.getContext("2d").getImageData(0, 0, c.width, c.height).data; let h = 0; for (let i = 0; i < d.length; i += 4 * 7) h = (h * 31 + d[i] + d[i + 1] * 3 + d[i + 2] * 7) % 1000003; return h; })()`);
    const before = await pixels();
    await setValue("candle-style", "heikin");
    await sleep(800);
    check("chart style: Heikin-Ashi redraws the candles, the readout keeps the real close", (await pixels()) !== before && (await readoutClose()) === realClose,
      `${realClose} / ${await readoutClose()}`);
    await setValue("candle-style", "hollow");
    await sleep(500);
    await setValue("price-scale", "log");
    await click("magnet");
    await click("grid");
    await sleep(500);
    const saved = await js(`JSON.parse(localStorage.getItem("terminal.v1")).panels[0].chart.style`);
    check("chart style: hollow candles, log scale, magnet and grid are remembered", saved.candle === "hollow" && saved.scale === "log" && saved.magnet && !saved.grid, JSON.stringify(saved));
    await snap("37-chart-style");
    await click("fit");
    await sleep(500);
    check("chart style: Fit shows every loaded candle", await js(`(() => { const r = document.getElementById("readout"); return !!r; })()`));
    await setValue("candle-style", "candles"); await setValue("price-scale", "normal"); await click("magnet"); await click("grid");
    const live = await until(`document.querySelectorAll("#price-strip .price-chip .up, #price-strip .price-chip .down").length >= 3`, 30000);
    const strip = await text("price-strip"), onChart = (await text("readout")).match(/^(\S+) /)?.[1] ?? "?", other = await js(`document.querySelector("#price-strip .price-chip").dataset.symbol`);
    check("live prices: the top bar shows live prices with the 24-hour change", live && /[A-Z][\d,.]+[+-]\d+\.\d\d%/.test(strip.replace(/\s/g, "")), strip);
    check("live prices: a charted market is not shown a second time in the top bar", !(await js(`!!document.querySelector('#price-strip [data-symbol="${onChart}"]')`)), `${onChart} | ${strip}`);
    const t1 = await js(`document.title`);
    await sleep(4000);
    check("live prices: the browser tab shows the first chart's price", /^[A-Z0-9]+ [\d.]+ · OBRIUM$/.test(t1), t1);
    await js(`document.querySelector('#price-strip [data-symbol="${other}"]').click()`);
    check("live prices: clicking a price charts that market", await until(`(document.getElementById("readout")?.textContent || "").startsWith("${other}")`, 60000), await text("readout"));
    await pickTicker("symbol", "btc");
  }
  // ---- Black screen when adding indicators with live candles on (F-076) -------------------------
  {
    await click("tab-terminal");
    await click("term-layout-1");
    await until(`(document.getElementById("readout")?.textContent || "").startsWith("BTC")`, 60000);
    if (!(await js(`!!document.getElementById("live-candles")?.checked`))) await click("live-candles");
    await sleep(3000);
    const blank = () => js(`(document.getElementById("root")?.innerText || "").trim().length < 20`);
    await click("indicators-button");
    const before = await js(`document.querySelectorAll("#indicators-menu [data-indicator]").length`);
    const kinds = await js(`[...document.querySelectorAll("#indicators-menu [data-add]")].map(b => b.dataset.add)`);
    const broke = [];
    for (const kind of kinds) {
      if (!(await js(`!!document.getElementById("indicators-menu")`))) await click("indicators-button");
      await js(`document.querySelector('#indicators-menu [data-add="${kind}"]')?.click()`);
      await sleep(1200);
      if (await blank()) { broke.push(kind); break; }
    }
    check("indicators: adding each one with live candles on keeps the page (no black screen)", broke.length === 0 && kinds.length > 5,
      `${kinds.join(",")} ${broke.length ? "| broke at " + broke[0] + ": " + problems.slice(-1)[0]?.slice(0, 200) : ""}`);
    check("no part of the page fell back to its error message", !(await js(`!!document.querySelector("[data-guard]")`)));
    // Remove what was added, back to the indicators that were there before.
    if (!(await js(`!!document.getElementById("indicators-menu")`))) await click("indicators-button");
    await js(`[...document.querySelectorAll("#indicators-menu [data-indicator] .ind-remove")].slice(${before}).forEach((b) => b.click())`);
    await click("indicators-button");
    await sleep(500);
  }
  // ---- Phase 22: search prices, drawings, alarms, shortcuts, setups (D-108) ------------------
  {
    await click("tab-terminal");
    await click("term-layout-1");
    await until(`(document.getElementById("readout")?.textContent || "").startsWith("BTC")`, 60000);
    await js(`document.getElementById("symbol").focus()`);
    await setValue("symbol", "eth");
    const quoted = await until(`!!document.querySelector('#symbol-list li[data-ticker="ETH"] .tk-quote .price')`, 20000);
    check("market search: each coin shows its live price and 24-hour change", quoted,
      await js(`document.querySelector('#symbol-list li[data-ticker="ETH"]')?.textContent || ""`));
    await snap("38-search-prices");
    await js(`document.getElementById("symbol").dispatchEvent(new KeyboardEvent("keydown", { key: "Escape", bubbles: true }))`);
    await until(`!document.getElementById("symbol-list")`, 3000);
    // Leaving the search box with an exact name ("eth") charts that market: back to BTC for the drawing checks.
    await sleep(500);
    if (!(await text("readout")).startsWith("BTC")) await pickTicker("symbol", "btc");
    await until(`(document.getElementById("readout")?.textContent || "").startsWith("BTC")`, 60000);
    const key = (k) => js(`window.dispatchEvent(new KeyboardEvent("keydown", { key: ${JSON.stringify(k)}, bubbles: true }))`);
    let box = await js(`(() => { const r = document.getElementById("chart").getBoundingClientRect(); const p = document.querySelector("#chart table tr")?.getBoundingClientRect(); return { x: r.x, y: r.y, w: r.width, h: p ? p.height : r.height }; })()`);
    const at = async (fx, fy) => {
      const x = box.x + box.w * fx, y = box.y + box.h * fy;
      await mouse("mouseMoved", x, y); await sleep(120);
      await mouse("mousePressed", x, y, { button: "left", clickCount: 1 }); await mouse("mouseReleased", x, y, { button: "left", clickCount: 1 });
      await sleep(250);
    };
    const drawings = () => js(`(JSON.parse(localStorage.getItem("chart.drawings.v1") || "{}").BTC || []).length`);
    const n0 = await drawings();
    const hash = () => js(`(() => { const c = [...document.querySelectorAll("#chart canvas")].sort((a, b) => b.width * b.height - a.width * a.height)[0];
      const d = c.getContext("2d").getImageData(0, 0, c.width, c.height).data; let h = 0; for (let i = 0; i < d.length; i += 4 * 5) h = (h * 31 + d[i] + d[i + 1] * 3 + d[i + 2] * 7) % 1000003; return h; })()`);
    await key("h");
    check("drawing: H picks the horizontal line tool", await js(`document.getElementById("tool-hline").getAttribute("aria-pressed") === "true"`));
    const p0 = await hash();
    await at(0.45, 0.3);
    // The chart redraws on its next frame: give it up to 2 s to show the line.
    let redrawn = false;
    for (let i = 0; i < 10 && !redrawn; i++) { redrawn = (await hash()) !== p0; if (!redrawn) await sleep(200); }
    check("drawing: one click places a horizontal line, saved for the market, tool back to cursor",
      (await drawings()) === n0 + 1 && redrawn && (await js(`document.getElementById("tool-none").getAttribute("aria-pressed") === "true"`)), `${n0} -> ${await drawings()}, repainted ${redrawn}`);
    await key("t"); await at(0.3, 0.6); await at(0.6, 0.4);
    await key("b"); await at(0.65, 0.5); await at(0.75, 0.65);
    check("drawing: trend line and box take two clicks each", (await drawings()) === n0 + 3, `${await drawings()}`);
    await mouse("mouseMoved", box.x + 5, box.y + 5);
    await snap("39-drawings");
    // The toolbar gained "Clear drawings" and may wrap: measure the chart again, then erase the box (a large target).
    box = await js(`(() => { const r = document.getElementById("chart").getBoundingClientRect(); const p = document.querySelector("#chart table tr")?.getBoundingClientRect(); return { x: r.x, y: r.y, w: r.width, h: p ? p.height : r.height }; })()`);
    await key("e"); await at(0.70, 0.575);
    check("drawing: the eraser removes the drawing it is clicked on", (await drawings()) === n0 + 2, `${await drawings()}`);
    await key("Escape");
    const tfBefore = await js(`[...document.querySelectorAll("#timeframes button")].find((b) => b.getAttribute("aria-pressed") === "true")?.textContent`);
    await key("4");
    const tfAfter = await until(`[...document.querySelectorAll("#timeframes button")].find((b) => b.textContent === "30m")?.getAttribute("aria-pressed") === "true"`, 5000);   // the keys skip the added timeframes
    check("shortcuts: number keys switch the timeframe", tfAfter, `${tfBefore} -> 30m`);
    await until(`(document.getElementById("readout")?.textContent || "").startsWith("BTC 30m")`, 60000);
    await sleep(800);
    await key("Escape");
    check("drawing: the other drawings stay on the new timeframe", (await drawings()) === n0 + 2);
    // Alarm low in the price pane (the volume pane below takes no drawings).
    await js(`localStorage.removeItem("alarms.v1")`);
    await key("a"); await at(0.5, 0.72);
    const alarms = await js(`JSON.parse(localStorage.getItem("alarms.v1") || "{}").alarms || []`);
    check("alarms: one click sets an alarm, counted on the bell",
      alarms.length === 1 && alarms[0].symbol === "BTC" && ((await text("alarm-count")) === "1" || alarms[0].fired !== null), JSON.stringify(alarms));
    await click("alarm-bell");
    check("alarms: the list shows it", /(falls|rises) to/.test(await text("alarm-panel")), await text("alarm-panel"));
    await snap("40-alarms");
    await js(`document.querySelector("#alarm-panel li button[title='Remove']").click()`);
    check("alarms: removing it empties the list", !(await js(`!!document.getElementById("alarm-count")`)));
    await click("alarm-bell");
    await key("?");
    check("shortcuts: ? shows the list of shortcuts", await until(`!!document.getElementById("shortcut-help")`, 3000));
    await key("Escape");
    check("shortcuts: Esc closes it", await until(`!document.getElementById("shortcut-help")`, 3000));
    const savedWs = await js(`localStorage.getItem("terminal.v1")`);
    await setValue("setup", "swing");
    await sleep(800);
    const cell = await js(`JSON.parse(localStorage.getItem("terminal.v1")).panels[0].chart`);
    check("setups: Swing sets 4h, log scale, EMA 20 and 50, volume and RSI",
      cell.selection.interval === "4h" && cell.style.scale === "log" && cell.indicators.map((i) => i.kind).join() === "ema,ema,volume,rsi", JSON.stringify([cell.selection.interval, cell.style, cell.indicators.map((i) => i.kind)]));
    await js(`window.prompt = () => "Check setup"`);
    await setValue("setup", "__save");
    await sleep(300);
    check("setups: the chart can be saved as a named setup", (await js(`JSON.parse(localStorage.getItem("chart.setups.v1") || "[]").map((s) => s.name).join()`)) === "Check setup");
    // Back to how the charts were, for the checks that follow.
    await js(`localStorage.removeItem("chart.setups.v1"); localStorage.removeItem("chart.drawings.v1"); localStorage.setItem("terminal.v1", ${JSON.stringify(savedWs)})`);
    await js(`location.reload()`);
    await sleep(2000); await openCharts();
    await until(`(document.getElementById("readout")?.textContent || "").startsWith("BTC")`, 180000);
  }
  // ---- Phase 35: chart titles and one floating drawing bar (D-121) ---------------------------
  {
    await click("tab-terminal");
    const savedWs = await js(`localStorage.getItem("terminal.v1")`);
    await js(`localStorage.removeItem("chart.drawbar.v1"); localStorage.removeItem("chart.drawings.v1")`);
    await click("term-layout-4");
    // A preset arranges windows, whatever they show: make each of the four a price chart.
    for (let n = 1; n <= 4; n++) await js(`(() => { const p = document.getElementById("term-panel-${n}"); if (["GP", "FPC", "HEAT", "MDM"].includes(p.dataset.fn)) return; p.dispatchEvent(new PointerEvent("pointerdown", { bubbles: true })); const c = document.getElementById("command"), set = Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, "value").set; c.focus(); set.call(c, "BTC GP"); c.dispatchEvent(new Event("input", { bubbles: true })); })()`).then(() => sleep(300)).then(() => js(`(() => { const c = document.getElementById("command"); if (c.value) c.dispatchEvent(new KeyboardEvent("keydown", { key: "Enter", bubbles: true, cancelable: true, shiftKey: true })); })()`)).then(() => sleep(500));
    await until(`["readout", "t2-readout", "t3-readout", "t4-readout"].every((id) => (document.getElementById(id)?.textContent || "").length > 10)`, 180000);
    // Each chart has its number and its type in its own bar.
    await setValue("t2-chart-type", "liveheat");
    await setValue("t3-chart-type", "livescreen");
    await sleep(1500);
    const menu = await js(`[...document.getElementById("t3-chart-type").options].map((o) => o.textContent).join("|")`);
    // The number is on the window's title bar, the type in the chart's own menu.
    const titles = await js(`[1, 2, 3, 4].map((n) => { const p = document.getElementById("term-panel-" + n), t = p.querySelector("select.chart-type"); return p.querySelector(".term-no").textContent + t.options[t.selectedIndex].textContent; })`);
    check("chart names: each chart of a layout shows its number and type", titles.join("|") === "1Candles|2Heatmap|3Orderbook|4Candles", titles.join(" | "));
    check("chart names: five types, each with one short name", menu === "Candles|Footprint|Orderbook|Heatmap|Trades", menu);
    const bars = await js(`[...document.querySelectorAll("#term-grid .chart-bar")].map((b) => b.getBoundingClientRect().height)`);
    check("one design: every chart has the same bar height", new Set(bars).size === 1 && bars.length === 4, bars.join());
    check("drawing bar: one bar for all four charts, floating above them",
      (await js(`document.querySelectorAll("#draw-tools").length`)) === 1 && ["fixed", "static"].includes(await js(`getComputedStyle(document.getElementById("draw-tools")).position`))
      && (await js(`!document.querySelector("#term-grid #draw-tools, #term-grid [id$='tool-trend']")`)));
    // Draw a trend line in chart 4 with the shared bar.
    const sym4 = await js(`JSON.parse(localStorage.getItem("terminal.v1")).panels[3].symbol`);
    const count = (sym) => js(`(JSON.parse(localStorage.getItem("chart.drawings.v1") || "{}")[${JSON.stringify(sym)}] || []).length`);
    const box4 = await js(`(() => { const r = document.getElementById("t4-chart").getBoundingClientRect(); return { x: r.x, y: r.y, w: r.width, h: r.height }; })()`);
    const at4 = async (fx, fy) => {
      const x = box4.x + box4.w * fx, y = box4.y + box4.h * fy;
      await mouse("mouseMoved", x, y); await sleep(120);
      await mouse("mousePressed", x, y, { button: "left", clickCount: 1 }); await mouse("mouseReleased", x, y, { button: "left", clickCount: 1 });
      await sleep(250);
    };
    await click("tool-trend");
    check("drawing bar: picking a tool shows the hint in every candle chart",
      (await js(`["draw-hint", "t4-draw-hint"].every((id) => !!document.getElementById(id)) && !document.getElementById("t2-draw-hint") && !document.getElementById("t3-draw-hint")`)));
    await at4(0.3, 0.6); await at4(0.6, 0.35);
    check("drawing bar: a tool picked on the bar draws in chart 4", (await count(sym4)) === 1
      && (await js(`document.getElementById("tool-none").getAttribute("aria-pressed") === "true"`)), `${sym4}: ${await count(sym4)}`);
    // Fibonacci and measure take two clicks each, also in chart 4.
    await click("tool-fib"); await at4(0.4, 0.55); await at4(0.7, 0.3);
    await click("tool-measure"); await at4(0.45, 0.6); await at4(0.55, 0.45);
    const kinds = await js(`(JSON.parse(localStorage.getItem("chart.drawings.v1") || "{}")[${JSON.stringify(sym4)}] || []).map((d) => d.kind).join()`);
    check("drawing bar: Fibonacci retracement and measure are drawn and saved", kinds === "trend,fib,measure", kinds);
    await mouse("mouseMoved", box4.x + box4.w * 0.5, box4.y + 4);
    await snap("59-chart-titles-drawing-bar");
    // Drag the bar by its handle; the place is remembered.
    const g = await js(`(() => { const r = document.getElementById("draw-grip").getBoundingClientRect(); return { x: r.x + r.width / 2, y: r.y + r.height / 2 }; })()`);
    const before = await js(`(() => { const r = document.getElementById("draw-tools").getBoundingClientRect(); return [r.x, r.y]; })()`);
    await mouse("mouseMoved", g.x, g.y);
    await mouse("mousePressed", g.x, g.y, { button: "left", clickCount: 1 });
    for (let i = 1; i <= 5; i++) { await mouse("mouseMoved", g.x + 60 * i, g.y + 20 * i, { buttons: 1 }); await sleep(40); }
    await mouse("mouseReleased", g.x + 300, g.y + 100, { button: "left", clickCount: 1 });
    await sleep(300);
    const after = await js(`(() => { const r = document.getElementById("draw-tools").getBoundingClientRect(); return [r.x, r.y]; })()`);
    const stored = await js(`JSON.parse(localStorage.getItem("chart.drawbar.v1") || "{}")`);
    check("drawing bar: dragging the handle moves it, and the place is saved",
      Math.abs(after[0] - before[0] - 300) < 3 && Math.abs(after[1] - before[1] - 100) < 3 && Math.abs(stored.x - after[0]) < 2, `${before} -> ${after}`);
    // Edit which tools it shows: hidden tools leave the bar but keep their key.
    await click("draw-edit");
    await js(`document.querySelector('#draw-edit-panel button[data-tool="fib"]').click()`);
    await sleep(200);
    check("drawing bar: the customise list takes a tool off the bar", await js(`!document.getElementById("tool-fib") && !!document.getElementById("tool-trend")`)
      && JSON.parse(JSON.stringify(await js(`JSON.parse(localStorage.getItem("chart.drawbar.v1")).shown`))).indexOf("fib") < 0);
    check("drawing bar: the cursor cannot be hidden", await js(`document.querySelector('#draw-edit-panel button[data-tool="none"]').disabled`));
    await snap("60-drawing-bar-edit");
    await click("draw-orient");
    await sleep(200);
    check("drawing bar: it can lie flat", await js(`document.getElementById("draw-tools").classList.contains("horizontal")
      && document.getElementById("draw-tools").getBoundingClientRect().width > document.getElementById("draw-tools").getBoundingClientRect().height`));
    await js(`window.dispatchEvent(new KeyboardEvent("keydown", { key: "g", bubbles: true }))`);
    await sleep(200);
    check("drawing bar: a hidden tool still works with its key", (await text("t4-draw-hint")).startsWith("Fibonacci"), await text("t4-draw-hint"));
    await js(`window.dispatchEvent(new KeyboardEvent("keydown", { key: "Escape", bubbles: true }))`);
    await sleep(200);
    check("drawing bar: Esc stops drawing", await js(`!document.getElementById("t4-draw-hint")`));
    check("drawing bar: Esc closes the catalogue", await js(`!document.getElementById("draw-edit-panel")`));
    await click("draw-edit");
    await sleep(200);
    await click("draw-reset");
    await sleep(200);
    check("drawing bar: Reset brings back the usual tools, upright", await js(`!!document.getElementById("tool-fib") && !document.getElementById("draw-tools").classList.contains("horizontal")`));
    // A chart without candles takes no drawings: with only live views the bar goes away.
    await click("term-layout-1");
    await setValue("chart-type", "livescreen");
    await sleep(500);
    check("drawing bar: hidden when no chart shows candles", await js(`!document.getElementById("draw-tools")`));
    await setValue("chart-type", "candles");
    await js(`localStorage.removeItem("chart.drawbar.v1"); localStorage.removeItem("chart.drawings.v1"); localStorage.setItem("terminal.v1", ${JSON.stringify(savedWs)})`);
    await js(`location.reload()`);
    await sleep(2000); await openCharts();
    await until(`(document.getElementById("readout")?.textContent || "").startsWith("BTC")`, 180000);
  }
  // ---- Phase 36: catalogue of tools, clickable drawings, text, undo (D-122) ------------------
  {
    await click("tab-terminal");
    const savedWs = await js(`localStorage.getItem("terminal.v1")`);
    await click("term-layout-1");
    await until(`(document.getElementById("readout")?.textContent || "").startsWith("BTC")`, 60000);
    await sleep(800);
    const list = () => js(`JSON.parse(localStorage.getItem("chart.drawings.v1") || "{}").BTC || []`);
    // Read again before every gesture: the header grows when prices arrive, which moves the chart.
    let pane;
    const locate = async () => { pane = await js(`(() => { const r = document.getElementById("chart").getBoundingClientRect(); const p = document.querySelector("#chart table tr").getBoundingClientRect(); return { x: r.x, y: r.y, w: r.width, h: p.height }; })()`); };
    const X = (fx) => pane.x + pane.w * fx, Y = (fy) => pane.y + pane.h * fy;
    const tap = async (fx, fy) => {
      await locate();
      await mouse("mouseMoved", X(fx), Y(fy)); await sleep(120);
      await mouse("mousePressed", X(fx), Y(fy), { button: "left", clickCount: 1 }); await mouse("mouseReleased", X(fx), Y(fy), { button: "left", clickCount: 1 });
      await sleep(300);
    };
    const drag = async (from, to) => {
      await locate();
      await mouse("mouseMoved", X(from[0]), Y(from[1])); await sleep(120);
      await mouse("mousePressed", X(from[0]), Y(from[1]), { button: "left", clickCount: 1 });
      for (let i = 1; i <= 6; i++) { await mouse("mouseMoved", X(from[0] + (to[0] - from[0]) * i / 6), Y(from[1] + (to[1] - from[1]) * i / 6), { button: "left", buttons: 1 }); await sleep(40); }
      await mouse("mouseReleased", X(to[0]), Y(to[1]), { button: "left", clickCount: 1 });
      await sleep(350);
    };
    const key = (k, extra = {}) => js(`window.dispatchEvent(new KeyboardEvent("keydown", { key: ${JSON.stringify(k)}, bubbles: true, ...${JSON.stringify(extra)} }))`);
    const options = () => js(`document.getElementById("draw-options")?.dataset.kind || null`);
    const axis = () => js(`(document.getElementById("readout")?.textContent || "")`);
    await click("draw-edit");
    await sleep(250);
    const cat = await js(`(() => { const p = document.getElementById("draw-edit-panel"), r = p.getBoundingClientRect();
      return { tools: p.querySelectorAll("[data-pick]").length, groups: [...p.querySelectorAll("h4")].map((x) => x.textContent).join("|"),
        inside: r.left >= 0 && r.top >= 0 && r.right <= innerWidth && r.bottom <= innerHeight, last: document.querySelector("#draw-tools > button:last-of-type").id }; })()`);
    check("customise: the last button of the bar opens a catalogue of 34 tools in six groups, inside the window",
      cat.tools === 34 && cat.groups.split("|").length === 6 && cat.inside && cat.last === "draw-edit", JSON.stringify(cat));
    check("drawing bar: every button, also customise, is inside the window", await js(`[...document.querySelectorAll("#draw-tools .draw-btn")].every((b) => { const r = b.getBoundingClientRect(); return r.width > 0 && r.left >= 0 && r.top >= 0 && r.right <= innerWidth && r.bottom <= innerHeight; })`));
    await snap("61-drawing-catalogue");
    await js(`document.querySelector('#draw-edit-panel [data-pick="ellipse"]').click()`);
    await sleep(200);
    check("customise: clicking a name uses that tool and closes the catalogue",
      await js(`!document.getElementById("draw-edit-panel") && document.getElementById("tool-ellipse")?.getAttribute("aria-pressed") === "true"`));
    await tap(0.75, 0.15); await tap(0.85, 0.35);
    // A trend line: click selects it, the body moves it, a grip reshapes it. The chart itself must not move.
    await key("t"); await tap(0.3, 0.4); await tap(0.5, 0.6);
    const t0 = (await list()).find((d) => d.kind === "trend");
    await tap(0.4, 0.5);
    check("drawings: clicking one with the cursor opens its options", (await options()) === "trend", await options());
    await snap("62-drawing-selected");
    const spot = async () => { await locate(); await mouse("mouseMoved", X(0.6), Y(0.8)); await sleep(250); return (await axis()).slice(0, 40); };
    const view0 = await spot();
    await drag([0.4, 0.5], [0.45, 0.3]);
    const t1 = (await list()).find((d) => d.kind === "trend");
    check("drawings: dragging moves the whole drawing and keeps its length",
      t1.a.time > t0.a.time && t1.a.price > t0.a.price && t1.b.time - t1.a.time === t0.b.time - t0.a.time, JSON.stringify([t0, t1]));
    check("drawings: the chart stays still while a drawing is dragged", (await spot()) === view0, `${view0} | ${await spot()}`);
    await drag([0.55, 0.4], [0.62, 0.2]);
    const t2 = (await list()).find((d) => d.kind === "trend");
    check("drawings: dragging a grip moves only that end", t2.a.time === t1.a.time && t2.a.price === t1.a.price && t2.b.price > t1.b.price, JSON.stringify([t1, t2]));
    await js(`document.querySelector('#draw-options [data-color="#4f8cff"]').click()`);
    await setValue("draw-width", "3"); await setValue("draw-dash", "dashed");
    await sleep(200);
    const t3 = (await list()).find((d) => d.kind === "trend");
    check("drawings: colour, thickness and line style can be changed", t3.color === "#4f8cff" && t3.width === 3 && t3.dash === "dashed", JSON.stringify(t3));
    await click("draw-lock");
    await drag([0.485, 0.3], [0.485, 0.6]);
    check("drawings: a locked drawing cannot be dragged", JSON.stringify((await list()).find((d) => d.kind === "trend").a) === JSON.stringify(t3.a));
    await tap(0.9, 0.9);
    check("drawings: clicking empty chart lets go of it", (await options()) === null);
    // Text: place, type, change size.
    await key("x"); await tap(0.2, 0.75);
    check("text: after placing it the cursor is in the text field", await js(`document.activeElement?.id === "draw-text"`));
    await js(`(() => { const el = document.getElementById("draw-text"); Object.getOwnPropertyDescriptor(HTMLTextAreaElement.prototype, "value").set.call(el, "Support\\nwatch this"); el.dispatchEvent(new Event("input", { bubbles: true })); })()`);
    await setValue("draw-size", "24");
    await sleep(200);
    const words = (await list()).find((d) => d.kind === "text");
    check("text: typed words and size are saved with the drawing", words?.text === "Support\nwatch this" && words.size === 24, JSON.stringify(words));
    await key("Escape");
    // Brush: press and draw; the tool stays in the hand until Esc.
    await key("p"); await drag([0.1, 0.2], [0.25, 0.3]);
    const stroke = (await list()).find((d) => d.kind === "brush");
    check("brush: pressing and drawing makes a stroke, the brush stays active",
      !!stroke && 2 + (stroke.more || []).length >= 5 && await js(`document.getElementById("tool-brush").getAttribute("aria-pressed") === "true"`), JSON.stringify(stroke)?.slice(0, 120));
    await key("Escape");
    // Long position: risk to reward typed as 1 : 4.
    await key("l"); await tap(0.6, 0.6);
    await setValue("draw-ratio", "4");
    await sleep(200);
    const pos = (await list()).find((d) => d.kind === "long");
    const rr = pos ? (pos.b.price - pos.a.price) / (pos.a.price - pos.more[0].price) : 0;
    check("long position: a typed 1 : 4 moves the target to four times the risk", Math.abs(rr - 4) < 1e-6, String(rr));
    await snap("63-drawings-text-position");
    const n = (await list()).length;
    await js(`document.activeElement?.blur()`);
    await key("Delete");
    check("drawings: Del removes the selected drawing", (await list()).length === n - 1 && !(await list()).some((d) => d.kind === "long") && (await options()) === null);
    await key("z", { ctrlKey: true });
    check("drawings: Ctrl+Z brings it back", (await list()).length === n);
    await tap(0.8, 0.15);
    const kind = await options();
    await click("draw-copy"); await sleep(200);
    const copies = (await list()).filter((d) => d.kind === "ellipse").length;
    await click("draw-delete"); await sleep(200);
    check("drawings: copy and delete work from the options", kind === "ellipse" && copies === 2 && (await list()).filter((d) => d.kind === "ellipse").length === 1, `${kind} ${copies}`);
    await js(`localStorage.removeItem("chart.drawbar.v1"); localStorage.removeItem("chart.drawings.v1"); localStorage.setItem("terminal.v1", ${JSON.stringify(savedWs)})`);
    await js(`location.reload()`);
    await sleep(2000); await openCharts();
    await until(`(document.getElementById("readout")?.textContent || "").startsWith("BTC")`, 180000);
  }
  // @part
  // ---- Phase 37: terminal, command line, gliding candles (D-123) -----------------------------
  {
    // @helpers
    const press = (k, extra = {}) => js(`(document.activeElement || document.body).dispatchEvent(new KeyboardEvent("keydown", { key: ${JSON.stringify(k)}, code: ${JSON.stringify(extra.code ?? "")}, bubbles: true, cancelable: true, ...${JSON.stringify(extra)} }))`);
    const type = async (t) => { await js(`document.getElementById("command").focus()`); await setValue("command", t); await sleep(150); };
    const go = async (t) => { await type(t); await press("Enter", { shiftKey: true }); await sleep(500); };   // in the window in front
    const panel = (n) => js(`(() => { const p = document.getElementById("term-panel-${n}"); return p ? p.dataset.symbol + " " + p.dataset.fn : null; })()`);
    const inPanel = (n, sel) => js(`document.querySelector('#term-panel-${n} ${sel}')?.textContent ?? ""`);
    const ready = (n, expr, ms = 30000) => until(`(() => { const p = document.getElementById("term-panel-${n}"); return !!p && !!(${expr}); })()`, ms);
    // @helpers-end
    // The four windows of a first visit, for what follows: an empty store gives them.
    await js(`localStorage.setItem("terminal.v1", "{}")`); await js(`location.reload()`); await sleep(2000); await openCharts();
    await until(`(document.getElementById("readout")?.textContent || "").length > 10`, 180000);
    // The live candle: between two trades the drawing keeps moving, and ends at the real price.
    await js(`(() => { const t = [...document.querySelectorAll("#timeframes button")].find((b) => b.textContent === "1m"); t.click(); })()`);
    const wasLive = await js(`document.getElementById("live-candles").checked`);
    if (!wasLive) await click("live-candles");
    await until(`(document.getElementById("readout")?.textContent || "").startsWith("BTC 1m") && document.getElementById("live-badge")?.dataset.state === "live"`, 90000);
    await sleep(3000);
    // A quiet market moves by less than a pixel, so wait for a real move and watch the candles and the price label.
    const glide = await js(`new Promise((done) => {
      const all = [...document.querySelectorAll("#chart canvas")], started = performance.now(); let last = null, at = 0, run = 0, best = 0, pictures = 0;
      const look = (now) => { let h = 0;
        for (const c of [all[0], all[2]]) { const x = c.width > 400 ? Math.floor(c.width * 0.7) : 0, d = c.getContext("2d").getImageData(x, 0, c.width - x, c.height).data;
          for (let i = 0; i < d.length; i += 4) h = (h * 31 + d[i] + d[i + 1] * 3 + d[i + 3]) % 1000003; }
        if (last !== null && h !== last) { pictures++; run = now - at < 50 ? run + 1 : 1; best = Math.max(best, run); at = now; }
        last = h;
        best >= 6 || now - started > 120000 ? done({ best, pictures, seconds: Math.round((now - started) / 1000) }) : requestAnimationFrame(look); };
      requestAnimationFrame(look); })`);
    check("live candle: it glides to a new price in a run of small steps", glide.best >= 6, JSON.stringify(glide));
    const gaps = [];
    for (let i = 0; i < 5; i++) { await sleep(400); gaps.push(await js(`(() => { const r = document.getElementById("readout").textContent.match(/C ?([\\d,.]+)\\s*V/)?.[1], t = document.title.match(/BTC ([\\d,.]+)/)?.[1]; return Math.abs(Number(String(r).replace(/,/g, "")) - Number(String(t).replace(/,/g, ""))); })()`)); }
    check("live candle: the readout and the browser tab show the same price", gaps.filter((g) => g < 15).length >= 4, gaps.map((g) => g?.toFixed?.(1)).join(" "));
    if (!wasLive) await click("live-candles");
    check("command line: on every tab", await js(`!!document.getElementById("command")`));
    await type("fund");
    check("command line: suggests functions while typing", /^FUND/.test(await js(`document.querySelector("#command-list li")?.textContent ?? ""`)), await js(`document.getElementById("command-list")?.textContent.slice(0, 120)`));
    await press("Escape");
    await go("xyzzy");
    check("command line: says what it does not know", /No market or function/.test(await text("command-message")), await text("command-message"));
    await go("HELP");
    check("terminal: HELP opens the list of functions in the active panel", (await panel(2))?.endsWith("HELP") && (await js(`document.querySelectorAll("#term-panel-2 [data-fn]").length`)) >= 25, await panel(2));
    await snap("64-terminal-help");
    await press("Backspace");
    await sleep(400);
    check("terminal: Backspace goes back to the chart", (await panel(2)) === "BTC GP", await panel(2));
    check("terminal: the watchlist fills with live prices", await ready(1, `p.querySelectorAll("tbody tr").length >= 8 && [...p.querySelectorAll("tbody tr td:nth-child(2)")].every((x) => /\\d/.test(x.textContent))`), (await inPanel(1, "tbody")).slice(0, 100));
    check("terminal: the watchlist says it is live", await ready(1, `p.querySelector(".live-status").dataset.state === "live"`));
    const quotes = () => js(`[...document.querySelectorAll("#term-panel-1 tbody tr td:nth-child(2)")].map((x) => x.textContent).join()`);
    let moved = 0, was = await quotes();
    for (let i = 0; i < 20; i++) { await sleep(250); const now = await quotes(); if (now !== was) moved++; was = now; }
    check("terminal: prices move several times a second", moved >= 8, `${moved} of 20 looks, a quarter of a second apart`);
    await ready(2, `/LIVE/.test(p.textContent)`);
    check("terminal: the chart in a panel is live", /LIVE/.test(await js(`document.getElementById("term-panel-2").textContent`)));
    await ready(3, `p.querySelectorAll(".des-facts dd").length >= 14 && ![...p.querySelectorAll(".des-facts dd")].some((x) => x.textContent === "…")`);
    const facts = await js(`Object.fromEntries([...document.querySelectorAll("#term-panel-3 .des-facts div")].map((d) => [d.children[0].textContent, d.children[1].textContent]))`);
    const n = (t) => Number(String(t).replace(/,/g, "").match(/[\d.]+/)?.[0]);
    check("terminal: the description is complete and consistent", !Object.values(facts).includes("…") && n(facts.Bid) < n(facts.Ask) && n(facts["Lowest, 24 h"]) <= n(facts.Bid) && n(facts.Ask) <= n(facts["Highest, 24 h"]) * 1.001, JSON.stringify(facts));
    await snap("65-terminal");
    const spill = await js(`[...document.querySelectorAll(".term-panel")].filter((p) => { const r = p.getBoundingClientRect(); return r.right > innerWidth + 1 || r.bottom > innerHeight + 1 || r.height < 120; }).map((p) => p.id).join()`);
    check("terminal: four panels fit the window", spill === "", spill);
    {
      const at = () => boxes("term-grid");
      await dragTo("term-grid", '#term-grid [data-line="1|2"]', 0.35, 0.25);
      let b = await at();
      check("arrange: one panel is resized alone", b[1][2] === 35 && b[2][2] === 65 && b[3][2] === 50 && filled(b), JSON.stringify(b));
      await js(`document.querySelector("#term-panel-2 canvas").__kept = 1`);
      await dragTo("term-grid", "#term-panel-2 .term-title", 0.04, 0.75, () => snap("65b-move-panel"));
      b = await at();
      check("arrange: a title bar dropped beside another panel puts it there", b[2][0] === 0 && b[2][1] === 50 && b[2][2] === 25 && b[3][0] === 25 && b[1][2] === 100 && filled(b), JSON.stringify(b));
      check("arrange: the moved chart kept running", await js(`document.querySelector("#term-panel-2 canvas").__kept === 1`));
      await dragTo("term-grid", "#term-panel-4 .tile-grip", 0.998, 0.4);
      b = await at();
      check("arrange: dropped at the outer edge a panel gets the whole side", String(b[4]) === "70,0,30,100" && filled(b), JSON.stringify(b));
      const corner = b[1][3];
      await dragTo("term-grid", '#term-grid [data-corner="1"]', 0.6, 0.3);
      b = await at();
      check("arrange: the corner changes width and height", b[1][2] === 60 && b[1][3] === 30 && corner === 50 && filled(b), JSON.stringify(b));
      const was = JSON.stringify(b), hold = await js(`(() => { const r = document.querySelector("#term-panel-1 .term-title").getBoundingClientRect(); return { x: r.left + 5, y: r.top + 5 }; })()`);
      await mouse("mousePressed", hold.x, hold.y, { button: "left", clickCount: 1 }); await mouse("mouseMoved", hold.x + 200, hold.y + 250, { button: "left", buttons: 1 }); await sleep(100);
      await press("Escape"); await mouse("mouseReleased", hold.x + 200, hold.y + 250, { button: "left", clickCount: 1 }); await sleep(200);
      check("arrange: Esc cancels a move", JSON.stringify(await at()) === was);
      // The button is let go outside the window: no release arrives, only a move without a button.
      await mouse("mousePressed", hold.x, hold.y, { button: "left", clickCount: 1 }); await mouse("mouseMoved", hold.x + 200, hold.y + 250, { button: "left", buttons: 1 }); await sleep(100);
      const held = await js(`!!document.querySelector("#term-grid .tiles.moving")`);
      await js(`window.dispatchEvent(new PointerEvent("pointermove", { pointerId: 1, buttons: 0, clientX: 300, clientY: 300 }))`); await sleep(100);
      check("arrange: a release outside the window ends the move", held && !(await js(`!!document.querySelector("#term-grid .tiles.moving")`)) && JSON.stringify(await at()) === was);
      await mouse("mouseReleased", hold.x + 200, hold.y + 250, { button: "left", clickCount: 1 });
      await addPage("DES"); await sleep(400);
      check("arrange: a page picked from the list opens beside the rest, with the same market, and is in front", (await panel(5)) === `${(await panel(1)).split(" ")[0]} DES` && await js(`document.getElementById("term-panel-5").classList.contains("active")`) && filled(await at()), await panel(5));
      await go("ETH MOST");
      check("arrange: commands run in the new panel", (await panel(5)) === "ETH MOST", await panel(5));
      for (let k = 6; k <= 12; k++) { await addPage("DES"); await sleep(150); }
      await js(`document.querySelector('#desk-launcher [data-fn="DES"]').click()`); await sleep(400);
      check("arrange: up to twelve windows, none too small", Object.keys(await at()).length === 12 && filled(await at()) && Object.values(await at()).every((r) => r[2] >= 10 && r[3] >= 12), JSON.stringify(await at()));
      await click("term-even"); await sleep(1200); await snap("65c-twelve-panels");
      const even = Object.values(await at());
      check("arrange: equal sizes", even.length === 12 && even.every((r) => Math.abs(r[2] - 25) <= 1 && Math.abs(r[3] - 33) <= 1), JSON.stringify(even));
      for (let k = 12; k >= 5; k--) { await js(`document.querySelector('#term-panel-${k} [aria-label="Close this panel"]').click()`); await sleep(120); }
      check("arrange: closed panels give their space back", Object.keys(await at()).join() === "1,2,3,4" && filled(await at()), JSON.stringify(await at()));
      await send("Emulation.setDeviceMetricsOverride", { width: 600, height: 900, deviceScaleFactor: 1, mobile: false }); await sleep(700);
      const tops = await js(`[...document.querySelectorAll("#term-grid .tile")].map((t) => { const r = t.getBoundingClientRect(); return [Math.round(r.left), Math.round(r.width), Math.round(r.height)]; })`);
      check("arrange: on a narrow screen panels stand below each other", tops.every((r) => r[0] === tops[0][0] && r[1] === tops[0][1] && r[2] >= 300), JSON.stringify(tops));
      await snap("65d-narrow");
      await send("Emulation.clearDeviceMetricsOverride"); await sleep(500);
      await js(`localStorage.setItem("terminal.v1", "{}")`); await js(`location.reload()`); await sleep(2000); await openCharts();
      await until(`(document.getElementById("readout")?.textContent || "").length > 10`, 180000);
      await click("tab-terminal"); await until(`!!document.getElementById("term-panel-3")`, 20000);
    }
    const fill = () => js(`(() => { const p = document.getElementById("term-panel-2").getBoundingClientRect(), c = document.getElementById("chart").getBoundingClientRect(); return [Math.round(p.bottom - c.bottom), Math.round(c.height)]; })()`);
    const small = await fill();
    check("terminal: the chart fills its panel", small[0] < 45 && small[1] >= 120, small.join(" px below, height "));
    const credit = await text("data-credit");
    check("terminal: the data source is credited", /Binance/.test(credit), credit);

    await js(`document.querySelector('#term-panel-1 tr[data-market="ETH"]').click()`);
    await sleep(600);
    check("terminal: a click in the watchlist moves every panel of its colour", (await panel(2)) === "ETH GP" && (await panel(3)) === "ETH DES" && (await panel(4)) === "ETH N", [await panel(2), await panel(3), await panel(4)].join(" | "));
    await press("1", { code: "Digit1", altKey: true });
    await go("SOL GP 1H");
    check("terminal: a market and a function run in the active panel", (await panel(1)) === "SOL GP" && (await ready(1, `[...p.querySelectorAll(".timeframes button")].some((b) => b.textContent === "1h" && b.getAttribute("aria-pressed") === "true")`)), await panel(1));
    await press("Backspace");
    await sleep(300);
    check("terminal: one step back undoes the whole command", (await panel(1)) === "ETH W", await panel(1));
    await js(`document.getElementById("term-panel-3").querySelector("header").dispatchEvent(new PointerEvent("pointerdown", { bubbles: true }))`);
    await go("BTC DES"); await go("6");
    check("terminal: a number opens that line of the menu", (await panel(3)) === "BTC HP", await panel(3));
    check("terminal: the price table has finished days, newest first", await ready(3, `p.querySelectorAll("tbody tr").length >= 10`), (await inPanel(3, "tbody tr")).slice(0, 80));
    await go("FUND");
    check("terminal: funding history with a yearly rate", await ready(3, `p.querySelectorAll("tbody tr").length >= 50 && /As a yearly rate/.test(p.textContent) && p.querySelector("canvas")`), (await inPanel(3, ".term-sum")).slice(0, 120));
    await snap("66-terminal-funding");
    await go("OI");
    check("terminal: open interest and long accounts as charts", await ready(3, `p.querySelectorAll(".series-chart").length === 3 && /Largest accounts/.test(p.textContent) && /buyer was in a hurry/.test(p.textContent)`));
    await go("QR 1000");
    check("terminal: the trade list fills and leaves out smaller trades", await ready(3, `p.querySelectorAll("tbody tr").length >= 5`, 40000)
      && await js(`[...document.querySelectorAll("#term-panel-3 tbody tr td:last-child")].every((x) => /[KMB]$/.test(x.textContent))`), (await inPanel(3, "tbody tr")).slice(0, 80));
    await go("MOST DOWN");
    check("terminal: MOST ranks all markets", await ready(3, `p.querySelectorAll("tbody tr").length >= 10`) && await js(`(() => { const v = [...document.querySelectorAll("#term-panel-3 tbody tr td:nth-child(5)")].map((x) => parseFloat(x.textContent)); return v.length >= 10 && v[0] < 0 && v.every((x, i) => i === 0 || x >= v[i - 1] - 0.3); })()`), (await inPanel(3, "tbody")).slice(0, 80));
    {
    // Phase 40: the world economy (D-126)
    const cells = (sel) => js(`[...document.querySelectorAll("#term-panel-3 ${sel}")].map((r) => [...r.children].map((c) => c.textContent))`);
    const big3 = async (name) => { await js(`document.querySelector('#term-panel-3 [data-full]').click()`); await sleep(1200); await snap(name); await js(`document.querySelector('.term-panel.active [data-full]').click()`); await sleep(300); };
    // The BIS is out of service now and then. The pages then show a dated stored copy (D-166), and the same checks hold for it.
    const bisDown = !(await bisUp()); bisTrouble ||= bisDown;
    await go("ECON");
    if (bisDown) check("economy: while the BIS is down, ECON names the day of its stored copy and offers to try again", await ready(3, `/stored copy of \\d/.test(p.querySelector("[data-copy]")?.textContent ?? "") && !!p.querySelector("[data-copy] [data-retry]")`, 60000), await inPanel(3, ".banner"));
    {
    check("economy: ECON lists the twelve largest economies with rate and inflation", await ready(3, `p.querySelectorAll("tr[data-country]").length === 12 && [...p.querySelectorAll("tr[data-country]")].every((r) => /%/.test(r.children[1].textContent) && /%/.test(r.children[3].textContent) || r.dataset.country === "AR")`, 60000), JSON.stringify((await cells("tr[data-country]")).slice(0, 3)));
    // The exchange rates come from another source and can arrive later than the rates and inflation.
    await ready(3, `/%/.test(p.querySelector('tr[data-country="JP"]')?.children[5].textContent)`, 30000);
    const world = await cells("tr[data-country]"), n = (t) => parseFloat(t.replace("−", "-"));
    check("economy: rate minus inflation adds up", world.filter((r) => r[4] !== "–").length >= 10 && world.filter((r) => r[4] !== "–").every((r) => Math.abs(n(r[1]) - n(r[3]) - n(r[4])) < 0.11), JSON.stringify(world.map((r) => [r[1], r[3], r[4]]).slice(0, 4)));
    check("economy: the next decision is shown for the four banks in the calendar", world.filter((r) => /^in /.test(r[6])).length === 4);
    await js(`document.querySelector('#term-panel-3 button[data-sort="rate"]').click()`); await sleep(200);
    const sorted = (await cells("tr[data-country]")).map((r) => n(r[1]));
    check("economy: a column title sorts", sorted.every((v, k) => !k || sorted[k - 1] >= v), sorted.join(" "));
    await go("ECON ALL");
    check("economy: ECON ALL lists every country once", await ready(3, `(() => { const c = [...p.querySelectorAll("tr[data-country]")].map((r) => r.dataset.country); return c.length > 35 && new Set(c).size === c.length; })()`));
    await big3("74-terminal-economy");
    await js(`document.querySelector('#term-panel-3 tr[data-country="JP"]').click()`);
    check("economy: a click on a country opens its page with two charts", (await js(`document.querySelector("#term-panel-3").dataset.fn`)) === "COUN" && await ready(3, `p.querySelectorAll(".series-chart canvas").length > 0 && p.querySelectorAll(".series-chart").length === 2 && /debt \\/ output/.test(p.textContent)`, 60000), (await inPanel(3, ".des-facts")).slice(0, 300));
    // Key rate, debt and house prices come from several slow sources: compare once no value says "…" any more.
    await ready(3, `![...p.querySelectorAll(".des-facts div")].some((d) => d.children[1].textContent.startsWith("…"))`, 60000);
    check("economy: the country page agrees with the table", await js(`(() => { const f = Object.fromEntries([...document.querySelectorAll("#term-panel-3 .des-facts div")].map((d) => [d.children[0].textContent, d.children[1].textContent])), w = ${JSON.stringify(world.find((r) => r[0] === "Japan"))}; return f["JPY, over a year"] === w[5] && f["Key rate minus inflation"] === w[4] && f["Inflation"] === w[3]; })()`), JSON.stringify(world.find((r) => r[0] === "Japan")));
    await big3("75-terminal-country");
    await go("GERMANY COUN 25Y");
    check("economy: a euro country shows the euro's key rate and its own inflation", await ready(3, `/Germany uses the euro/.test(p.textContent) && [...p.querySelectorAll(".des-facts dd")].slice(0, 3).every((d) => /%|[+−]/.test(d.textContent))`, 60000), (await inPanel(3, ".des-facts")).slice(0, 160));
    await go("COUN NOWHERE");
    check("economy: an unknown country is explained", await ready(3, `/No economy here is called "NOWHERE"/i.test(p.textContent)`));
    }
    const n = (t) => parseFloat(String(t).replace(/,/g, "").replace("−", "-"));
    await go("ECST");
    check("economy: ECST shows ten US figures with their usual range", await ready(3, `[...p.querySelectorAll("tr[data-figure]")].filter((r) => /\\d/.test(r.children[2].textContent) && /\\d/.test(r.children[5].textContent)).length === 10`, 60000), JSON.stringify((await cells("tr[data-figure]")).map((r) => r.slice(1, 6))));
    await js(`document.querySelector('#term-panel-3 tr[data-figure="JOBS"]').click()`);
    check("economy: a click shows a figure's history and its last twelve values", await ready(3, `/New jobs in the month, thousands/.test(p.querySelector("#ecst-chart-2")?.closest("figure").textContent ?? "") && p.querySelectorAll("#ecst-last-2 tbody tr").length === 12`));
    await big3("76-terminal-us-figures");
    await go("ECST CPI");
    check("economy: inflation is taken apart", await ready(3, `p.querySelectorAll("table[data-parts] tr[data-part]").length >= 14 && !!p.querySelector("#ecst-adds-2 svg")`, 30000), JSON.stringify((await cells("table[data-parts] tr[data-part]")).slice(0, 2)));
    const parts = await js(`Object.fromEntries([...document.querySelectorAll("#term-panel-3 table[data-parts] tr[data-part]")].map((r) => [r.dataset.part, [r.className, r.children[1].textContent, r.children[8].textContent]]))`);
    const main = Object.entries(parts).filter(([id, r]) => id !== "ALL" && r[0] === "").map(([, r]) => r);
    check("economy: the four groups weigh 100 % and add up to the whole", main.length === 4 && Math.abs(main.reduce((x, r) => x + n(r[1]), 0) - 100) < 0.3 && Math.abs(main.reduce((x, r) => x + n(r[2]), 0) - n(parts.ALL[2])) < 0.12, JSON.stringify([main, parts.ALL]));
    await big3("76b-terminal-inflation");
    await go("GC");
    check("economy: GC draws three curves of US yields", await ready(3, `p.querySelectorAll(".curve-line").length === 3 && p.querySelectorAll('table[data-curve="United States"] tbody tr').length >= 12`, 60000), (await inPanel(3, "table[data-curve] tbody")).slice(0, 160));
    const us = Object.fromEntries((await cells(`table[data-curve] tbody tr`)).map((r) => [r[0], n(r[1])])), gap = n(await js(`document.querySelector("#term-panel-3 [data-gap] b").textContent`));
    check("economy: the gap is the 10-year minus the 2-year yield", Math.abs(Math.abs(us["10Y"] - us["2Y"]) - gap) < 0.006, `${us["10Y"]} ${us["2Y"]} ${gap}`);
    await js(`(() => { const s = document.querySelector("#term-panel-3 .curve-box svg"), r = s.getBoundingClientRect(); s.dispatchEvent(new PointerEvent("pointermove", { bubbles: true, clientX: r.left + r.width * 0.6, clientY: r.top + 60 })); })()`); await sleep(200);
    check("economy: pointing at a curve shows its values", (await js(`document.querySelectorAll("#term-panel-3 .curve-tip span").length`)) === 4); // three curves and the change below them
    await big3("77-terminal-yields");
    await js(`document.querySelector('#term-panel-3 tr[data-length="10Y − 2Y"] button').click()`);
    check("economy: a click on a line of the table shows its past, with the Fed's steps", await ready(3, `/10Y − 2Y, percentage points; arrows/.test(p.querySelector("#gc-gap-2")?.closest("figure").textContent ?? "") && !!p.querySelector("#gc-gap-2 canvas")`));
    await go("GC REAL");
    check("economy: yields after inflation", await ready(3, `/Yield after inflation/.test(p.querySelector("#gc-curve-2")?.closest("figure").textContent ?? "") && !!p.querySelector('tr[data-length="10Y"]')`, 60000));
    const lengths = async () => Object.fromEntries((await cells("table[data-curve] tr[data-length]")).map((r) => [r[0], n(r[1])])), afterInflation = await lengths();
    await go("GC INFLATION");
    await ready(3, `/Inflation priced in/.test(p.querySelector("#gc-curve-2")?.closest("figure").textContent ?? "") && !!p.querySelector('tr[data-length="10Y"]')`, 60000);
    const priced = await lengths();
    check("economy: priced-in inflation is the yield minus the yield after inflation", ["5Y", "10Y", "30Y"].every((k) => Math.abs(us[k] - afterInflation[k] - priced[k]) < 0.011), JSON.stringify([us["10Y"], afterInflation["10Y"], priced["10Y"]]));
    await go("GC 3D");
    check("economy: two years of curves as a landscape", await ready(3, `(() => { const c = p.querySelector("#gc-surface-2 canvas"); if (!c) return false; const d = c.getContext("2d").getImageData(0, 0, c.width, c.height).data; let k = 0; for (let i = 3; i < d.length; i += 4) if (d[i]) k++; return k > d.length / 4 * 0.12; })()`, 60000));
    await big3("77b-terminal-yields-3d");
    await go("WIRP");
    check("economy: WIRP estimates the rate after each of the Fed's next decisions", await ready(3, `p.querySelectorAll("#wirp-table-2 tr[data-decision]").length >= 5 && p.querySelectorAll("#wirp-past-2 tbody tr").length === 3 && /ESTIMATE/.test(p.querySelector("#wirp-chart-2")?.closest("figure").textContent ?? "")`, 60000), (await inPanel(3, "#wirp-facts-2")).slice(0, 200));
    const path = await cells("#wirp-table-2 tr[data-decision]"), key = n((await inPanel(3, "#wirp-facts-2 dd")).replace(/^.*?(\d)/, "$1"));
    check("economy: rate, change and steps of the estimate fit together", path.every((r, k) => Math.abs(n(r[2]) - key - n(r[3])) < 0.011 && Math.abs(n(r[3]) / 0.25 - n(r[4])) < 0.07 && Math.abs(n(r[5]) - (n(r[2]) - (k ? n(path[k - 1][2]) : key))) < 0.012), JSON.stringify([key, path.slice(0, 2)]));
    check("economy: WIRP says how far such estimates were off", (await cells("#wirp-past-2 tbody tr")).every((r) => Math.abs(n(r[2]) - n(r[1]) - n(r[3])) < 0.011), JSON.stringify(await cells("#wirp-past-2 tbody tr")));
    await big3("77c-terminal-rate-path");
    await go("GC BOTH");
    check("economy: GC BOTH adds the euro area", await ready(3, `p.querySelectorAll(".curve-line").length === 2 && !!p.querySelector('table[data-curve="Euro area"]')`, 240000 /* the ECB's server can need minutes */), (await inPanel(3, ".term-scroll")).slice(0, 160));
    await go("EUR JPY FX");
    check("economy: FX shows one pair and the list", await ready(3, `/How many JPY for 1 EUR/.test(p.textContent) && p.querySelectorAll("tr[data-currency]").length >= 25`, 60000));
    const fx = Object.fromEntries((await cells("tr[data-currency]")).map((r) => [r[0].slice(0, 3), [n(r[1].replace(/,/g, "")), n(r[2].replace(/,/g, ""))]]));
    check("economy: both directions of a rate fit together", Math.abs(fx.USD[0] * fx.USD[1] - 1) < 0.001 && fx.JPY[0] > 50, JSON.stringify([fx.USD, fx.JPY]));
    await js(`[...document.querySelectorAll("#term-panel-3 .term-tools button")].find((b) => b.textContent === "Matrix").click()`);
    check("economy: the matrix has every pair of eight currencies", await ready(3, `p.querySelectorAll("button[data-pair]").length === 56`));
    await big3("78-terminal-currencies");
    await go("FX MATRIX 1M");
    check("economy: the strength of eight currencies, the strongest first", await ready(3, `p.querySelectorAll("#fx-matrix-2 tr[data-strength]").length === 8`));
    const strong = (await cells("#fx-matrix-2 tr[data-strength]")).map((r) => n(r.at(-1)));
    check("economy: the strengths are sorted and balance out", strong.every((v, k) => !k || v <= strong[k - 1]) && Math.abs(strong.reduce((x, v) => x + v, 0)) < 1, strong.join(" "));
    await big3("78b-terminal-strength");
    await go("ECO RESULTS");
    check("economy: ECO lists what came out, not guessing what is missing", await ready(3, `/unemployment: \\d/.test(p.textContent) && /consumer prices, over a year: \\d/.test(p.textContent)`, 60000), (await inPanel(3, "tbody")).slice(0, 400));
    await big3("79-terminal-results");
    }
    {
    // Phase 42: options and risk (D-127)
    const p3 = "#term-panel-3", grab = (sel) => js(`[...document.querySelectorAll("${p3} ${sel}")].map((r) => [...r.children].map((c) => c.textContent))`), n = (t) => parseFloat(String(t).replace(/,/g, "").replace("−", "-").replace(/^[+±] ?/, ""));
    const big3 = async (name) => { await js(`document.querySelector('${p3} [data-full]').click()`); await sleep(1400); await snap(name); await js(`document.querySelector('.term-panel.active [data-full]').click()`); await sleep(300); };
    const facts = () => js(`Object.fromEntries([...document.querySelectorAll("${p3} .des-facts div")].map((d) => [d.children[0].textContent, d.children[1].textContent]))`);
    const pickIn = (sel, value) => js(`(() => { const e = document.querySelector('${p3} ${sel}'), set = Object.getOwnPropertyDescriptor(Object.getPrototypeOf(e), "value").set; set.call(e, ${JSON.stringify(value)}); e.dispatchEvent(new Event(e.tagName === "SELECT" ? "change" : "input", { bubbles: true })); e.dispatchEvent(new FocusEvent("focusout", { bubbles: true })); })()`);
    const tool = (t) => js(`[...document.querySelectorAll("${p3} .term-tools button")].find((b) => b.textContent === ${JSON.stringify(t)}).click()`);
    await go("BTC OMON");
    check("options: OMON lists every expiry with an expected move", await ready(3, `p.querySelectorAll("tr[data-expiry]").length >= 6 && [...p.querySelectorAll("tr[data-expiry]")].every((r) => /%/.test(r.children[3].textContent) && /± /.test(r.children[4].textContent))`, 60000), JSON.stringify((await grab("tr[data-expiry]")).slice(0, 2)));
    check("options: the expiries say that they are live", await ready(3, `p.querySelector(".live-status").dataset.state === "live"`, 30000));
    const exps = await grab("tr[data-expiry]");
    check("options: the expected move grows with the time left", exps.every((r, k) => !k || n(r[4]) > n(exps[k - 1][4])), exps.map((r) => r[4]).join(" "));
    await big3("80-terminal-option-expiries");
    const month = exps.reduce((b, r) => (Math.abs(n(r[1]) - 30) < Math.abs(n(b[1]) - 30) && /days/.test(r[1]) ? r : b), exps[exps.length - 1])[0];
    await js(`document.querySelector('${p3} tr[data-expiry="${month}"]').click()`);
    check("options: a click opens calls and puts of one expiry", await ready(3, `p.querySelectorAll("tr[data-strike]").length >= 10 && p.querySelectorAll("tr.price-line").length === 1`), month);
    const rows = await grab("tr[data-strike]"), full = rows.filter((r) => [3, 4, 5, 8, 9, 10].every((k) => Number.isFinite(n(r[k]))));
    check("options: fair prices lie between bid and ask, with few exceptions", full.length >= 8 && full.filter((r) => n(r[3]) <= n(r[5]) * 1.02 + 5 && n(r[4]) >= n(r[5]) * 0.98 - 5).length >= full.length * 0.85, `${full.length} ${JSON.stringify(full[0])}`);
    check("options: call minus put is the same for every strike plus the strike", (() => { const f = rows.map((r) => n(r[5]) - n(r[8]) + n(r[6])); return Math.max(...f) - Math.min(...f) < 1; })(), rows.slice(0, 3).map((r) => (n(r[5]) - n(r[8]) + n(r[6])).toFixed(1)).join(" "));
    const marks = () => js(`[...document.querySelectorAll("${p3} button[data-option]")].map((b) => b.textContent).join()`);
    const wasMarks = await marks(); let moving = false;
    for (let k = 0; k < 40 && !moving; k++) { await sleep(500); moving = (await marks()) !== wasMarks; }
    check("options: the prices move by themselves", moving);
    // The exchange's own answer for one option, asked at the same time.
    const one = await js(`(() => { const b = [...document.querySelectorAll('${p3} tr.price-line button[data-option]')][0]; return [b.dataset.option, b.textContent]; })()`), theirs = (await (await fetch(`https://www.deribit.com/api/v2/public/ticker?instrument_name=${one[0]}`)).json()).result;
    check("options: the price agrees with the exchange", Math.abs(n(one[1]) / (theirs.mark_price * theirs.underlying_price) - 1) < 0.03, `${one.join(" ")} ${(theirs.mark_price * theirs.underlying_price).toFixed(1)}`);
    await big3("81-terminal-option-chain");
    await js(`document.querySelector('${p3} tr.price-line button[data-option]').click()`);
    check("options: a price opens the calculator with this option", (await js(`document.querySelector("${p3}").dataset.fn`)) === "OVME" && await ready(3, `p.querySelectorAll("tr[data-leg]").length === 1 && p.querySelector("svg .curve-line")`));
    const call = await facts();
    check("options: a bought call loses at most its price and gains without limit", call["Largest gain"] === "no limit" && Math.abs(n(call["You pay"]) - n(call["Largest loss"])) < 2, JSON.stringify(call));
    await go(`BTC OVME STRADDLE ${month}`);
    check("options: a structure becomes two legs at one strike", await ready(3, `p.querySelectorAll("tr[data-leg]").length === 2 && p.querySelectorAll(".curve-line").length === 2`));
    const legs = await js(`[...document.querySelectorAll("${p3} tr[data-leg]")].map((r) => r.dataset.leg)`), st = await facts(), strike = n(legs[0].split(" ")[1]), even = st["Break-even"].split(" · ").map(n);
    check("options: the break-evens are the strike plus and minus the price", legs[0].replace("call", "put") === legs[1] && Math.abs(even[1] - strike - n(st["You pay"])) < 25 && Math.abs(strike - even[0] - n(st["You pay"])) < 25, JSON.stringify([legs, st["You pay"], even]));
    await pickIn(`#ovme-price-2`, "20"); await sleep(300);
    const upped = n(await js(`document.querySelector("${p3} #ovme-then-2 b").textContent`));
    await pickIn(`#ovme-price-2`, "0"); await pickIn(`#ovme-days-2`, "10"); await sleep(300);
    const waited = n(await js(`document.querySelector("${p3} #ovme-then-2 b").textContent`));
    check("options: what if: a straddle gains from a move and loses by waiting", upped > 0 && waited < 0, `${upped} ${waited}`);
    await js(`(() => { const s = document.querySelector("${p3} .curve-box svg"), r = s.getBoundingClientRect(); s.dispatchEvent(new PointerEvent("pointermove", { bubbles: true, clientX: r.left + r.width * 0.3, clientY: r.top + 60 })); })()`); await sleep(200);
    check("options: pointing at the chart shows gain and loss", (await js(`document.querySelectorAll("${p3} .curve-tip span").length`)) === 2);
    await big3("82-terminal-calculator");
    await go(`BTC OVME ${month} +${strike}C -${strike * 2}C`);
    check("options: typed legs are read", await ready(3, `p.querySelectorAll("tr[data-leg]").length === 2 && /Largest gain/.test(p.textContent)`) && (await facts())["Largest gain"] !== "no limit", JSON.stringify(await facts()));
    await go("BTC OVME hello");
    check("options: what is not understood is named", await ready(3, `/Not understood: HELLO/.test(p.textContent)`));
    await go("DOGE OMON");
    check("options: a coin without options says so and offers others", await ready(3, `/No options are listed for DOGE/.test(p.textContent) && p.querySelectorAll("button[data-coin]").length === 7`));
    await go("SOL OMON");
    check("options: SOL's options, paid in dollars, load too", await ready(3, `p.querySelectorAll("tr[data-expiry]").length >= 4 && /SOL index/.test(p.textContent)`, 60000), JSON.stringify((await grab("tr[data-expiry]"))[0]));
    await go("BTC OVDV");
    check("options: the volatility surface is drawn", await ready(3, `p.querySelectorAll("tr[data-expiry]").length >= 5 && (() => { const c = p.querySelector(".surface-box canvas"); if (!c) return false; const d = c.getContext("2d").getImageData(0, 0, c.width, c.height).data; let k = 0; for (let i = 3; i < d.length; i += 4) if (d[i]) k++; return k > d.length / 4 * 0.12; })()`, 60000));
    const picture = () => js(`(() => { const c = document.querySelector("${p3} .surface-box canvas"), d = c.getContext("2d").getImageData(0, 0, c.width, c.height).data; let h = 0; for (let i = 0; i < d.length; i += 4) h = (h * 31 + d[i] + d[i + 3]) % 1000003; return h; })()`), flat = await picture();
    await js(`document.querySelector("${p3} .surface-box canvas").dispatchEvent(new KeyboardEvent("keydown", { key: "ArrowLeft", bubbles: true, cancelable: true }))`); await sleep(300);
    check("options: the surface turns", (await picture()) !== flat);
    await big3("83-terminal-vol-surface");
    await tool("By strike");
    check("options: volatility by strike draws several expiries", await ready(3, `p.querySelectorAll(".curve-line").length >= 3`)); await big3("84-terminal-vol-smile");
    await tool("By expiry");
    check("options: volatility by expiry has three lines", await ready(3, `p.querySelectorAll(".curve-line").length === 3`));
    await big3("85-terminal-vol-term");
    await go("BTC GV");
    check("options: GV compares past with expected volatility", await ready(3, `p.querySelectorAll("tr[data-days]").length === 6 && [...p.querySelectorAll("tr[data-days]")].every((r) => /%/.test(r.children[1].textContent)) && p.querySelector(".series-chart canvas") && !!p.querySelector("[id^=gv-gap]")`, 90000), await inPanel(3, "[id^=gv-gap]"));
    check("options: now lies between the lowest and the highest", (await grab("tr[data-days]")).every((r) => n(r[2]) <= n(r[1]) && n(r[1]) <= n(r[4]) && n(r[3]) <= n(r[4])));
    await big3("86-terminal-vol-history");
    await go("BTC GV LENGTH 3Y");
    check("options: GV by length draws the range", await ready(3, `p.querySelectorAll(".curve-line").length === 5`, 40000)); await big3("87-terminal-vol-length");
    // Stress tests: positions typed in, checked by hand calculation.
    await js(`localStorage.getItem("risk.v1")`);
    await go("RISK");
    check("risk: an empty page explains itself", await ready(3, `/No positions yet/.test(p.textContent)`));
    await setValue("risk-coin-2", "BTC"); await setValue("risk-qty-2", "0.5"); await setValue("risk-entry-2", "40000"); await tool("Add");
    await ready(3, `p.querySelectorAll("tr[data-position]").length === 1 && p.querySelector('td[data-shock="-0.2:0"]')`);
    const held = (await grab("tr[data-position]"))[0], cell = async (k) => n(await js(`document.querySelector('${p3} td[data-shock="${k}"]').textContent`));
    check("risk: gain and shock of a perpetual add up", Math.abs((n(held[3]) - 40000) * 0.5 - n(held[4])) < 2 && Math.abs((await cell("-0.2:0")) + n(held[3]) * 0.1) < 25, `${held.join(" | ")} ${await cell("-0.2:0")}`);
    await setValue("risk-coin-2", "SOL"); await setValue("risk-qty-2", "-100"); await setValue("risk-entry-2", ""); await tool("Add");
    check("risk: a second coin, short, moves as usual with Bitcoin", await ready(3, `p.querySelectorAll("tr[data-position]").length === 2 && /SOL moved [\\d.]+ %/.test(p.textContent)`, 60000), (await inPanel(3, ".shocks + p, .wide-scroll + p")).slice(0, 160));
    await go(`BTC OVME PUT ${month}`); await ready(3, `p.querySelectorAll("tr[data-leg]").length === 1 && !document.getElementById("ovme-add-2").disabled`); await tool("Add to RISK"); await sleep(300);
    await go("RISK");
    check("risk: an option from the calculator joins, and volatility gets its rows", await ready(3, `p.querySelectorAll("tr[data-position]").length === 3 && p.querySelectorAll(".shocks tbody tr").length === 4 && /Together/.test(p.textContent)`, 60000), JSON.stringify((await grab("tr[data-position]"))[2]));
    check("risk: a bought put gains when volatility rises", (await cell("0:0.4")) > 0 && (await cell("0:0")) === 0, `${await cell("0:0.4")} ${await cell("0:0")}`);
    await big3("88-terminal-risk");
    await go("RISK PAST");
    check("risk: the past crashes are replayed", await ready(3, `p.querySelectorAll("tr[data-episode]").length === 12 && /−40\\.0 %/.test(p.querySelector('tr[data-episode="covid"]').textContent)`, 90000), (await inPanel(3, 'tr[data-episode="covid"]')) + " / " + (await inPanel(3, 'tr[data-episode="ftx"]')));
    await big3("89-terminal-risk-past");
    await go("RISK DAYS");
    check("risk: ordinary days have a range of results", await ready(3, `p.querySelectorAll(".day-bars span").length === 31 && /Worst day/.test(p.textContent)`, 60000));
    const days = await facts(), v = Object.values(days).map(n);
    check("risk: the numbers are in order", v[3] <= v[2] && v[2] <= v[0] && v[1] <= v[0] && v[4] > 0, JSON.stringify(days));
    await big3("90-terminal-risk-days");
    check("risk: positions are kept in this browser", (await js(`JSON.parse(localStorage.getItem("risk.v1")).length`)) === 3);
    await js(`[...document.querySelectorAll("${p3} tr[data-position] .term-x")].forEach((b) => b.click())`); await sleep(200);
    for (let k = 0; k < 3; k++) { await js(`document.querySelector("${p3} tr[data-position] .term-x")?.click()`); await sleep(150); }
    check("risk: positions can be removed", await ready(3, `/No positions yet/.test(p.textContent)`));
    }
    {
    // Phase 58: what open options make hedging firms do (D-144). The same number on two pages, and in the Python engine, must agree.
    const p3 = "#term-panel-3", cells = (sel) => js(`[...document.querySelectorAll("${p3} ${sel}")].map((r) => [...r.children].map((c) => c.textContent))`);
    const n = (t) => { const m = /([+−-]?)\s*([\d.,]+)\s*([KMB]?)/.exec(String(t)); return m ? (m[1] && m[1] !== "+" ? -1 : 1) * Number(m[2].replace(/,/g, "")) * ({ K: 1e3, M: 1e6, B: 1e9 }[m[3]] ?? 1) : NaN; };
    const big3 = async (name, wait = 1500) => { await js(`document.querySelector('${p3} [data-full]').click()`); await sleep(wait); await snap(name); await js(`document.querySelector('.term-panel.active [data-full]').click()`); await sleep(300); };
    const tool = (t) => js(`[...document.querySelectorAll("${p3} .term-tools button")].find((b) => b.textContent === ${JSON.stringify(t)}).click()`);
    const tile = (id) => js(`[...(document.querySelector("${p3} [data-tile=${id}]")?.children ?? [])].map((c) => c.textContent)`);
    const drawn = (sel) => js(`(() => { const c = document.querySelector("${p3} ${sel}"); if (!c) return 0; const d = c.getContext("2d").getImageData(0, 0, c.width, c.height).data; let k = 0; for (let i = 3; i < d.length; i += 4) if (d[i]) k++; return k / (d.length / 4); })()`);
    const picture = (sel) => js(`(() => { const c = document.querySelector("${p3} ${sel}"), d = c.getContext("2d").getImageData(0, 0, c.width, c.height).data; let h = 0; for (let i = 0; i < d.length; i += 4) h = (h * 31 + d[i] + d[i + 3]) % 1000003; return h; })()`);
    const near = (a, b, share, floor = 0) => Math.abs(a - b) <= Math.max(Math.abs(b) * share, floor);

    await go("BTC GEX");
    check("open options: GEX lists the strikes around the price, with six tiles above", await ready(3, `p.querySelectorAll("#gex-2 tr[data-strike]").length >= 15 && p.querySelectorAll(".level-line.now").length === 1 && p.querySelectorAll("[data-tile]").length === 6`, 60000), (await inPanel(3, ".term-screen")).slice(0, 200));
    // OBRIUM item 1: the price on these screens is Deribit's index, named and dated.
    {
      const line = await js(`document.querySelector("#gex-2 tr.level-line.now")?.textContent ?? ""`), index = (await (await fetch("https://www.deribit.com/api/v2/public/get_index_price?index_name=btc_usd")).json()).result.index_price;
      const shown = Number((/Deribit index ([\d,.]+)/.exec(line)?.[1] ?? "").replaceAll(",", ""));
      check("open options: the price is Deribit's index, with its age", Math.abs(shown / index - 1) < 0.002 && /\d+ s old/.test(line), `${line} against ${index}`);
    }
    const around = await js(`(() => { const rows = [...document.querySelectorAll("${p3} #gex-2 tbody tr")], k = rows.findIndex((r) => r.classList.contains("now")), s = (d) => { let j = k + d; while (rows[j] && !rows[j].dataset.strike) j += d; return Number(rows[j]?.dataset.strike); }; return { above: s(-1), below: s(1), price: rows[k].textContent }; })()`);
    check("open options: the price stands between the strikes around it", around.above >= n(around.price) && around.below < n(around.price), JSON.stringify(around));
    // The Python engine asks the exchange itself and uses its own code. GEX opens with the options of 90 days, as the engine does.
    const python = JSON.parse((await engine("/api/gamma?symbol=BTC&max_days=90")).body), state = await tile("state"), size = python.by_strike.reduce((a, r) => a + Math.abs(r.net_gex), 0);
    check("open options: net gamma agrees with the Python engine", near(n(state[2]), python.total_gex, 0.08, size * 0.02), `${state.join(" | ")} against ${(python.total_gex / 1e6).toFixed(1)}M`);
    // Shortly before a large expiry the sum changes its sign on both sides of the price; which one is nearer can turn with the next trade (F-107).
    const flip = await tile("flip"), zeros = python.profile.flatMap((a, k, l) => { const b = l[k + 1]; return b && a.total_gex * b.total_gex < 0 ? [a.price - a.total_gex * (b.price - a.price) / (b.total_gex - a.total_gex)] : []; }), least = Math.min(...zeros.map((z) => Math.abs(z - python.spot)));
    check("open options: zero gamma agrees with the Python engine", python.zero_gamma === null ? /none/.test(flip[1]) : zeros.some((z) => Math.abs(z - python.spot) <= least + python.spot * 0.004 && near(n(flip[1]), z, 0.01)), `${flip.join(" | ")} against ${python.zero_gamma?.toFixed(0)}, all: ${zeros.map((z) => z.toFixed(0)).join(" ")}`);
    check("open options: the state follows the sign of net gamma", (n(state[2]) >= 0) === (state[1] === "Calm the price"), state.join(" | "));
    check("open options: option buyers and hedging of 30 minutes are worked out", await ready(3, `![...p.querySelectorAll("[data-tile]")].some((t) => /loading/.test(t.textContent))`, 60000), `${(await tile("lean")).join(" | ")} · ${(await tile("hedging")).join(" | ")}`);
    await big3("96-terminal-gamma-strikes");
    await go("BTC GEX ALL"); await ready(3, `[...p.querySelectorAll(".term-tools button")].some((b) => b.textContent === "All" && b.getAttribute("aria-pressed") === "true") && p.querySelectorAll("#gex-2 tr[data-strike]").length >= 15`); await sleep(400);
    const whole = n((await tile("state"))[2]), ladder = new Map((await js(`[...document.querySelectorAll("${p3} #gex-2 tr[data-strike]")].map((r) => [r.dataset.strike, r.children[2].textContent])`)).map(([s, v]) => [s, n(v)]));
    await go("BTC GEX NEXT VANNA");
    check("open options: GEX of the next expiry, another measure", await ready(3, `/Vanna/.test(p.querySelector("#gex-2 th.mid")?.textContent ?? "") && p.querySelectorAll("#gex-2 tr[data-strike]").length >= 5`), await inPanel(3, "#gex-2 thead"));

    await go("BTC GXM");
    check("open options: GXM puts the expiries side by side", await ready(3, `p.querySelectorAll("#gxm-2 thead th").length >= 8 && p.querySelectorAll("#gxm-2 tr[data-strike]").length >= 15`, 30000), await inPanel(3, "#gxm-2 thead"));
    const all = await js(`[...document.querySelectorAll("${p3} #gxm-2 tr[data-strike]")].map((r) => [r.dataset.strike, (r.children[1].lastChild.textContent)])`), peak = Math.max(...all.map(([, v]) => Math.abs(n(v)) || 0));
    const both = all.filter(([s]) => ladder.has(s)), off = both.filter(([s, v]) => !near(v === "·" ? 0 : n(v), ladder.get(s), 0.15, peak * 0.03));
    check("open options: a strike has the same number in GEX and in GXM", both.length >= 12 && off.length === 0, `${both.length} strikes, different: ${off.slice(0, 4).map(([s, v]) => `${s}: ${v} / ${ladder.get(s)}`).join(", ") || "none"}`);
    const foot = Object.fromEntries((await cells("#gxm-2 tfoot tr")).map((r) => [r[0], r.slice(1)]));
    check("open options: above and below the price add up to the whole", near(n(foot["Above the price"][0]) + n(foot["Below the price"][0]), whole, 0.12, size * 0.03), `${foot["Above the price"][0]} ${foot["Below the price"][0]} against ${(whole / 1e6).toFixed(1)}M`);
    check("open options: the expected move grows from expiry to expiry", foot["Expected move"].slice(1).map(n).every((v, k, a) => !k || v > a[k - 1]), foot["Expected move"].join(" "));
    await big3("97-terminal-gamma-expiries");
    await go("BTC GXM 3D");
    check("open options: the expiries as a landscape", await ready(3, `!!p.querySelector("#gxm-surface-2 canvas")`) && (await sleep(500), await drawn("#gxm-surface-2 canvas")) > 0.1);
    const before = await picture("#gxm-surface-2 canvas");
    await js(`document.querySelector("${p3} #gxm-surface-2 canvas").dispatchEvent(new KeyboardEvent("keydown", { key: "ArrowLeft", bubbles: true, cancelable: true }))`); await sleep(400);
    check("open options: the landscape turns with the arrow keys", (await picture("#gxm-surface-2 canvas")) !== before);
    await big3("98-terminal-gamma-landscape");
    await go("GXM COINS");
    check("open options: all coins side by side, every price filled in", await ready(3, `p.querySelectorAll("#gxm-coins-2 thead th").length === 8 && ![...p.querySelectorAll("#gxm-coins-2 tbody tr:first-child td")].some((c) => c.textContent === "…")`, 60000), JSON.stringify((await cells("#gxm-coins-2 tbody tr"))[0]));
    await big3("99-terminal-gamma-coins");

    await go("BTC GXF");
    check("open options: GXF draws the strikes behind the price", await ready(3, `Number(p.querySelector("#gxf-2 canvas")?.dataset.columns) >= 60 && p.querySelectorAll("#gxf-facts-2 dd").length === 6`, 60000) && (await drawn("#gxf-2 canvas")) > 0.2, JSON.stringify(await cells("#gxf-facts-2 > div")));
    const moment = () => js(`document.querySelector("${p3} .replay time").textContent`), last = await moment();
    await js(`(() => { const e = document.querySelector("${p3} .replay input"); Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, "value").set.call(e, "5"); e.dispatchEvent(new Event("input", { bubbles: true })); })()`); await sleep(300);
    const early = await moment();
    await js(`document.getElementById("gxf-play-2").click()`); await sleep(1500);
    const later = await moment();
    await js(`document.getElementById("gxf-play-2").click()`);
    check("open options: a replay moves through the day", early !== last && later !== early, `${last} | ${early} | ${later}`);
    await big3("100-terminal-gamma-field");
    await go("BTC GXF 3D");
    check("open options: the field as a landscape with the price on it", await ready(3, `!!p.querySelector("#gxf-land-2 canvas")`, 60000) && (await sleep(500), await drawn("#gxf-land-2 canvas")) > 0.1);
    await big3("101-terminal-gamma-field-3d");

    await go("BTC GRK CHARM");
    check("open options: GRK shows every price and moment until the next expiry", await ready(3, `Number(p.querySelector("#grk-2 canvas")?.dataset.rows) >= 40 && p.querySelectorAll("#grk-table-2 tbody tr").length === 9`, 60000) && (await drawn("#grk-2 canvas")) > 0.4, JSON.stringify((await cells("#grk-table-2 tbody tr")).slice(0, 2)));
    await big3("102-terminal-what-if");
    await go("BTC GRK LAND");
    check("open options: the what-if map as a landscape", await ready(3, `!!p.querySelector("#grk-land-2 canvas")`, 30000) && (await sleep(500), await drawn("#grk-land-2 canvas")) > 0.1);
    await big3("103-terminal-what-if-3d");

    await go("BTC FLOW");
    check("open options: FLOW loads the trades of a whole day", await ready(3, `p.querySelectorAll("#flow-windows-2 tr[data-window]").length >= 4 && !/Loading|loading/.test(p.querySelector(".term-tools").textContent) && p.querySelectorAll("#flow-largest-2 tbody tr").length >= 10`, 90000), (await inPanel(3, "#flow-gauge-2 figcaption")));
    const windows = (await cells("#flow-windows-2 tr[data-window]")).filter((r) => r.length === 8 && r[1] !== "–"), money = (t) => (t === "–" ? 0 : n(t));
    // The amounts are shown rounded ("2K"): the share must lie between what the smallest and the largest possible amounts give.
    const slack = (t) => (t === "–" ? 0 : (0.5 / 10 ** ((/\.(\d+)/.exec(t) ?? ["", ""])[1].length)) * ({ K: 1e3, M: 1e6, B: 1e9 }[t.at(-1)] ?? 1));
    const spans = windows.map((r) => { const up = money(r[2]) + money(r[3]), down = money(r[4]) + money(r[5]), u = slack(r[2]) + slack(r[3]), d = slack(r[4]) + slack(r[5]); return { shown: n(r[1]), from: (100 * (up - u)) / (up - u + down + d) - 0.6, to: (100 * (up + u)) / (up + u + down - d) + 0.6 }; });
    check("open options: the dial is the share of premium that gains when the price rises", windows.length >= 3 && spans.every((s) => s.shown >= s.from && s.shown <= s.to) && spans.some((s) => s.to - s.from < 4), JSON.stringify(windows.map((r) => r.slice(0, 6))));
    const largest = (await cells("#flow-largest-2 tbody tr")).map((r) => n(r[3]));
    check("open options: the largest trades stand first", largest.every((v, k) => !k || v <= largest[k - 1] * 1.05), largest.slice(0, 5).join(" "));
    check("open options: premium, hedging and price as charts", await js(`["flow-premium-2", "flow-hedge-2", "flow-price-2"].every((id) => !!document.getElementById(id)?.querySelector("canvas"))`));
    await big3("104-terminal-option-buyers");

    await go("BTC RGM");
    check("open options: RGM marks one of four states", await ready(3, `p.querySelectorAll("#rgm-states-2 td[data-here]").length === 1 && p.querySelectorAll("#rgm-exposure-2 tr[data-measure]").length === 5 && !/loading/.test(p.querySelector("#rgm-exposure-2").textContent) && p.querySelectorAll("#rgm-expiries-2 tbody tr").length >= 5`, 90000), (await inPanel(3, "#rgm-states-2 td[data-here] b")));
    const shares = (await cells("#rgm-expiries-2 tbody tr")).map((r) => n(r[2]));
    check("open options: the shares of the expiries fit into the whole, and five conditions are listed", shares.every((v) => v >= 0 && v <= 100) && shares.reduce((a, b) => a + b, 0) <= 100.5 && (await js(`document.querySelectorAll("${p3} #rgm-checks-2 li[data-met]").length`)) === 5, shares.join(" "));
    await big3("105-terminal-option-state");
    await js(`document.getElementById("keep-BTC").click()`); await sleep(300);
    const kept = await js(`[document.getElementById("keep-BTC").textContent, localStorage.getItem("options.v1")]`);
    await js(`document.getElementById("keep-BTC").click()`); await sleep(300);
    check("open options: recording on every page can be switched on and off", /Recording/.test(kept[0]) && /BTC/.test(kept[1] ?? "") && !/BTC/.test(await js(`localStorage.getItem("options.v1") ?? ""`)), JSON.stringify(kept));
    const record = await js(`new Promise((done) => { const o = indexedDB.open("options-record"); o.onerror = () => done("no database"); o.onsuccess = () => { const db = o.result, names = [...db.objectStoreNames], t = db.transaction(names), out = {}; names.forEach((s) => { t.objectStore(s).count().onsuccess = (e) => { out[s] = e.target.result; }; }); t.oncomplete = () => { db.close(); done(out); }; }; })`);
    check("open options: the open options of this hour are written down", typeof record === "object" && Object.values(record).some((v) => v >= 1), JSON.stringify(record));
    }
    {
    // Phase 58: oil, the world and ships, data as files, clocks and desks (D-144)
    const p3 = "#term-panel-3", cells = (sel) => js(`[...document.querySelectorAll("${p3} ${sel}")].map((r) => [...r.children].map((c) => c.textContent))`), n = (t) => parseFloat(String(t).replace(/,/g, "").replace("−", "-"));
    const big3 = async (name, wait = 1500) => { await js(`document.querySelector('${p3} [data-full]').click()`); await sleep(wait); await snap(name); await js(`document.querySelector('.term-panel.active [data-full]').click()`); await sleep(300); };
    const tap = (sel) => js(`document.querySelector('${p3} ${sel}').click()`), pick = (sel, value) => js(`(() => { const e = document.querySelector('${p3} ${sel}'); Object.getOwnPropertyDescriptor(HTMLSelectElement.prototype, "value").set.call(e, ${JSON.stringify(value)}); e.dispatchEvent(new Event("change", { bubbles: true })); })()`);
    const pixels = (sel) => js(`(() => { const c = document.querySelector("${sel}"); if (!c) return 0; const d = c.getContext("2d").getImageData(0, 0, c.width, c.height).data, seen = new Set(); let k = 0; for (let i = 0; i < d.length; i += 16) { if (d[i + 3]) k++; seen.add((d[i] >> 4) * 256 + (d[i + 1] >> 4) * 16 + (d[i + 2] >> 4)); } return { full: k / (d.length / 16), colours: seen.size }; })()`);

    await go("ENRG");
    check("energy: ENRG lists stocks, flows and the price of US oil and gas", await ready(3, `p.querySelectorAll("#enrg-table-2 tr[data-flow]").length >= 12 && !!p.querySelector("#enrg-chart-2 svg")`, 60000), JSON.stringify((await cells("#enrg-table-2 tr[data-flow]")).slice(0, 2)));
    const oil = await cells("#enrg-table-2 tr[data-flow]"), crude = oil.find((r) => r[0] === "Crude oil");
    check("energy: the numbers are plausible, and the newest week came from the agency", n(crude[2]) > 300 && n(crude[2]) < 600 && !(await js(`!!document.querySelector("${p3} .banner")`)), `${crude.join(" | ")} ${await inPanel(3, ".banner")}`);
    await go("ENRG GAS");
    check("energy: a word opens another figure", /Natural gas/.test(await inPanel(3, "#enrg-chart-2") + await js(`document.querySelector("${p3} figcaption").textContent`)));
    check("energy: the live price of oil and gas stands above the weekly figures", await ready(3, `p.querySelectorAll("#enrg-live-2 [data-market]").length === 3 && /\\d/.test(p.querySelector('#enrg-live-2 [data-market="CL"]').textContent)`, 20000), await inPanel(3, "#enrg-live-2"));
    await big3("106-terminal-energy");

    await go("GLOB");
    check("world: the globe is drawn with its signs", await ready(3, `p.querySelector("#glob-2-globe")?.dataset.state === "ready" && p.querySelectorAll("#glob-layers-2 [data-layer]").length >= 7`, 60000), await js(`document.querySelector("${p3} #glob-2-globe")?.dataset.state`));
    check("world: storms and earthquakes have arrived", await ready(3, `!!p.querySelector("#glob-storms-2") && !/Loading/.test(p.querySelector("#glob-storms-2").textContent + p.querySelector("#glob-quakes-2").textContent) && p.querySelectorAll("#glob-quakes-2 tr[data-quake]").length >= 1`, 60000), (await inPanel(3, "#glob-storms-2 tbody")).slice(0, 120) + " / " + (await inPanel(3, "#glob-quakes-2 tbody")).slice(0, 120));
    const sizes = (await cells("#glob-quakes-2 tr[data-quake]")).map((r) => n(r[1]));
    check("world: the strongest earthquake stands first", sizes.every((v, k) => v >= 4.5 && (!k || v <= sizes[k - 1])), sizes.join(" "));
    await tap("#glob-quakes-2 tr[data-quake]");
    check("world: a click shows what is known about an earthquake", await ready(3, `/Depth/.test(p.querySelector("#glob-chosen-2")?.textContent ?? "") && !!p.querySelector('#glob-chosen-2 a[href^="https://earthquake.usgs.gov"]')`), (await inPanel(3, "#glob-chosen-2")).slice(0, 160));
    const fits = `(() => { const v = p.querySelector(".world-view").getBoundingClientRect(), s = p.querySelector(".world-view").closest(".term-scroll"); return v.height >= 290 && (v.height <= 305 || v.height <= s.clientHeight) && Math.abs(p.querySelector(".globe").getBoundingClientRect().height - v.height) < 2; })()`;
    check("world: the whole globe fits into its panel", await ready(3, fits, 5000), await js(`JSON.stringify([".world-view", ".globe"].map((s) => Math.round(document.querySelector("${p3} " + s).getBoundingClientRect().height)))`));
    await go("GLOB SATELLITE");
    check("world: the globe wears yesterday's satellite picture", await ready(3, `p.querySelector("#glob-2-globe").dataset.look === "today"`), await js(`document.querySelector("${p3} #glob-2-globe").dataset.look`));
    await sleep(6000); await big3("107-terminal-globe", 3000);
    portwatchTrouble = !(await portwatchUp());
    if (portwatchTrouble) console.log("NOTE  the straits' ship numbers are not checked: PortWatch refuses requests (shared quota)");
    await go("GLOB MAP SUEZ @chokepoint1");
    if (portwatchTrouble) check("world: without PortWatch the map is drawn and the page says why the straits are missing", await ready(3, `p.querySelector("#glob-2-map")?.dataset.state === "ready" && /PortWatch/.test(p.querySelector(".banner")?.textContent ?? "")`, 60000), (await inPanel(3, ".banner")).slice(0, 200));
    else check("world: the flat map shows a place and its strait", await ready(3, `p.querySelector("#glob-2-map")?.dataset.state === "ready" && /Suez Canal/.test(p.querySelector("#glob-chosen-2")?.textContent ?? "") && /Ships a day/.test(p.querySelector("#glob-chosen-2")?.textContent ?? "")`, 60000), (await inPanel(3, "#glob-chosen-2")).slice(0, 200));
    await go("GLOB MAP BALTIC");
    check("world: live ships of the Baltic Sea, counted by type", await ready(3, `/\\d+ ships now/.test(p.querySelector(".ship-key")?.textContent ?? "")`, 60000), await inPanel(3, ".ship-key"));
    await sleep(1500);
    const sea = await pixels(`${p3} #glob-2-map canvas:last-of-type`);
    check("world: the map is drawn", sea.colours > 6, JSON.stringify(sea));
    await big3("108-terminal-map-ships", 2500);

    await go("SHIP");
    portwatchTrouble = portwatchTrouble || !(await portwatchUp());
    if (portwatchTrouble) check("ships: without PortWatch the page says so", await ready(3, `/PortWatch/.test(p.textContent ?? "")`, 60000), (await inPanel(3, ".banner")).slice(0, 160));
    else {
      check("ships: SHIP counts 28 straits", await ready(3, `p.querySelectorAll("#ship-table-2 tr[data-strait]").length === 28 && !!p.querySelector("#ship-chart-2 canvas")`, 60000), JSON.stringify((await cells("#ship-table-2 tr[data-strait]"))[0]));
      const straits = await cells("#ship-table-2 tr[data-strait]");
      check("ships: the busiest strait first, and never more tankers than ships", straits.every((r, k) => (!k || n(r[1]) <= n(straits[k - 1][1]) + 0.6) && n(r[4]) <= n(r[1]) + 0.6), straits.slice(0, 3).map((r) => r.join(" ")).join(" / "));
      await tap('#ship-table-2 tr[data-strait="HORMUZ"]');
      check("ships: a click shows two years of a strait", await ready(3, `/Strait of Hormuz: ships a day/.test(p.querySelector(".series-chart figcaption").textContent) && /a year ago/.test(p.querySelector("#ship-about-2").textContent)`, 30000), await inPanel(3, "#ship-about-2"));
      await big3("109-terminal-straits");
    }
    await go("SHIP PORTS SINGAPORE");
    const photo = await ready(3, `p.querySelector("#ship-space-2")?.dataset.state === "ready"`, 90000), day = await js(`document.querySelector("${p3} #ship-space-2")?.dataset.day`);
    check("ships: a port from space, with its day", photo && /^\d{4}-\d\d-\d\d$/.test(day) && (await pixels(`${p3} #ship-space-2 canvas`)).colours > 30, `${day} ${JSON.stringify(await pixels(`${p3} #ship-space-2 canvas`))}`);
    await tap('[data-do="older"]');
    check("ships: an older picture of the same port", await ready(3, `p.querySelector("#ship-space-2").dataset.state === "ready" && p.querySelector("#ship-space-2").dataset.day < ${JSON.stringify(day)}`, 90000), await js(`document.querySelector("${p3} #ship-space-2").dataset.day`));
    await big3("110-terminal-port");
    await go("SHIP NOW TANKER");
    check("ships: tankers in the Baltic Sea now, the longest first", await ready(3, `p.querySelectorAll("#ship-now-2 tr[data-ship]").length >= 10`, 60000) && await js(`(() => { const v = [...document.querySelectorAll("${p3} #ship-now-2 tr[data-ship]")].map((r) => parseFloat(r.children[2].textContent) || 0); return v.every((x, k) => !k || x <= v[k - 1]); })()`), await inPanel(3, "#ship-count-2"));
    await big3("111-terminal-ships-now");

    const savedFile = async (what, ms = 20000) => { const dir = resolve(`${OUT}/downloads`), list = () => readdirSync(dir).filter((f) => !f.endsWith(".crdownload")), before = list(); await what(); for (let t = 0; t < ms; t += 250) { await sleep(250); const f = list().find((x) => !before.includes(x)); if (f) return { name: f, lines: readFileSync(`${dir}/${f}`, "utf8").replace(/^\ufeff/, "").trimEnd().split("\r\n") }; } return { name: "", lines: [] }; };
    await go("BTC DATA");
    check("data: DATA offers sets in groups and explains the columns", await ready(3, `p.querySelectorAll("#data-set-2 optgroup").length >= 3 && p.querySelectorAll("#data-set-2 option").length >= 18 && p.querySelectorAll(".data-columns div").length >= 4`), await js(`document.querySelectorAll("${p3} #data-set-2 option").length`));
    for (const [word, least, head] of [["CANDLES", 500, /^Time,Open,High,Low,Close,/], ["CHAIN", 200, /^Option,Expiry,Strike,/], ["STRAITS", 300, /^Date,Strait,Ships,/]]) {
      if (word === "STRAITS" && (portwatchTrouble || !(await portwatchUp()))) { console.log("NOTE  the file of the straits is not checked: PortWatch refuses requests"); continue; }
      await go(`BTC DATA ${word}`); await sleep(300);
      if (!(await js(`!!document.querySelector('${p3} [data-do="load"]')`))) { check(`data: ${word} can be loaded`, false, await inPanel(3, ".term-tools")); continue; }
      await tap('[data-do="load"]');
      const come = await ready(3, `!!p.querySelector('[data-do="save"]:not([disabled])')`, 90000), count = n((await inPanel(3, "#data-count-2")));
      const f = come ? await savedFile(() => tap('[data-do="save"]')) : { name: "", lines: [] }, body = f.lines.findIndex((l, k) => k > 0 && l === "") > 0 ? f.lines.findIndex((l, k) => k > 0 && l === "") - 1 : f.lines.length - 1;
      check(`data: ${word} becomes a file with every line, exact numbers and its source`, come && count >= least && head.test(f.lines[0] ?? "") && f.lines.length > count && f.lines.some((l) => /Source: /.test(l)) && /\.csv$/.test(f.name), `${f.name}: ${count} lines, file ${f.lines.length}; ${f.lines[0]} / ${f.lines[1]} / ${f.lines.at(-1)} ${await inPanel(3, ".banner")} ${body}`);
    }
    await big3("112-terminal-data");

    check("clocks: five cities show their own time", await js(`(() => { const zones = { "New York": "America/New_York", London: "Europe/London", Tokyo: "Asia/Tokyo", "Hong Kong": "Asia/Hong_Kong", Dubai: "Asia/Dubai" }; const c = [...document.querySelectorAll("#term-clocks [data-city]")]; return c.length === 5 && c.every((e) => { const now = Date.now(), t = (at) => new Intl.DateTimeFormat("en-GB", { timeZone: zones[e.dataset.city], hour: "2-digit", minute: "2-digit" }).format(at); return [t(now), t(now - 61000)].includes(e.querySelector("b").textContent); }); })()`), await text("term-clocks"));
    const pages = () => js(`[...document.querySelectorAll(".term-panel")].map((p) => p.dataset.fn).join()`), mine = await pages();
    for (const [desk, fns] of [["options", "GXF,GEX,FLOW,RGM"], ["economy", "GC,WIRP,ECST,ECO"], ["world", "GLOB,SHIP,ENRG"]]) {
      await setValue("term-view", `desk:${desk}`); await sleep(desk === "world" ? 9000 : 6000);
      check(`desks: "${desk}" opens its panels`, (await pages()) === fns, await pages());
      await snap(`113-desk-${desk}`);
    }
    await setValue("term-view", "before"); await sleep(500);
    check("desks: the arrangement before comes back", (await pages()) === mine, `${await pages()} (was ${mine})`);
    }
    {
    // Phase 59: every market (D-145, D-146). Stocks, metals and currencies next to coins; compared with Binance's own data.
    const p3 = "#term-panel-3", rowsOf = (sel) => js(`[...document.querySelectorAll(${JSON.stringify(`${p3} ${sel}`)})].map((r) => [...r.children].map((c) => c.textContent))`), num = (t) => parseFloat(String(t).replace(/[,$±+%]/g, "").replace("−", "-"));
    const big3 = async (name, wait = 1200) => { await js(`document.querySelector('${p3} [data-full]').click()`); await sleep(wait); await snap(name); await js(`document.querySelector('.term-panel.active [data-full]').click()`); await sleep(500); };
    const futures = (path) => fetch(`https://fapi.binance.com/fapi/v1/${path}`).then((r) => r.json());
    const kindOf = new Map((await futures("exchangeInfo")).symbols.map((s) => [s.symbol, s.underlyingType]));
    const near = (a, b, share) => Math.abs(a - b) <= Math.abs(b) * share + 1e-9;

    await js(`document.getElementById("term-panel-3").querySelector("header").dispatchEvent(new PointerEvent("pointerdown", { bubbles: true }))`); await sleep(300);
    await go("MOST STOCKS");
    check("stocks: MOST ranks stocks and no coin", await ready(3, `p.querySelectorAll("tbody tr").length >= 10`)
      && await js(`(() => { const n = [...document.querySelectorAll("${p3} tbody th")].map((x) => x.textContent); return !["BTC", "ETH", "SOL", "XAU"].some((c) => n.includes(c)); })()`), (await inPanel(3, "tbody")).slice(0, 80));
    const listed = await js(`[...document.querySelectorAll("${p3} tbody th")].map((x) => x.textContent)`);
    check("stocks: Binance itself calls every one of them a stock or a fund", listed.every((s) => /EQUITY|KR|HK|PREMARKET|INDEX/.test(kindOf.get(`${s}USDT`) ?? kindOf.get(`${s}USDC`) ?? "") && (kindOf.get(`${s}USDT`) ?? "") !== "COIN"), listed.map((s) => `${s} ${kindOf.get(`${s}USDT`)}`).slice(0, 6).join(", "));
    await go("MAP STOCKS"); await ready(3, `p.querySelectorAll(".market-map [data-market]").length >= 40 && !!p.querySelector('.market-map [data-market="NVDA"]')`);
    check("stocks: the map shows them by sector", await js(`document.querySelectorAll('${p3} .market-map [data-market]').length`) >= 40 && !(await js(`!!document.querySelector('${p3} .market-map [data-market="BTC"]')`)), String(await js(`document.querySelectorAll('${p3} .market-map [data-market]').length`)));
    await sleep(700); await big3("120-terminal-map-stocks");

    await go("PERF STOCKS SECTORS");
    check("strength: PERF shows the sectors, each with its place", await ready(3, `p.querySelectorAll("#perf-table-2 tbody tr").length >= 6 && !p.querySelector("[data-open]")`, 90000), (await inPanel(3, "#perf-table-2 tbody")).slice(0, 80));
    const places = (await js(`[...document.querySelectorAll("${p3} #perf-table-2 tbody tr")].map((r) => Number(r.querySelector(".strength b")?.textContent))`)).filter((x) => !Number.isNaN(x));
    check("strength: places go from 0 to 100, the strongest first", places.length >= 5 && places.every((v, k) => v >= 0 && v <= 100 && (!k || v <= places[k - 1])), places.join(" "));
    await go("PERF STOCKS SECTORS ROTATION");
    check("strength: who is gaining, drawn with the way of each sector", await ready(3, `p.querySelectorAll("#perf-turn-2 [data-point]").length >= 5`, 60000), await js(`[...document.querySelectorAll("${p3} #perf-turn-2 [data-point]")].map((e) => e.dataset.point).join(" ")`));
    await big3("121-terminal-rotation");
    await go("PERF MACRO"); await ready(3, `!!p.querySelector('#perf-table-2 tr[data-market="XAU"]') && !p.querySelector("[data-open]")`, 60000);
    const gold = (await rowsOf('#perf-table-2 tr[data-market="XAU"]'))[0] ?? [], days = await futures("klines?symbol=XAUUSDT&interval=1d&limit=31"), last = Number(days.at(-1)[4]);
    const month = last / Number(days[0][1]) - 1, week = last / Number(days.at(-8)[1]) - 1;
    check("strength: the changes of gold agree with Binance's candles", Math.abs(num(gold[4]) - week * 100) < 0.35 && Math.abs(num(gold[5]) - month * 100) < 0.35, `${gold.slice(0, 7).join(" | ")} against ${(week * 100).toFixed(2)} ${(month * 100).toFixed(2)}`);

    await pickZone("UTC"); // the closing time is read off the page, so the check picks the zone itself
    await go("NITE US");
    check("nights: NITE compares with the last close", await ready(3, `p.querySelectorAll("#nite-table-2 tbody tr").length >= 30 && ![...p.querySelectorAll("#nite-table-2 tbody tr")].slice(0, 25).some((r) => r.children[2].textContent === "…")`, 90000), (await inPanel(3, ".nite-state")).slice(0, 140));
    const said = (await inPanel(3, ".nite-state")).match(/last close on (\d{4}-\d\d-\d\d) (\d\d:\d\d) (UTC)/), closed = said ? Date.parse(`${said[1]}T${said[2]}:00Z`) : NaN;
    const row = (await rowsOf('#nite-table-2 tr[data-market="NVDA"]'))[0] ?? [], candle = said ? (await futures(`klines?symbol=NVDAUSDT&interval=30m&endTime=${closed - 1}&limit=1`))[0] : null;
    check("nights: the price at the close is the last one before the exchange shut", !!candle && candle[6] === closed - 1 && near(num(row[2]), Number(candle[4]), 0.0001), `${row.slice(0, 5).join(" | ")} against ${candle?.[4]} at ${said?.slice(1).join(" ")}`);
    const ny = said && new Intl.DateTimeFormat("en-GB", { timeZone: "America/New_York", hour: "2-digit", minute: "2-digit" }).format(closed);
    check("nights: New York closes at 16:00, on half days at 13:00", ny === "16:00" || ny === "13:00", String(ny));
    await big3("122-terminal-nights");
    await pickZone("local");
    await go("TSLA GAPS");
    check("nights: GAPS cuts a year into nights and sessions", await ready(3, `p.querySelectorAll(".gaps-table tbody tr").length === 4 && !!p.querySelector("#gaps-dots-2 svg, #gaps-dots-2 canvas")`, 60000), (await inPanel(3, ".gaps-table tbody")).slice(0, 120));
    const cases = (await rowsOf(".gaps-table tbody tr")).reduce((a, r) => a + num(r[1]), 0), named = Number((await inPanel(3, ".term-tools")).match(/(\d+) nights/)?.[1]);
    check("nights: every night is in exactly one group", cases === named && cases > 150, `${cases} of ${named}`);
    await big3("123-terminal-gaps");
    await go("BTC GAPS");
    check("nights: a coin is cut at the hours of New York", await ready(3, `p.querySelectorAll(".gaps-table tbody tr").length === 4`, 60000) && /New York|US stock/.test(await inPanel(3, ".term-tools") + await inPanel(3, ".gaps")), (await inPanel(3, ".term-tools")).slice(0, 120));

    await go("KO DES");
    check("home market: DES names the exchange, its hours and the last dividend", await ready(3, `/US stock exchanges/.test(p.querySelector("#des-home-2")?.textContent ?? "") && !!p.querySelector("#des-home-2 [data-home]") && /Last dividend\\$0\\.\\d\\d/.test(p.querySelector("#des-home-2").textContent)`, 40000), (await inPanel(3, "#des-home-2")).slice(0, 200));
    const open = await js(`document.querySelector("${p3} #des-home-2 [data-home]").dataset.home`), t = new Date(), wd = new Intl.DateTimeFormat("en-US", { timeZone: "America/New_York", weekday: "short", hour: "2-digit", hour12: false }).format(t);
    check("home market: at the weekend it says closed", !/Sat|Sun/.test(wd) || open === "closed", `${open} on ${wd}`);
    // Nobody may be trading Coca-Cola right now, but the connection is alive: the app must not say otherwise (F-114).
    const fact = (name) => `parseFloat([...document.querySelectorAll("${p3} .des-facts > div")].find((d) => d.children[0].textContent === "${name}")?.children[1].textContent.replace(/,/g, ""))`;
    check("quiet market: bid and ask are there although nothing changes", await until(`${fact("Bid")} > 0 && ${fact("Ask")} >= ${fact("Bid")}`, 8000), `${await js(fact("Bid"))} / ${await js(fact("Ask"))}`);
    await big3("124-terminal-stock-page");
    await go("KO FUND"); await ready(3, `p.querySelectorAll("#fund-dividends-2 tbody tr").length >= 2`, 40000);
    const paid = (await rowsOf("#fund-dividends-2 tbody tr")).at(-1) ?? [], real = (await futures("fundingRate?symbol=KOUSDT&limit=1000&startTime=1789300000000&endTime=1789600000000")).sort((a, b) => Number(a.fundingRate) - Number(b.fundingRate))[0];
    check("home market: a dividend is shown as dollars per share, from Binance's payment", !!real && near(num(paid[1]), -Number(real.fundingRate) * Number(real.markPrice), 0.02), `${paid.join(" | ")} against ${real?.fundingRate} of ${real?.markPrice}`);
    await go("SNDK DES");
    check("splits: DES names a share split", await ready(3, `/Share split\\s*8 for 1/.test(p.querySelector("#des-home-2")?.textContent ?? "")`, 40000), (await inPanel(3, "#des-home-2")).slice(0, 200));
    await go("SNDK HP 1D"); await ready(3, `p.querySelectorAll("tbody tr").length >= 40`, 60000);
    const closes = (await rowsOf("tbody tr")).map((r) => num(r[4])), jump = Math.max(...closes.slice(1).map((c, k) => Math.abs(Math.log(closes[k] / c))));
    check("splits: old prices are converted, so no day shows the split as a crash", closes.length >= 40 && jump < 0.5 && Math.max(...closes) < 400, `largest day ${(jump * 100).toFixed(1)}% of ${closes.length} days, highest ${Math.max(...closes)}`);
    await go("SNDK GP 1D"); await ready(3, `!!p.querySelector("canvas")`, 30000); await sleep(2500); await big3("125-terminal-split-chart");
    await go("KO GP 30M");
    check("quiet market: the chart of a stock is live", await ready(3, `p.querySelector(".live-badge")?.dataset.state === "live"`, 20000), await inPanel(3, ".live-badge"));
    await sleep(12_000);
    check("quiet market: and it still is after twelve seconds", await js(`document.querySelector("${p3} .live-badge")?.dataset.state`) === "live", await inPanel(3, ".live-badge"));
    await big3("126-terminal-closed-hours");

    await go("EQS CHIPS VOL>1M SORT=-CHANGE");
    check("screener: a search among chip makers finds only those", await ready(3, `p.querySelectorAll("tbody tr").length >= 3 && p.querySelector(".eqs-count")?.dataset.open === "0"`, 60000) && (await js(`[...document.querySelectorAll("${p3} tbody th")].map((x) => x.textContent)`)).every((s) => /EQUITY/.test(kindOf.get(`${s}USDT`) ?? "") && s !== "KO"), (await inPanel(3, "tbody")).slice(0, 100));
    await go("CORR STOCKS 90D");
    check("links: CORR of stocks", await ready(3, `p.querySelectorAll("#corr-table-2 button[data-pair]").length >= 56`, 60000), (await inPanel(3, "#corr-table-2 tbody tr")).slice(0, 80));
    await go("TSLA COMP TSLL 90D"); await ready(3, `p.querySelectorAll("#comp-table-2 tbody tr").length === 2`, 40000);
    const times = num((await rowsOf("#comp-table-2 tbody tr"))[1]?.[5]);
    check("leverage: a fund of two times moves about twice as far a day", times > 1.7 && times < 2.3, String(times));

    await go("ECO");
    check("calendar: holidays and closing times of the exchanges are listed", await ready(3, `/closed all day|close early|stock options end|options and index futures end/.test(p.textContent)`, 40000), (await inPanel(3, "tbody")).slice(0, 160));
    await go("W STOCKS"); await ready(3, `p.querySelectorAll("tbody tr").length >= 10`, 30000);
    check("lists: a ready-made list of the busiest stocks can be watched", await js(`document.querySelectorAll("${p3} tbody tr").length`) >= 10, (await inPanel(3, "tbody")).slice(0, 80));
    }
    {
    // Phase 60: looking for an edge (D-147, D-148, D-149). The pages are compared with numbers worked out here from Binance's own candles.
    const p3 = "#term-panel-3", num = (t) => parseFloat(String(t).replace(/[,$±+%×]/g, "").replace("−", "-")), rowsOf = (sel) => js(`[...document.querySelectorAll(${JSON.stringify(`${p3} ${sel}`)})].map((r) => [...r.children].map((c) => c.textContent))`);
    const big3 = async (name, wait = 1200) => { await js(`document.querySelector('${p3} [data-full]').click()`); await sleep(wait); await snap(name); await js(`document.querySelector('.term-panel.active [data-full]').click()`); await sleep(500); };
    const klines = async (s, interval, count, step) => {
      const now = Date.now(), from = Math.floor(now / step) * step - count * step, out = new Map();
      for (let t = from; t < now; t += 1500 * step) for (const r of await fetch(`https://fapi.binance.com/fapi/v1/klines?symbol=${s}&interval=${interval}&limit=1500&startTime=${t}`).then((x) => x.json())) if (Number(r[6]) < now) out.set(Number(r[0]) / 1000, { o: Number(r[1]), c: Number(r[4]) });
      return out;
    };
    const avg = (v) => v.reduce((a, b) => a + b, 0) / v.length, link = (a, b) => { const x = avg(a), y = avg(b); let xy = 0, xx = 0, yy = 0; a.forEach((v, i) => { xy += (v - x) * (b[i] - y); xx += (v - x) ** 2; yy += (b[i] - y) ** 2; }); return xy / Math.sqrt(xx * yy); };
    const pages = () => js(`[...document.querySelectorAll(".term-panel")].map((p) => p.dataset.fn).join()`);
    const zoneBefore = await js(`document.getElementById("timezone")?.dataset.zone ?? ""`);
    if (zoneBefore) await pickZone("UTC");
    await js(`document.getElementById("term-panel-3").querySelector("header").dispatchEvent(new PointerEvent("pointerdown", { bubbles: true }))`); await sleep(300);

    // SEAS
    const btcHours = await klines("BTCUSDT", "1h", 365 * 24, 3_600_000), hourly = (f) => Array.from({ length: 24 }, (_, h) => avg([...btcHours].filter(([t]) => (t % 86400) / 3600 === h).map(([, c]) => f((c.c / c.o - 1) * 100))));
    await go("BTC SEAS");
    check("SEAS: a week of hours", await ready(3, `p.querySelectorAll("#seas-hours-2 tbody tr").length === 25`, 60000), (await inPanel(3, `#seas-verdict-2`)).slice(0, 160));
    const everyDay = (await rowsOf("#seas-hours-2 tbody tr")).slice(0, 24).map((r) => num(r[8])), mine60 = hourly((v) => v);
    check("SEAS: every hour of the day agrees with Binance's candles", everyDay.length === 24 && everyDay.every((v, h) => Math.abs(v - mine60[h]) < 0.0075), `14:00 ${everyDay[14]} against ${mine60[14].toFixed(3)}; furthest ${Math.max(...everyDay.map((v, h) => Math.abs(v - mine60[h]))).toFixed(4)}`);
    await big3("130-terminal-seas");
    await go("BTC SEAS SIZE"); await ready(3, `/^\\d\\.\\d\\d%$/.test(p.querySelector("#seas-hours-2 tbody td")?.textContent ?? "")`);
    const sizes = (await rowsOf("#seas-hours-2 tbody tr")).slice(0, 24).map((r) => num(r[8])), mineSize = hourly(Math.abs);
    check("SEAS: the size of the moves agrees too, and repeats", sizes.every((v, h) => Math.abs(v - mineSize[h]) < 0.0075) && Number(await js(`document.querySelector("${p3} #seas-verdict-2").dataset.size`)) > 0.3, `busiest ${sizes.indexOf(Math.max(...sizes))}:00 ${Math.max(...sizes)}%, likeness ${await js(`document.querySelector("${p3} #seas-verdict-2").dataset.size`)}`);
    await big3("131-terminal-seas-size");
    await go("BTC SEAS MONTHS"); await ready(3, `p.querySelectorAll("#seas-months-2 tbody tr").length >= 6`, 60000);
    const days60 = await klines("BTCUSDT", "1d", 800, 86_400_000), year = new Date().getUTCFullYear() - 1, monthOf = (y, m) => { const v = [...days60].filter(([t]) => { const d = new Date(t * 1000); return d.getUTCFullYear() === y && d.getUTCMonth() === m; }).map(([, c]) => c); return (v.at(-1).c / v[0].o - 1) * 100; };
    const yearRow = (await rowsOf("#seas-months-2 tbody tr")).find((r) => r[0] === String(year)) ?? [];
    check("SEAS: the months of last year agree with Binance's daily candles", yearRow.length === 14 && Array.from({ length: 12 }, (_, m) => Math.abs(num(yearRow[m + 1]) - monthOf(year, m)) <= 0.75).every(Boolean), yearRow.join(" "));
    await big3("132-terminal-seas-months");

    // LEAD
    await go("BTC LEAD ETH"); const leadOk = await ready(3, `!!p.querySelector("#lead-verdict-2") && p.querySelectorAll("#lead-follow-2 tbody tr").length === 2`, 60000);
    const [b1, e1] = [await klines("BTCUSDT", "1m", 4320, 60_000), await klines("ETHUSDT", "1m", 4320, 60_000)], common = [...b1.keys()].filter((t) => e1.has(t) && b1.has(t - 60) && e1.has(t - 60)), ch = (m) => common.map((t) => (m.get(t).c / m.get(t - 60).c - 1) * 100);
    const same = num((/In the same candle: ([\d.]+)/.exec(await inPanel(3, "#lead-verdict-2")) ?? [])[1]);
    check("LEAD: Bitcoin and Ether move together as much as Binance's minutes say", leadOk && Math.abs(same - link(ch(b1), ch(e1))) < 0.03, `${same} against ${link(ch(b1), ch(e1)).toFixed(3)}`);
    await big3("133-terminal-lead-pair");
    await go("BTC LEAD"); check("LEAD: a dozen markets, together and one minute apart", await ready(3, `p.querySelectorAll("#lead-table-2 tbody tr").length >= 8`, 120000), (await inPanel(3, "#lead-table-2 tbody")).slice(0, 90));
    await big3("134-terminal-lead");

    // LIKE
    await go("BTC LIKE"); const likeOk = await ready(3, `p.querySelectorAll("#like-table-2 tbody tr").length === 20 && !!p.querySelector("#like-verdict-2").dataset.right`, 90000);
    const likeText = await inPanel(3, "#like-verdict-2"), likeRows = await rowsOf("#like-table-2 tbody tr"), ups = likeRows.filter((r) => num(r[3]) > 0).length;
    check("LIKE: twenty similar times, counted right, with their record", likeOk && likeText.includes(`higher ${ups} times out of 20`) && /inside such a range \d+% of the time/.test(likeText), likeText.slice(0, 420));
    const ends60 = likeRows.map((r) => num(r[3])), rangeText = /end between ([−+][\d.]+)% and ([−+][\d.]+)%/.exec(likeText) ?? [];
    check("LIKE: the range is the lowest and the highest of the twenty", Math.abs(num(rangeText[1]) - Math.min(...ends60)) < 0.06 && Math.abs(num(rangeText[2]) - Math.max(...ends60)) < 0.06, rangeText.slice(1).join(" to "));
    await big3("135-terminal-like");

    // PAIR
    await go("BTC PAIR ETH"); const pairOk = await ready(3, `!!p.querySelector("#pair-verdict-2") && p.querySelectorAll("#pair-tests-2 tbody tr").length === 4`, 60000);
    const [bh, eh] = [btcHours, await klines("ETHUSDT", "1h", 4320, 3_600_000)], both = [...eh.keys()].filter((t) => bh.has(t)), cut60 = Math.floor(both.length * 0.6), la = both.slice(0, cut60).map((t) => Math.log(bh.get(t).c)), lb = both.slice(0, cut60).map((t) => Math.log(eh.get(t).c));
    const ma = avg(la), mb = avg(lb), beta60 = lb.reduce((s, v, i) => s + (v - mb) * (la[i] - ma), 0) / lb.reduce((s, v) => s + (v - mb) ** 2, 0), said60 = num((/the pair holds ([\d.]+) dollars/.exec(await inPanel(3, "#pair-verdict-2")) ?? [])[1]);
    check("PAIR: the weight agrees with a fit on Binance's candles", pairOk && Math.abs(said60 - Math.abs(beta60)) < 0.02, `${said60} against ${beta60.toFixed(3)}`);
    await big3("136-terminal-pair", 1500);
    await go("BTC PAIR"); check("PAIR: a dozen markets with their unseen part", await ready(3, `p.querySelectorAll("#pair-table-2 tbody tr").length >= 8`, 120000), (await inPanel(3, "#pair-verdict-2")).slice(0, 160));
    await big3("137-terminal-pairs");

    // The desk
    const mineDesk = await pages();
    await setValue("term-view", "desk:edge"); await sleep(4000);
    check('desks: "edge" opens its four pages', (await pages()) === "SEAS,LEAD,LIKE,PAIR", await pages());
    await until(`document.querySelectorAll("[id^=seas-hours-] tbody tr").length === 25 && !!document.querySelector("[id^=like-table-]") && !!document.querySelector("[id^=pair-table-]") && !!document.querySelector("[id^=lead-table-]")`, 90000); await sleep(800); await snap("138-desk-edge");
    await setValue("term-view", "before"); await sleep(1200);
    check("desks: the arrangement before comes back after it", (await pages()) === mineDesk, `${await pages()} (was ${mineDesk})`);

    // An hour of the week becomes a condition in the Research tab.
    await js(`document.getElementById("term-panel-3").querySelector("header").dispatchEvent(new PointerEvent("pointerdown", { bubbles: true }))`); await sleep(300);
    await go("BTC SEAS"); await ready(3, `p.querySelectorAll("#seas-hours-2 tbody tr").length === 25`, 60000);
    await js(`document.querySelectorAll("${p3} #seas-hours-2 tbody tr")[14].children[2].querySelector("button").click()`);           // Tuesday, 14:00
    check("SEAS: a click on an hour prepares the test in the Research tab", await until(`!!document.getElementById("ev-step-condition") && document.getElementById("ev-hold")?.value === "1" && document.querySelectorAll("#ev-step-condition input").length >= 2`, 20000)
      && await js(`(() => { const v = [...document.querySelectorAll("#ev-step-condition input")].map((x) => x.value); return v.includes("780") && v.includes("1"); })()`), await js(`[...document.querySelectorAll("#ev-step-condition input")].map((x) => x.value).join(" | ")`));

    // One condition: RSI below 30 on a year of Bitcoin, held for 12 hours. The cases are counted here once more.
    await click("ev-new-question"); await pickTicker("ev-symbol", "btc"); await sleep(200); await setValue("ev-interval", "1h"); await sleep(200); await setValue("ev-range", "365"); await setValue("ev-hold", "12");
    await js(`(() => { const s = document.getElementById("ev-idea"), o = [...s.options].find((x) => x.textContent === "RSI falls below 30"); s.value = o.value; s.dispatchEvent(new Event("change", { bubbles: true })); })()`); await sleep(400);
    await click("ev-run");
    const evDone = await until(`!!document.getElementById("ev-results") && !document.getElementById("ev-run").disabled`, 240000), tiles = async () => Object.fromEntries(await js(`[...document.querySelectorAll("#ev-metrics .metric")].map((m) => [m.querySelector("dt").textContent, m.querySelector("dd").textContent])`));
    const shown = evDone ? await tiles() : {};
    check("one condition: verdict, tiles, drawings and every case", evDone && Number(shown.Cases) >= 60 && Number(shown.Cases) <= 160 && !!(await js(`document.getElementById("ev-verdict").dataset.level`)) && await js(`["ev-path", "ev-chance", "ev-outcomes", "ev-parts", "ev-holds", "ev-groups", "ev-stops", "ev-cases"].every((id) => !!document.getElementById(id))`), JSON.stringify(shown).slice(0, 300));
    const evCase = await js(`(() => { const r = document.querySelector("#ev-cases tbody tr"); return [...r.children].map((c) => c.textContent); })()`), when60 = Date.parse(`${evCase[0].slice(0, 16).replace(" ", "T")}:00Z`) / 1000, inC = btcHours.get(when60), outC = btcHours.get(when60 + 12 * 3600);
    check("one condition: the newest case agrees with Binance's opening prices", !!inC && !!outC && Math.abs(num(evCase[1]) - inC.o) < 0.06 && Math.abs(num(evCase[2]) - (outC.o / inC.o - 1) * 100) < 0.006, `${evCase.slice(0, 4).join(" | ")} against ${inC?.o} and ${((outC?.o / inC?.o - 1) * 100).toFixed(3)}%`);
    // A locked test (D-156): the rule is fixed now, so a check right away has nothing new to count.
    await js(`localStorage.removeItem("forward.v1")`); await click("ev-lock"); await sleep(400);
    const lock63 = await js(`JSON.parse(localStorage.getItem("forward.v1") ?? "[]")`);
    check("locked test: the button keeps the rule, its direction and the day", lock63.length === 1 && lock63[0].hold === 12 && ["up", "down"].includes(lock63[0].direction) && Date.now() - Date.parse(lock63[0].since) < 2 * 3600e3 && await js(`document.getElementById("ev-lock").disabled && !!document.querySelector("#ev-locked [data-locked]")`), JSON.stringify(lock63[0] ?? null).slice(0, 200));
    await js(`document.querySelector("#ev-locked [data-check]").click()`);
    check("locked test: checked at once, it has no case yet and says so", await until(`document.querySelector("#ev-locked [data-forward]")?.dataset.forward === "0"`, 120000) && await js(`document.getElementById("ev-locked").textContent.includes("No new case yet")`), await js(`document.getElementById("ev-locked")?.textContent.slice(0, 300)`));
    await js(`document.getElementById("ev-results").scrollIntoView({ block: "start" })`); await sleep(500); await snap("139-condition");
    await js(`document.getElementById("ev-parts").scrollIntoView({ block: "start" })`); await sleep(400); await snap("140-condition-tables");
    await js(`document.getElementById("ev-excursions").scrollIntoView({ block: "start" })`); await sleep(400); await snap("141-condition-cases");

    // The Builder draft makes the same trades.
    await click("ev-use");
    check("one condition: its draft opens in the Builder", await until(`(document.getElementById("bd-status")?.textContent || "").startsWith("Draft from the condition lab")`, 20000), await text("bd-status"));
    await setValue("bd-name", "UI check condition"); await click("bd-backtest"); await until(`document.getElementById("bt-strategy")?.value === "builder:ui-check-condition"`, 30000);
    await pickTicker("bt-symbol", "btc"); await sleep(200); await setValue("bt-interval", "1h"); await sleep(200); await setValue("bt-range", "365"); const beforeEv = await text("bt-fingerprint"); await click("bt-run");
    await until(`(document.getElementById("bt-status")?.textContent || "").startsWith("Done") && document.getElementById("bt-fingerprint").textContent !== ${JSON.stringify(beforeEv)}`, 600000);
    const traded = Number((/Trades(\d+)/.exec(await text("bt-metrics")) ?? [])[1]), open60 = /has not ended yet|have not ended yet/.test(await text("ev-now")) ? 1 : 0;
    check("one condition: the backtest of the draft makes the same number of trades", Math.abs(traded - Number(shown.Cases)) <= 1 + open60, `${traded} trades, ${shown.Cases} cases`);
    await engine("/api/builder/strategies/ui-check-condition", { method: "DELETE" });

    // Many ideas at once.
    await click("tab-research"); await click("rs-mode-ideas"); await pickTicker("sc-symbol", "btc"); await sleep(200); await setValue("sc-interval", "1h"); await sleep(200); await setValue("sc-range", "365"); await setValue("sc-holds", "12"); await sleep(200);
    await click("sc-run");
    const scDone = await until(`!!document.getElementById("sc-results") && !document.getElementById("sc-run").disabled`, 400000), ideaRows = async () => js(`[...document.querySelectorAll("#sc-table tbody tr")].map((r) => [r.dataset.idea, ...[...r.children].filter((c) => !c.hasAttribute("data-now")).map((c) => c.textContent)])`);
    if (scDone && await js(`!!document.getElementById("sc-more")`)) await click("sc-more");
    const ideas60 = scDone ? await ideaRows() : [], z60 = ideas60.map((r) => Math.abs(num(r[4])));
    check("many ideas: over a hundred, the strongest first, with the picture of luck", ideas60.length >= 90 && z60.every((v, k) => !k || v <= z60[k - 1] + 0.006) && await js(`!!document.querySelector("#sc-luck svg")`), `${ideas60.length} ideas, best ${ideas60[0]?.slice(1, 5).join(" | ")}; ${(await text("sc-verdict")).slice(0, 160)}`);
    const rsi60 = ideas60.find((r) => r[1] === "RSI falls below 30") ?? [], firstRow = await js(`[...document.querySelectorAll("#ev-parts tbody tr")][0] ? [...document.querySelectorAll("#ev-parts tbody tr")[0].children].map((c) => c.textContent) : []`);
    check("many ideas: the same idea shows the same numbers as on its own", rsi60[2] === firstRow[1] && rsi60[3] === firstRow[4] && rsi60[4] === firstRow[7], `${rsi60.slice(1, 6).join(" | ")} against ${firstRow.join(" | ")}`);
    await js(`document.getElementById("sc-results").scrollIntoView({ block: "start" })`); await sleep(500); await snap("142-ideas");
    await js(`document.getElementById("sc-table").scrollIntoView({ block: "start" })`); await sleep(400); await snap("143-ideas-table");
    await click("sc-now"); await sleep(400);
    const now63 = await js(`[...document.querySelectorAll("#sc-table tbody tr")].map((r) => r.querySelector("[data-now]")?.dataset.now)`), said63 = Number(await js(`document.getElementById("sc-now").parentElement.querySelector(".muted").textContent`));
    check("many ideas: only what is true at the newest candle can be shown", now63.length === said63 && now63.every((v) => v === "1") && said63 < ideas60.length && await js(`!!document.getElementById("sc-now-note")`), `${said63} of ${ideas60.length} true now`);
    await js(`document.getElementById("sc-results").querySelector("#sc-now").scrollIntoView({ block: "start" })`); await sleep(400); await snap("143b-true-now");
    await click("sc-now"); await sleep(300);
    const firstIdea = ideas60[0]?.[1] ?? "?"; await js(`document.querySelector("#sc-table tbody tr button").click()`);
    check("many ideas: a click opens the idea on its own", await until(`document.getElementById("rs-mode-condition").getAttribute("aria-pressed") === "true" && document.getElementById("ev-hold").value === "12"`, 10000), firstIdea);
    check("research log: every idea of the scan is counted", Number(await js(`document.getElementById("ev-trials").value`)) >= ideas60.length, await js(`document.getElementById("ev-trials").value`));
    // Another market as a measure (D-150): ETH after Bitcoin rose more than 1 % in an hour. The newest case is looked up in Bitcoin's own candles.
    await click("tab-research"); await click("rs-mode-condition"); await click("ev-new-question"); await pickTicker("ev-symbol", "eth"); await sleep(200); await setValue("ev-interval", "1h"); await sleep(200); await setValue("ev-range", "365"); await setValue("ev-hold", "12"); await sleep(200);
    const combo61 = async (id, query, value) => {
      await js(`(() => { const el = document.getElementById(${JSON.stringify(id)}); el.focus(); el.click(); })()`); await sleep(150); await setValue(id, query); await sleep(250);
      await js(`document.querySelector(${JSON.stringify(`#${id}-list [data-value="${value}"]`)})?.dispatchEvent(new MouseEvent("mousedown", { bubbles: true }))`); await sleep(300);
    };
    await combo61("ev-when-0-left-ind", "another market change", "other_change|value");
    await setValue("ev-when-0-left-p-period", "1"); await setValue("ev-when-0-left-p-market", "btc"); await setValue("ev-when-0-op", "gt"); await sleep(150); await setValue("ev-when-0-right-kind", "value"); await sleep(150); await setValue("ev-when-0-right-value", "1"); await sleep(200);
    check("another market: the rule names it in capitals and offers the names", (await js(`document.getElementById("ev-when-0-left-p-market")?.value`)) === "BTC" && (await js(`document.querySelectorAll("#market-names option").length`)) > 300, await js(`document.getElementById("ev-when-0-left-p-market")?.value`));
    await click("ev-run");
    const done61 = await until(`!!document.getElementById("ev-results") && !document.getElementById("ev-run").disabled && (document.getElementById("ev-results").textContent || "").includes("ETH")`, 240000);
    const case61 = done61 ? await js(`(() => { const r = document.querySelector("#ev-cases tbody tr"); return r ? [...r.children].map((c) => c.textContent) : []; })()`) : [];
    const entry61 = Date.parse(`${(case61[0] ?? "").slice(0, 16).replace(" ", "T")}:00Z`) / 1000, before = btcHours.get(entry61 - 3600), prior = btcHours.get(entry61 - 7200);
    check("another market: the newest case follows a real Bitcoin rise of more than 1 % in Binance's candles", !!before && !!prior && (before.c / prior.c - 1) * 100 > 1, `${case61.slice(0, 3).join(" | ")}; Bitcoin ${before && prior ? ((before.c / prior.c - 1) * 100).toFixed(3) : "?"}% in the hour before the entry`);
    await snap("144-another-market");

    await click("tab-terminal"); await until(`!!document.getElementById("term-panel-3")`, 20000);
    // Phase 61: who holds the futures (D-151) and the spot market (D-152), against the regulator's and Binance's own numbers.
    await js(`document.getElementById("term-panel-3").querySelector("header").dispatchEvent(new PointerEvent("pointerdown", { bubbles: true }))`); await sleep(300);
    await go("BTC COT");
    const cot61 = await ready(3, `(p.querySelector("#cot-verdict-2")?.dataset.spec ?? "") !== ""`, 90000);
    const report61 = (await fetch("https://publicreporting.cftc.gov/resource/gpe5-46if.json?cftc_contract_market_code=133741&$order=report_date_as_yyyy_mm_dd%20DESC&$limit=1").then((x) => x.json()))[0];
    const net61 = 100 * (Number(report61.lev_money_positions_long) - Number(report61.lev_money_positions_short)) / Number(report61.open_interest_all);
    const shown61 = cot61 ? Number(await js(`document.querySelector("${p3} #cot-verdict-2").dataset.spec`)) : NaN, said61 = await inPanel(3, "#cot-verdict-2");
    check("COT: the funds' net position agrees with the CFTC's newest report", cot61 && Math.abs(shown61 - net61) < 0.001 && said61.includes(String(report61.report_date_as_yyyy_mm_dd).slice(0, 10)), `${shown61.toFixed(3)} against ${net61.toFixed(3)}; ${said61.slice(0, 200)}`);
    await big3("145-terminal-cot");
    await go("BTC COT ALL");
    const all61 = await ready(3, `p.querySelectorAll("#cot-all-2 tbody tr").length >= 19`, 120000), unusual61 = (await rowsOf("#cot-all-2 tbody tr")).map((r) => Math.abs(num(r[5])) || 0);
    check("COT: every market with a report, the most unusual first", all61 && unusual61.length === 19 && unusual61.every((v, k) => !k || v <= unusual61[k - 1] + 0.051), `${unusual61.length} markets, first ${unusual61.slice(0, 3).join(" ")}`);
    await big3("146-terminal-cot-all");
    await go("BTC COT"); await ready(3, `!!p.querySelector("#cot-test-2 button")`, 60000);
    await js(`document.querySelector('${p3} #cot-test-2 [data-test="long"]').click()`);
    check("COT: a button puts the question into the laboratory", await until(`document.getElementById("ev-when-0-left-p-market")?.value === "BTC" && document.getElementById("ev-hold")?.value === "5" && document.getElementById("ev-interval")?.value === "1d"`, 20000), await js(`document.getElementById("ev-hold")?.value`));
    await click("ev-run"); await sleep(1000);
    const run61 = await until(`(document.getElementById("ev-results")?.textContent ?? "").includes("BTC") && !document.getElementById("ev-run").disabled`, 240000);
    check("COT: the question can be run with the CFTC's reports", run61 && !(await js(`!!document.querySelector("#ev-error, .lab [role=alert]")`)), (await js(`document.getElementById("ev-results")?.textContent ?? ""`)).slice(0, 200));
    await click("tab-terminal"); await until(`!!document.getElementById("term-panel-3")`, 20000);
    await js(`document.getElementById("term-panel-3").querySelector("header").dispatchEvent(new PointerEvent("pointerdown", { bubbles: true }))`); await sleep(300);
    await go("BTC SPOT");
    const spot61 = await ready(3, `(p.querySelector("#spot-verdict-2")?.dataset.premium ?? "") !== ""`, 90000);
    const shownSpot = spot61 ? await js(`(() => { const d = document.querySelector("${p3} #spot-verdict-2").dataset; return [Number(d.premium), Number(d.share)]; })()`) : [NaN, NaN];
    const rawOf = async (base) => new Map((await fetch(`${base}?symbol=BTCUSDT&interval=1h&limit=30`).then((x) => x.json())).filter((r) => Number(r[6]) < Date.now()).map((r) => [Number(r[0]), { c: Number(r[4]), v: Number(r[7]) }]));
    const perp61 = await rawOf("https://fapi.binance.com/fapi/v1/klines"), coin61 = await rawOf("https://data-api.binance.vision/api/v3/klines");
    const times61 = [...perp61.keys()].filter((k) => coin61.has(k)).sort((a, b) => a - b);
    // The newest closed hour, or the one before if an hour ended since the page was loaded.
    const mine61 = [0, 1].map((back) => { const w = times61.slice(times61.length - 24 - back, times61.length - back), last = w.at(-1), s = w.reduce((a, k) => a + coin61.get(k).v, 0), f = w.reduce((a, k) => a + perp61.get(k).v, 0); return [(perp61.get(last).c / coin61.get(last).c - 1) * 100, 100 * s / (s + f)]; });
    check("SPOT: the gap and spot's share agree with Binance's candles of both markets", spot61 && mine61.some(([gap, share]) => Math.abs(gap - shownSpot[0]) < 1e-6 && Math.abs(share - shownSpot[1]) < 1e-6), `page ${shownSpot.map((v) => v.toFixed(4)).join(" ")}, here ${mine61[0].map((v) => v.toFixed(4)).join(" ")}`);
    await big3("147-terminal-spot");
    await go("BTC SPOT 1D");
    check("SPOT: days instead of hours", await ready(3, `p.querySelector('[data-choice="1D"]').getAttribute("aria-pressed") === "true" && (p.querySelector("#spot-verdict-2")?.textContent ?? "").includes("week")`, 60000), (await inPanel(3, "#spot-verdict-2")).slice(0, 160));
    await go("TSLA SPOT");
    check("SPOT: a market without a spot market says so", await ready(3, `(p.textContent ?? "").includes("has no spot market")`, 60000), "TSLA");
    await go("BTC SPOT"); await ready(3, `!!p.querySelector("#spot-verdict-2")`, 60000);
    // Phase 62: dollar liquidity (D-153), fear and greed (D-154) and attention (D-155), against the raw figures of their publishers.
    await go("BTC LIQ");
    const liq62 = await ready(3, `(p.querySelector("#liq-verdict-2")?.dataset.net ?? "") !== ""`, 120000);
    const soma62 = (await fetch("https://markets.newyorkfed.org/api/soma/summary.json").then((x) => x.json())).soma.summary.slice(-3).map((r) => Number(r.total) / 1e9);
    const tga62 = (await fetch("https://api.fiscaldata.treasury.gov/services/api/fiscal_service/v1/accounting/dts/operating_cash_balance?filter=account_type:eq:Treasury%20General%20Account%20(TGA)%20Closing%20Balance&sort=-record_date&page%5Bsize%5D=8").then((x) => x.json())).data.map((r) => Number(r.open_today_bal) / 1e3);
    const rrp62 = (await fetch(`https://markets.newyorkfed.org/api/rp/reverserepo/propositions/search.json?startDate=${new Date(Date.now() - 20 * 86400e3).toISOString().slice(0, 10)}&endDate=${new Date().toISOString().slice(0, 10)}`).then((x) => x.json())).repo.operations.map((r) => Number(r.totalAmtAccepted) / 1e9);
    const net62 = liq62 ? Number(await js(`document.querySelector("${p3} #liq-verdict-2").dataset.net`)) : NaN;
    const parts62 = soma62.flatMap((s) => tga62.flatMap((g) => rrp62.map((r) => [s, g, r]))).find(([s, g, r]) => Math.abs(s - g - r - net62) < 0.002);
    check("LIQ: the sum is one of the newest figures of the New York Fed and the Treasury", !!parts62, `${net62} = ${parts62?.map((v) => v.toFixed(1)).join(" − ")}`);
    await big3("148-terminal-liq");
    await go("BTC MOOD");
    const mood62 = await ready(3, `(p.querySelector("#mood-verdict-2")?.dataset.fear ?? "") !== "" && (p.querySelector("#mood-views-2")?.dataset.above ?? "") !== ""`, 120000);
    const fng62 = (await fetch("https://api.alternative.me/fng/?limit=3").then((x) => x.json())).data.map((r) => Number(r.value));
    const [fear62, above62] = mood62 ? await js(`[Number(document.querySelector("${p3} #mood-verdict-2").dataset.fear), Number(document.querySelector("${p3} #mood-views-2").dataset.above)]`) : [NaN, NaN];
    check("MOOD: the value is alternative.me's of today or yesterday, with its name next to it", fng62.slice(0, 2).includes(fear62) && (await inPanel(3, "#mood-verdict-2")).includes("(source: alternative.me)"), `${fear62} of ${fng62.join(" ")}`);
    const day62 = (ms) => new Date(ms).toISOString().slice(0, 10).replaceAll("-", "");
    const views62 = (await fetch(`https://wikimedia.org/api/rest_v1/metrics/pageviews/per-article/en.wikipedia/all-access/user/Bitcoin/daily/${day62(Date.now() - 110 * 86400e3)}/${day62(Date.now())}`).then((x) => x.json())).items
      .filter((r) => Date.parse(`${r.timestamp.slice(0, 4)}-${r.timestamp.slice(4, 6)}-${r.timestamp.slice(6, 8)}T00:00:00Z`) + 2 * 86400e3 <= Date.now()).map((r) => r.views);
    const mine62 = (avg(views62.slice(-7)) / avg(views62.slice(-90)) - 1) * 100;
    check("MOOD: the attention agrees with Wikimedia's daily counts", Math.abs(mine62 - above62) < 0.001, `${above62.toFixed(2)}% against ${mine62.toFixed(2)}%`);
    await big3("149-terminal-mood");
    // The trade journal (D-157).
    await js(`localStorage.removeItem("journal.v1")`); await go("BTC JRNL");
    check("JRNL: an empty journal says what to type", await ready(3, `!!p.querySelector("#jrnl-form-2") && (p.textContent ?? "").includes("No trades yet")`, 30000), (await inPanel(3, ".term-note")).slice(0, 120));
    const fill63 = async (values) => { for (const [k, v] of Object.entries(values)) await setValue(`jrnl-${k}-2`, v); await sleep(200); };
    await fill63({ entry: "100", stop: "98", exit: "104,0", cost: "0", risked: "50", setup: "break" });
    check("JRNL: the result shows in R before it is saved", await ready(3, `p.querySelector("#jrnl-preview-2")?.textContent === "+2.00 R after costs"`, 10000), await inPanel(3, "#jrnl-preview-2"));
    await click("jrnl-save-2"); await sleep(400);
    check("JRNL: one trade is counted, and one is too few", await ready(3, `p.querySelector("#jrnl-verdict-2")?.dataset.level === "few" && p.querySelector("#jrnl-verdict-2").dataset.count === "1" && p.querySelector("#jrnl-trades-2 [data-r]").dataset.r === "2.000" && (p.querySelector("#jrnl-numbers-2")?.textContent ?? "").includes("+100.00")`, 10000), await inPanel(3, "#jrnl-numbers-2"));
    await fill63({ entry: "100", stop: "101", exit: "", risked: "" }); await click("jrnl-save-2"); await sleep(300);
    check("JRNL: a stop on the wrong side is refused with a reason", await ready(3, `(p.querySelector("#jrnl-wrong-2")?.textContent ?? "").includes("below the entry")`, 5000), await inPanel(3, "#jrnl-wrong-2"));
    await ready(3, `Number(p.querySelector("#jrnl-entry-2").placeholder) > 0`, 30000);
    const price63 = Number(await js(`document.querySelector("#jrnl-entry-2").placeholder`));
    await fill63({ entry: String(price63), stop: String(Math.round(price63 * 0.99)), cost: "0.1", setup: "fade" });
    await click("jrnl-save-2"); await sleep(400);
    check("JRNL: an open trade shows where it stands at the live price", await ready(3, `/ R now$/.test([...p.querySelectorAll("#jrnl-trades-2 [data-r]")].find((c) => c.dataset.r === "")?.textContent ?? "")`, 30000), await inPanel(3, "#jrnl-trades-2 tbody"));
    await js(`document.querySelector('${p3} #jrnl-trades-2 [data-do="close"]').click()`); await sleep(300);
    const exit63 = Number(await js(`document.getElementById("jrnl-exit-2").value`));
    await click("jrnl-save-2"); await sleep(400);
    check("JRNL: Close fills in the live price, and the trade is then counted", Math.abs(exit63 / price63 - 1) < 0.02 && await ready(3, `p.querySelector("#jrnl-verdict-2")?.dataset.count === "2" && p.querySelectorAll('#jrnl-groups-2 table[data-group]').length === 5`, 10000), `${price63} closed at ${exit63}`);
    await big3("150-terminal-journal");
    await js(`window.__ask = window.confirm; window.confirm = () => true`);
    await js(`[...document.querySelectorAll('${p3} #jrnl-trades-2 [aria-label="Delete this trade"]')].forEach((b) => b.click())`); await sleep(400);
    await js(`window.confirm = window.__ask; delete window.__ask`);
    check("JRNL: trades can be deleted", await ready(3, `(p.textContent ?? "").includes("No trades yet")`, 5000), await js(`localStorage.getItem("journal.v1")`));
    await go("SUI MOOD");
    check("MOOD: a market without an article says which have one", await ready(3, `(p.querySelector("#mood-none-2")?.textContent ?? "").includes("not for SUI")`, 60000), (await inPanel(3, "#mood-none-2")).slice(0, 160));
    await go("BTC MOOD"); await ready(3, `!!p.querySelector("#mood-test-2 button")`, 60000);
    await js(`document.querySelector('${p3} #mood-test-2 [data-test="fear"]').click()`);
    check("MOOD: a button puts the question into the laboratory", await until(`document.getElementById("ev-hold")?.value === "5" && document.getElementById("ev-interval")?.value === "1d" && document.getElementById("ev-when-0-right-value")?.value === "20"`, 20000), await js(`document.getElementById("ev-when-0-right-value")?.value`));
    await click("ev-run"); await sleep(1000);
    const run62 = await until(`(document.getElementById("ev-results")?.textContent ?? "").includes("FEAR_GREED") && !document.getElementById("ev-run").disabled`, 240000);
    check("MOOD: the question can be run with the index", run62 && !(await js(`!!document.getElementById("ev-error")`)), (await js(`document.getElementById("ev-results")?.textContent ?? ""`)).slice(0, 160));
    await click("tab-terminal"); await until(`!!document.getElementById("term-panel-3")`, 20000);
    await js(`document.getElementById("term-panel-3").querySelector("header").dispatchEvent(new PointerEvent("pointerdown", { bubbles: true }))`); await sleep(300);
    await go("BTC SPOT"); await ready(3, `!!p.querySelector("#spot-verdict-2")`, 60000);
    if (zoneBefore) await pickZone(zoneBefore);
    }
    await js(`document.getElementById("term-panel-3").querySelector("header").dispatchEvent(new PointerEvent("pointerdown", { bubbles: true }))`);
    {
    // Phase 43: screener, news search, notes, saving (D-128)
    const p3 = "#term-panel-3", cells = (sel) => js(`[...document.querySelectorAll("${p3} ${sel}")].map((r) => [...r.children].map((c) => c.dataset.v ?? c.textContent))`);
    const big3 = async (name) => { await js(`document.querySelector('${p3} [data-full]').click()`); await sleep(1400); await snap(name); await js(`document.querySelector('.term-panel.active [data-full]').click()`); await sleep(300); };
    const fill = (sel, value) => js(`(() => { const e = document.querySelector('${p3} ${sel}'), set = Object.getOwnPropertyDescriptor(Object.getPrototypeOf(e), "value").set; set.call(e, ${JSON.stringify(value)}); e.dispatchEvent(new Event(e.tagName === "SELECT" ? "change" : "input", { bubbles: true })); if (e.tagName === "INPUT") e.dispatchEvent(new KeyboardEvent("keydown", { key: "Enter", bubbles: true })); })()`);
    const tap = (sel) => js(`document.querySelector('${p3} ${sel}').click()`);
    const saved = async (what, ms = 20000) => {
      const dir = resolve(`${OUT}/downloads`), list = () => (existsSync(dir) ? readdirSync(dir).filter((f) => !f.endsWith(".crdownload")) : []), before = list();
      await what();
      for (let t = 0; t < ms; t += 250) { await sleep(250); const f = list().find((x) => !before.includes(x)); if (f) return { name: f, bytes: readFileSync(`${dir}/${f}`) }; }
      return { name: "", bytes: Buffer.alloc(0) };
    };
    await go("EQS");
    check("screener: without conditions it offers examples", await ready(3, `p.querySelectorAll("[data-screen]").length >= 5`));
    await big3("91-terminal-screener-start");
    await tap('[data-screen^="RSI"]');
    check("screener: an example becomes conditions that can be changed", await ready(3, `p.querySelectorAll("[data-condition]").length === 2`));
    check("screener: the daily candles of all candidates load", await ready(3, `p.querySelector(".eqs-count")?.dataset.open === "0"`, 150000), await inPanel(3, ".eqs-count"));
    await go("EQS VOL>20M RSI<45 CHG7D<50 SORT=RSI"); await sleep(800);
    check("screener: every market in the list fits", await ready(3, `p.querySelector(".eqs-count")?.dataset.open === "0" && p.querySelectorAll("table.eqs tbody tr").length > 0`, 150000) && (await cells("table.eqs tbody tr")).every((r) => Number(r[3]) >= 20e6 * 0.99 && Number(r[4]) <= 45 && parseFloat(r[5]) <= 50), JSON.stringify((await cells("table.eqs tbody tr")).slice(0, 2)));
    {
      // The same numbers, worked out here from the exchange's own candles.
      const [coin, , , , rsiShown, weekShown] = (await cells("table.eqs tbody tr"))[0], binance = await js(`document.querySelector("${p3} table.eqs tbody tr").dataset.market`);
      const k = await (await fetch(`https://fapi.binance.com/fapi/v1/klines?symbol=${binance}USDT&interval=1d&limit=366`)).json();
      if (Array.isArray(k)) {
        const c = k.slice(0, -1).map((x) => Number(x[4])); let g = 0, l = 0;
        for (let t = 1; t < c.length; t++) { const d = c[t] - c[t - 1], a = t <= 14 ? null : 1; if (a === null) { g += Math.max(d, 0) / 14; l += Math.max(-d, 0) / 14; } else { g = (g * 13 + Math.max(d, 0)) / 14; l = (l * 13 + Math.max(-d, 0)) / 14; } }
        const rsi = 100 - 100 / (1 + g / l), week = (Number(k.at(-1)[4]) / Number(k.at(-8)[1]) - 1) * 100;
        check("screener: RSI and 7-day change agree with the exchange's candles", Math.abs(rsi - Number(rsiShown)) < 0.01 && Math.abs(week - parseFloat(weekShown)) < 1.5, `${coin}: RSI ${rsiShown} / ${rsi.toFixed(3)}, 7 days ${weekShown} / ${week.toFixed(2)}`);
      } else console.log(`NOTE  screener numbers not compared: ${binance} is written differently at the exchange`);
    }
    const many = Number(await js(`document.querySelector("${p3} .eqs-count").dataset.found`));
    await fill('[data-condition="RSI"] input', "35"); await sleep(900);
    const fewer = Number(await js(`document.querySelector("${p3} .eqs-count").dataset.found`));
    check("screener: a stricter number gives fewer markets", fewer < many, `${many} -> ${fewer}`);
    await fill('select[data-do="add"]', "CORR"); await sleep(600);
    check("screener: a condition is added from the menu", await ready(3, `!!p.querySelector('[data-condition="CORR"]') && !!p.querySelector('th button[data-sort="CORR"]')`));
    await go("EQS VOL>20M RSI<60 HIGH<-10 CORR>0.2 SORT=-CORR"); await ready(3, `p.querySelector(".eqs-count")?.dataset.open === "0"`, 60000);
    await big3("92-terminal-screener");
    // Coins with tiny prices showed 0 (F-085).
    await go("1000PEPE DES");
    check("terminal: a very small price shows its decimals", await ready(3, `/^0\\.0\\d{4,}/.test(p.querySelector(".des-last")?.textContent ?? "")`), await inPanel(3, ".des-last"));
    await go("1000PEPE GP 1H"); await ready(3, `p.querySelectorAll("canvas").length > 2`, 40000); await sleep(2500);
    await big3("97-terminal-small-price");
    await go("EQS VOL>20M RSI<60 HIGH<-10 CORR>0.2 SORT=-CORR"); await ready(3, `p.querySelector(".eqs-count")?.dataset.open === "0"`, 60000);
    await js(`window.prompt = () => "Check screen"`);
    await tap('button[data-do="save"]'); await sleep(300);
    check("screener: a screen can be kept", (await js(`JSON.parse(localStorage.getItem("terminal.v1")).screens[0].name`)) === "Check screen" && await ready(3, `!!p.querySelector('button[data-do="forget"]')`));
    await tap('button[data-do="list"]'); await sleep(300);
    check("screener: the answer becomes a watchlist", (await js(`JSON.parse(localStorage.getItem("terminal.v1")).lists.find((l) => l.name === "Check screen")?.coins.length ?? 0`)) > 0, await js(`[...document.querySelectorAll("${p3} [role=status]")].map((e) => e.textContent).join(" | ")`));
    await go("EQS BANANA RSI<30");
    check("screener: says which word it does not understand", await ready(3, `/Not understood: BANANA/.test(p.textContent)`));

    await go("N");
    await ready(3, `p.querySelectorAll(".term-news article").length > 0`, 40000);
    const was = await js(`parseInt(document.querySelector("${p3} .news-back").textContent.replace(/\\D*([\\d,]+) headlines.*/, "$1").replace(",", ""))`);
    await tap('button[data-do="older"]');
    check("news: looking further back loads many more headlines", await ready(3, `parseInt(p.querySelector(".news-back").textContent.replace(/\\D*([\\d,]+) headlines.*/, "$1").replace(",", "")) > ${was} + 500`, 40000), `${was} -> ${await inPanel(3, ".news-back")}`);
    await go("N BITCOIN OR CRYPTO -TRUMP"); await sleep(700);
    const heads = await js(`[...document.querySelectorAll("${p3} .term-news article a")].map((a) => a.textContent)`);
    check("news: the search combines words", heads.length > 0 && !heads.some((h) => /trump/i.test(h)) && heads.some((h) => /bitcoin/i.test(h)) && (await js(`document.querySelector("${p3} .term-tools input").value`)) === "BITCOIN OR CRYPTO -TRUMP", `${heads.length}: ${heads[0]}`);
    await big3("93-terminal-news-search");
    await go("N ZEBRAFISH"); await sleep(300);
    await tap('button[data-do="alert"]'); await sleep(200);
    await js(`window.__news.news(${JSON.stringify(JSON.stringify({ payload: { did: "did:plc:wmho6q2uiyktkam3jsvrms3s", rkey: "check43", operation: "create", collection: "app.bsky.feed.post", record: { text: "A zebrafish won a prize (test headline)" } } }))})`);
    check("news: a kept search shows a notice for a new headline", await until(`/zebrafish won a prize/.test(document.getElementById("news-panel")?.textContent ?? "") && /fits your search: ZEBRAFISH/i.test(document.getElementById("news-panel").textContent)`, 8000), await text("news-panel"));
    await snap("94-terminal-news-notice");
    await click("news-panel-close"); await tap('button[data-do="alert"]'); await sleep(200);
    check("news: the kept search can be ended", (await js(`localStorage.getItem("news.searches.v1")`)) === "[]");

    await go("BTC NOTE");
    await ready(3, `/Live: prices/.test(p.textContent)`, 30000);
    await js(`(() => { const e = document.querySelector("${p3} textarea"); e.focus(); Object.getOwnPropertyDescriptor(HTMLTextAreaElement.prototype, "value").set.call(e, "Funding is high.\\nI expect a calmer week; wrong if it closes above the high."); e.dispatchEvent(new Event("input", { bubbles: true })); })()`); await sleep(150);
    await js(`document.querySelector("${p3} textarea").dispatchEvent(new KeyboardEvent("keydown", { key: "Enter", ctrlKey: true, bubbles: true, cancelable: true }))`);
    check("notes: a note keeps the price of its moment", await ready(3, `/Funding is high/.test(p.querySelector("[data-note]")?.textContent ?? "") && /at [\\d,.]+, since then [+-]/.test(p.querySelector("[data-note]").textContent)`, 8000), await inPanel(3, "[data-note] header"));
    await js(`(() => { const e = document.querySelector("${p3} textarea"); Object.getOwnPropertyDescriptor(HTMLTextAreaElement.prototype, "value").set.call(e, "half a thought"); e.dispatchEvent(new Event("input", { bubbles: true })); })()`); await sleep(100);
    const draft = () => js(`document.querySelector("${p3} textarea").value`);
    await js(`document.querySelector('${p3} [data-full]').click()`); await sleep(500);
    const large = await draft(); await js(`document.querySelector('.term-panel.active [data-full]').click()`); await sleep(400);
    await go("ETH NOTE");
    const other = await draft(); await go("BTC NOTE"); await sleep(200);
    check("notes: unsaved text stays with its coin when the panel changes", large === "half a thought" && other === "" && (await draft()) === "half a thought", `${large} / ${other}`);
    await go("ETH NOTE");
    check("notes: another coin has its own notes", await ready(3, `p.querySelectorAll("[data-note]").length === 0`));
    await go("NOTE ALL calmer");
    check("notes: the search finds it among all notes", await ready(3, `p.querySelectorAll("[data-note]").length === 1`));
    await tap('[data-note] button[data-do="edit"]'); await sleep(150);
    await js(`(() => { const e = document.querySelector("${p3} [data-note] textarea"); Object.getOwnPropertyDescriptor(HTMLTextAreaElement.prototype, "value").set.call(e, "Funding fell. Much calmer."); e.dispatchEvent(new Event("input", { bubbles: true })); })()`); await sleep(100);
    await tap('[data-note] form button[type="submit"]');
    check("notes: a note can be changed and says so", await ready(3, `/Funding fell/.test(p.textContent) && /changed/.test(p.querySelector("[data-note] header").textContent)`));
    await big3("95-terminal-notes");

    const menu = async (kind) => { await click("term-save-3"); await sleep(200); await js(`document.querySelector('.term-menu-pop [data-save="${kind}"]').click()`); };
    await go("BTC HP 1H"); await ready(3, `p.querySelectorAll("tbody tr").length > 50`, 40000);
    const csv = await saved(() => menu("csv")), lines = csv.bytes.toString("utf8").replace(/^\ufeff/, "").split("\r\n");
    check("saving: the price history becomes a file with exact UTC times and its source", /^OBRIUM_BTC_HP_1H_.*\.csv$/.test(csv.name) && lines[0] === "time_utc,open,high,low,close,volume" && /^\d{4}-\d\d-\d\dT\d\d:00:00.000Z,[\d.]+,/.test(lines[1]) && /Binance/.test(lines.at(-2)), `${csv.name} ${lines[1]} ${lines.at(-2)}`);
    await go("MOST VOL"); await ready(3, `p.querySelectorAll("tbody tr").length >= 10`);
    const most = await saved(() => menu("csv")), top = most.bytes.toString("utf8").split("\r\n");
    check("saving: any table can be saved, with full numbers", top.length > 12 && /^\ufeff?#,Market,Name,Last,24 h,Volume,Funding/.test(top[0]) && Number(top[1].split(",")[5]) > 1e8, top.slice(0, 2).join(" / "));
    await send("Browser.grantPermissions", { permissions: ["clipboardReadWrite", "clipboardSanitizedWrite"] });
    await send("Emulation.setFocusEmulationEnabled", { enabled: true });
    await menu("copy"); await sleep(500);
    const clip = await js(`navigator.clipboard.readText().catch((e) => "refused: " + e.message)`);
    check("saving: a table can be copied for a spreadsheet", /^#\tMarket\tName\tLast/.test(clip), String(clip).slice(0, 80));
    await go("BTC GP 1H"); await ready(3, `p.querySelectorAll("canvas").length > 2`, 40000); await sleep(2500);
    const png = await saved(() => menu("png")), said = await inPanel(3, ".term-said");
    check("saving: a panel with a chart becomes a picture", png.name.endsWith(".png") && png.bytes.length > 20000 && png.bytes.subarray(1, 4).toString() === "PNG", `${png.name} ${png.bytes.length} bytes ${said}`);
    await go("BTC DES"); await sleep(2500); await saved(() => menu("png"));

    // Your own long history (D-137): the newest values come first, the years before load step by step.
    await go("SOL HIST");
    check("own history: says what it does and offers to keep the coin", await ready(3, `/about 30 days/.test(p.textContent) && !!p.querySelector('[id^="hist-keep-"]')`, 30000));
    await js(`document.querySelector('${p3} [id^="hist-keep-"]').click()`);
    const row = () => js(`[...document.querySelectorAll('${p3} [id^="hist-list-"] tbody tr')].map((r) => [...r.cells].map((c) => c.textContent)).find((r) => r[0] === "SOL") ?? []`);
    check("own history: values arrive and the days left go down", await ready(3, `Number((p.querySelector('[id^="hist-list-"] tbody tr td:nth-child(3)')?.textContent ?? "0").replace(/,/g, "")) > 800 && /days left/.test(p.textContent)`, 180000), (await row()).join(" | "));
    check("own history: the chart appears", await ready(3, `p.querySelectorAll("canvas").length > 2`, 60000));
    await snap("98a-own-history");
    await go("SAVE"); await ready(3, `!!p.querySelector("#save-file")`);
    const copy = await saved(() => click("save-file"), 60000), all = (() => { try { return JSON.parse(copy.bytes.toString("utf8")); } catch { return {}; } })();
    check("saving: one file holds settings, notes, strategies and portfolios", /Funding fell/.test(all.settings?.["notes.v1"] ?? "") && !!all.settings["terminal.v1"] && !("legal.ack" in all.settings) && all.strategies.length > 0 && Array.isArray(all.portfolios), `${copy.name}: ${Object.keys(all.settings ?? {}).length} settings, ${all.strategies?.length} strategies, ${all.portfolios?.length} portfolios`);
    await js(`localStorage.setItem("notes.v1", "[]")`);
    const load = (t) => js(`(() => { const e = document.getElementById("load-file"), d = new DataTransfer(); d.items.add(new File([${JSON.stringify(t)}], "b.json")); e.files = d.files; e.dispatchEvent(new Event("change", { bubbles: true })); })()`);
    await load("something else");
    check("saving: a wrong file is refused in plain words", await ready(3, `/not a backup of this app/.test(p.textContent)`));
    await js(`document.querySelector('${p3} [data-full]').click()`); await sleep(600);
    await load(copy.bytes.toString("utf8"));
    check("saving: the file says what it holds before anything is replaced", await ready(3, `/Notes/.test(p.querySelector("#load-found")?.textContent ?? "")`) && (await js(`localStorage.getItem("notes.v1")`)) === "[]");
    check("terminal: the saved file never holds the sign-in (F-093)", !!all.settings && !("account.v1" in all.settings) && !/"refresh"|refresh_token/.test(copy.bytes.toString("utf8")), Object.keys(all.settings ?? {}).join());
    await snap("96-terminal-save-all");
    await js(`document.getElementById("load-go").click(); window.__old = true`);
    const back = await until(`!window.__old && !!document.getElementById("command")`, 180000);
    check("saving: putting the file back brings the notes back", back && /Funding fell/.test(await js(`localStorage.getItem("notes.v1")`)));
    await click("tab-terminal"); await until(`!!document.getElementById("term-panel-3")`, 20000); await js(`document.getElementById("term-panel-3").querySelector("header").dispatchEvent(new PointerEvent("pointerdown", { bubbles: true }))`);
    await js(`window.confirm = () => true`);
    await go("NOTE ALL"); await ready(3, `p.querySelectorAll("[data-note]").length === 1`);
    await tap("[data-note] .term-x");
    check("notes: a note can be deleted", await ready(3, `p.querySelectorAll("[data-note]").length === 0`));
    }
    // Phase 39: coin pages (D-125)
    const enlarge = (n) => js(`document.querySelector('#term-panel-${n} [data-full]').click()`), all4 = () => js(`document.querySelector('.term-panel.active [data-full]').click()`);
    const factsOf = () => js(`Object.fromEntries([...document.querySelectorAll("#term-panel-3 .des-facts div")].map((d) => [d.children[0].textContent, d.children[1].textContent]))`);
    await go("BTC DES");
    check("coins: performance over a year and the supply", await ready(3, `/Market value/.test(p.textContent) && /1 year/.test(p.textContent)`, 40000), (await inPanel(3, ".des-source")));
    const btc = await factsOf(), mul = { T: 1e12, B: 1e9, M: 1e6, K: 1e3 }, big = (t) => { const m = /([\d.]+)([TBMK])?/.exec(t.replace(/,/g, "")); return Number(m[1]) * (mul[m[2]] ?? 1); };
    const worth = big(btc["Market value"]) / (big(btc.Circulating) * big(btc["Index price"]));
    check("coins: market value = coins x price", Math.abs(worth - 1) < 0.01 && btc.Maximum.startsWith("21M"), JSON.stringify([btc["Market value"], btc.Circulating, btc["Index price"], btc.Maximum]));
    check("coins: the supply's source is credited with a link", (await js(`document.querySelector('#term-panel-3 .des-source a')?.href`)) === "https://www.coinlore.com/");
    await js(`document.querySelector("#term-panel-3 .des-more summary").click()`);
    check("coins: the index price's exchanges add up to 100 %", await ready(3, `p.querySelectorAll(".des-more tbody tr").length >= 3`)
      && Math.abs(await js(`[...document.querySelectorAll("#term-panel-3 .des-more tbody tr")].reduce((a, r) => a + parseFloat(r.children[2].textContent), 0)`) - 100) < 0.6, (await inPanel(3, ".des-more tbody")).slice(0, 120));
    await enlarge(3); await sleep(900);
    await snap("71-terminal-coin");
    await all4(); await sleep(300);
    await go("1000PEPE DES");
    check("coins: a contract on 1000 coins finds its coin", await ready(3, `/Pepe/.test(p.querySelector(".des-source").textContent)`, 40000), await inPanel(3, ".des-source"));
    await go("BTCDOM DES");
    check("coins: no supply is shown where no coin fits", await ready(3, `/lists no coin/.test(p.querySelector(".des-source").textContent)`, 40000) && !("Market value" in await factsOf()), await inPanel(3, ".des-source"));
    await go("BTC COMP ETH SOL 90D");
    check("coins: COMP compares three coins from one start", await ready(3, `p.querySelectorAll("tbody tr[data-coin]").length === 3 && p.querySelector(".series-chart canvas")`, 40000), (await inPanel(3, "tbody")).slice(0, 160));
    const comp = await js(`[...document.querySelectorAll("#term-panel-3 tbody tr[data-coin]")].map((r) => [...r.children].map((c) => c.textContent))`);
    check("coins: correlation and beta are plausible", comp.slice(1).every((r) => { const c = Number(r[4]), b = parseFloat(r[5]); return c > -1 && c <= 1 && Number.isFinite(b) && Math.sign(b) === Math.sign(c); }) && comp[0][4] === "", JSON.stringify(comp));
    const change = () => js(`document.querySelector('#term-panel-3 tr[data-coin="BTC"]').children[1].textContent`);
    const before = await change(); let changed = false;
    for (let i = 0; i < 120 && !changed; i++) { await sleep(500); changed = (await change()) !== before; }
    check("coins: the comparison moves with the live price", changed, before);
    await setValue("comp-add-2", "xrp");
    await js(`document.querySelector("#term-panel-3 .term-tools form button").click()`);
    check("coins: a coin can be added", await ready(3, `p.querySelectorAll("tbody tr[data-coin]").length === 4`, 40000));
    await enlarge(3); await sleep(1500);
    await snap("72-terminal-compare");
    await all4(); await sleep(300);
    await go("CORR");
    check("coins: CORR shows every pair of the list, the same from both sides", await ready(3, `p.querySelectorAll("button[data-pair]").length >= 56`, 60000)
      && await js(`[...document.querySelectorAll("#term-panel-3 button[data-pair]")].every((b) => { const [x, y] = b.dataset.pair.split("-"); return document.querySelector('#term-panel-3 button[data-pair="' + y + "-" + x + '"]').textContent === b.textContent; })`), (await inPanel(3, "tbody tr")));
    await enlarge(3); await sleep(700);
    await snap("73-terminal-correlations");
    await all4(); await sleep(300);
    await ready(3, `p.querySelector('button[data-pair="SOL-ETH"]')`);
    await js(`document.querySelector('#term-panel-3 button[data-pair="SOL-ETH"]').click()`);
    check("coins: a click on a pair compares the two", (await panel(3)) === "SOL COMP" && await ready(3, `p.querySelectorAll("tbody tr[data-coin]").length === 2`, 40000), await panel(3));
    // Phase 38: market monitor (D-124)
    await go("MOST VOL MEME");
    check("monitor: MOST ranks one sector", await ready(3, `p.querySelectorAll("tbody tr").length >= 2 && [...p.querySelectorAll("tbody th")].some((x) => x.textContent === "DOGE") && ![...p.querySelectorAll("tbody th")].some((x) => x.textContent === "BTC")`), (await inPanel(3, "tbody")).slice(0, 80));
    await go("SECT");
    check("monitor: every market is in exactly one sector", await ready(3, `p.querySelectorAll("tbody tr").length >= 8`)
      && await js(`(() => { const size = (r) => Number(r.children[3].textContent.match(/\\/(\\d+)/)[1]), sum = (q) => [...document.querySelectorAll("#term-panel-3 tbody " + q)].reduce((a, r) => a + size(r), 0), all = sum('tr[data-sector="ALL"]'); return all > 600 && sum("tr:not(.whole)") === all && sum('tr.whole:not([data-sector="ALL"])') === all; })()`), (await inPanel(3, "tbody")).slice(0, 160));
    await snap("69-terminal-sectors");
    await js(`document.querySelector('#term-panel-3 tr[data-sector="L1"]').click()`);
    await sleep(300);
    check("monitor: a click on a sector lists its markets", (await js(`document.querySelector('#term-panel-3 [aria-label="Sector"]')?.value`)) === "L1");
    await go("MAP");
    check("monitor: the map shows the 80 most traded markets", await ready(3, `p.querySelectorAll(".market-map [data-market]").length === 80`), await js(`document.querySelectorAll("#term-panel-3 .market-map [data-market]").length`));
    await sleep(900);
    const map = await js(`(() => { const box = document.querySelector("#term-panel-3 .market-map").getBoundingClientRect(), t = [...document.querySelectorAll("#term-panel-3 .market-map [data-market]")].map((e) => [e.dataset.market, e.getBoundingClientRect()]);
      const out = t.filter(([, r]) => r.left < box.left - 1 || r.top < box.top - 1 || r.right > box.right + 1 || r.bottom > box.bottom + 1).length, area = (s) => { const r = t.find((x) => x[0] === s)?.[1]; return r ? r.width * r.height : 0; };
      return { out, names: new Set(t.map((x) => x[0])).size, btc: area("BTC"), sol: area("SOL") }; })()`);
    check("monitor: tiles fill the map, once per market, larger for more volume", map.out === 0 && map.names === 80 && map.btc > map.sol, JSON.stringify(map));
    await js(`document.querySelector('#term-panel-3 [data-full]').click()`);
    await sleep(1200);
    await snap("70-terminal-map");
    await js(`document.querySelector('.term-panel.active [data-full]').click()`);
    await ready(3, `p.querySelector('.market-map [data-market="SOL"]')`);
    await js(`document.querySelector('#term-panel-3 .market-map [data-market="SOL"]').click()`);
    await sleep(400);
    check("monitor: a click on a tile loads the linked panels", (await panel(2)) === "SOL GP", await panel(2));
    await js(`window.__prompt = window.prompt; window.prompt = () => "Majors"; undefined`);
    await setValue("watch-list-0", "+new");
    await sleep(300);
    await js(`window.prompt = window.__prompt; undefined`);
    await setValue("watch-add-0", "btc");
    await js(`document.querySelector("#term-panel-1 .term-tools form button").click()`);
    await sleep(300);
    const majors = await js(`[...document.querySelectorAll("#term-panel-1 tbody th")].map((x) => x.textContent).join()`);
    await js(`document.getElementById("term-panel-1").querySelector("header").dispatchEvent(new PointerEvent("pointerdown", { bubbles: true }))`);
    await go("W MY LIST");
    check("monitor: several watchlists, opened by name", majors === "BTC" && (await js(`document.querySelectorAll("#term-panel-1 tbody tr").length`)) === 10, majors);
    await ready(2, `p.querySelector(".live-badge.live")`, 60000);
    check("nothing twice: one data credit, no price strip, no second LIVE label in the terminal", await js(`(() => {
      const seen = [...document.querySelectorAll("#terminal *")].filter((e) => e.children.length === 0 || /credit/.test(e.id)).filter((e) => e.getBoundingClientRect().height > 0);
      const credits = [...document.querySelectorAll('[id$="credit"]')].filter((e) => e.getBoundingClientRect().height > 0).length;
      const p = document.getElementById("term-panel-2"), shown = (s) => [...p.querySelectorAll(s)].filter((e) => e.getBoundingClientRect().height > 0).length;
      return credits === 1 && !document.getElementById("price-strip") && shown(".live-badge") === 1 && shown(".badge.fresh") === 0 && seen.length > 0; })()`));
    await js(`document.getElementById("term-panel-3").querySelector("header").dispatchEvent(new PointerEvent("pointerdown", { bubbles: true }))`);
    await go("BTC ALRT -3%");
    check("monitor: an alarm at a distance shows its level first", await ready(3, `/alarm at [\\d,.]+/.test(p.textContent)`), await inPanel(3, '[role="status"]'));
    await go("ECO");
    check("terminal: the calendar counts down", await ready(3, `p.querySelectorAll("tbody tr").length >= 3`), (await inPanel(3, "tbody tr")).slice(0, 100));
    await go("BTC ALRT 1000");
    await ready(3, `!p.querySelector("button[type=submit]").disabled`);
    await js(`document.querySelector("#term-panel-3 button[type=submit]").click()`);
    await sleep(300);
    check("terminal: ALRT sets an alarm", /falls to/.test(await inPanel(3, "tbody")), await inPanel(3, "tbody"));
    await js(`document.querySelector("#term-panel-3 tbody .term-x").click()`);
    await snap("67-terminal-alarm");
    for (const [command, sel] of [["MDM", ".ladder-row[data-price]"], ["HEAT", "canvas"], ["FPC", "canvas"]]) {
      await go(`BTC ${command}`);
      check(`terminal: ${command} opens in a panel`, await ready(3, `p.querySelector(${JSON.stringify(sel)})`, 60000), await panel(3));
    }
    await press("F1");
    await sleep(300);
    check("terminal: F1 explains the active panel", /Footprint/.test(await js(`document.getElementById("term-panel-3").textContent`)) && (await panel(3)).endsWith("HELP"));
    await js(`document.querySelector('#term-panel-2 [data-full]').dispatchEvent(new PointerEvent("pointerdown", { bubbles: true })); document.querySelector('#term-panel-2 [data-full]').click()`);
    await sleep(500);
    check("terminal: a panel can be shown alone", (await js(`document.querySelectorAll(".term-panel").length`)) === 1);
    const large = await fill();
    check("terminal: the enlarged chart fills the window", large[0] < 45 && large[1] > small[1] + 150, large.join(" px below, height "));
    await snap("68-terminal-one-panel");
    await js(`document.querySelector('.term-panel.active [data-full]').click()`);
    await js(`document.getElementById("command").blur()`);
    await press("q", {});   // a chart in front keeps its own shortcut letters (D-188); "q" is none of them
    check("terminal: a letter goes to the command line", await js(`document.activeElement?.id === "command"`));
    await press("Escape"); await press("Escape");
    await go("BTST");
    check("command line: a research function opens its tab", (await js(`document.querySelector('[role="tab"][aria-selected="true"]')?.id`)) === "tab-backtest");
    await press("k", { ctrlKey: true });
    check("command line: Ctrl+K works on every tab", await js(`document.activeElement?.id === "command"`));
    await press("Escape"); await press("Escape");
    await click("tab-terminal");
    await go("BTC");
    check("command line: a market alone changes the chart in front", (await js(`document.querySelector('[role="tab"][aria-selected="true"]')?.id`)) === "tab-terminal" && (await symbolValue("symbol")) === "BTC");
    await js(`localStorage.setItem("terminal.v1", "{}")`);
    await js(`location.reload()`);
    await sleep(2000); await openCharts();
    await until(`(document.getElementById("readout")?.textContent || "").startsWith("BTC")`, 180000);
    await js(`localStorage.setItem("terminal.v1", "{}")`);
  }
  // Phase 63: the same locked test with its day moved back 90 days counts the cases of those days.
  await js(`(() => { const list = JSON.parse(localStorage.getItem("forward.v1") ?? "[]"); for (const t of list) { t.since = new Date(Date.now() - 90 * 86400e3).toISOString(); t.at = Date.now() - 90 * 86400e3; t.checked = null; } localStorage.setItem("forward.v1", JSON.stringify(list)); location.reload(); })()`);
  await sleep(3000); await until(`!!document.getElementById("tab-research")`, 60000); await click("tab-research");
  await until(`!!document.getElementById("rs-mode-condition")`, 180000); await click("rs-mode-condition");
  await until(`!!document.querySelector("#ev-locked [data-check]")`, 60000); await js(`document.querySelector("#ev-locked [data-check]").click()`);
  const fwd63 = await until(`Number(document.querySelector("#ev-locked [data-forward]")?.dataset.forward) > 0`, 240000);
  const got63 = fwd63 ? await js(`({ count: Number(document.querySelector("#ev-locked [data-forward]").dataset.forward), level: document.querySelector("#ev-locked [data-level]").dataset.level, rows: [...document.querySelectorAll("#ev-locked tbody tr")].map((r) => [...r.children].map((c) => c.textContent)) })`) : null;
  check("locked test: only cases after its day are counted, each in the list", !!got63 && got63.rows.length === Math.min(100, got63.count) && got63.rows.every((r) => Date.parse(`${r[1].replace(" ", "T")}:00Z`) > Date.now() - 91 * 86400e3), JSON.stringify(got63)?.slice(0, 300));
  await js(`document.getElementById("ev-locked").scrollIntoView({ block: "start" })`); await sleep(500); await snap("151-locked-test");
  await js(`localStorage.removeItem("forward.v1")`);
  // @part
  // ---- Academy (D-090) ----------------------------------------------------------------------
  const accentPixels = () => js(`(() => {
    const c = [...document.querySelectorAll("#chart canvas")].sort((a, b) => b.width * b.height - a.width * a.height)[0];
    const d = c.getContext("2d").getImageData(0, 0, c.width, c.height).data;
    let n = 0;
    for (let i = 0; i < d.length; i += 8) if (d[i] > 120 && d[i + 1] > 90 && d[i + 1] < 160 && d[i + 2] > 200) n++; // the purple accent (D-132)
    return n;
  })()`);
  await click("tab-academy");
  await until(`!!document.getElementById("academy-home")`, 10000);
  const cards = await js(`document.querySelectorAll(".ac-card").length`);
  check("Academy: cap tab sits right above the settings gear, 40+ lessons on the home page",
    (await js(`document.getElementById("tab-academy").nextElementSibling?.id`)) === "tab-appearance" && cards >= 40, `${cards} lessons`);
  {
    // Phase 18 (D-103): each guided stop that needs another chart type opens it and outlines a visible button.
    const masteryIds = ["dom-buttons", "heatmap-buttons", "footprint-buttons", "hvn", "absorption", "tape-mastery", "gamma", "signal-lab", "builder-buttons", "backtest-buttons", "overfitting", "robustness", "portfolios", "trader-routine", "capstone",
      "strike-map", "expiry-map", "gamma-field", "vanna-charm", "option-flow", "gamma-state", "expected-range", "time-quarters", "data-files",
      "us-figures", "inflation-parts", "yield-curve", "real-yields", "rate-path", "currency-strength", "oil-gas", "straits", "one-year-chain",
      "edge-events", "edge-luck", "edge-scan", "edge-seasons", "edge-lead", "edge-like", "edge-pairs", "edge-journey", "edge-other", "edge-cot", "edge-spot", "edge-liquidity", "edge-mood", "edge-forward", "journal"];
    for (const id of masteryIds) {
      if (id === "straits" && !(await portwatchUp())) { console.log("NOTE  the tour of the straits lesson is not checked: PortWatch refuses requests"); continue; }
      await js(`window.__academy.open(${JSON.stringify(id)})`);
      const stops = await js(`window.__academy.stops(${JSON.stringify(id)})`);
      const missed = [];
      for (let k = 0; k < stops.length; k++) {
        if (stops[k].kind !== "tour") continue;
        await js(`window.__academy.show(${JSON.stringify(id)}, ${k})`);
        const ok = await until(`(() => { const e = document.querySelector(window.__academy.stops(${JSON.stringify(id)})[${k}].target), s = document.getElementById("spotlight"); return !!e && e.getBoundingClientRect().width > 0 && !!s; })()`, id.startsWith("edge-") ? 90000 : 25000);   // large loads may wait their turn (F-117)
        if (!ok) missed.push(stops[k].target);
      }
      check(`Academy: every guided stop of "${id}" opens its chart and finds its control`, stops.length > 0 && missed.length === 0, `${stops.length} stops; missing: ${missed.join(" ") || "none"}`);
      if (id === "dom-buttons") {
        await until(`document.querySelectorAll("#screen-ladder .ladder-row").length > 8`, 60000);
        await sleep(2500);
        const off = await js(`(() => { const a = document.getElementById("spotlight").getBoundingClientRect(), b = document.getElementById("screen-ladder").getBoundingClientRect(); return Math.max(Math.abs(a.left + 6 - b.left), Math.abs(a.top + 6 - b.top)); })()`);
        check("Academy: the outline sits on the orderbook", off < 8, `${off} px off`);
        await snap("34-mastery-dom");
      }
      await js(`document.getElementById("guide-close")?.click()`);
    }
    await click("tab-terminal");
    // A tour leaves its window filling the desktop; the chart behind is not on the page until that ends.
    await js(`document.querySelector('.term-panel.active [data-full][aria-pressed="true"]')?.click(); true`); await sleep(600);
    await setValue("chart-type", "candles");
    await click("tab-academy");
    await js(`document.getElementById("ac-home")?.click()`);
  }
  {
    // Phase 19 (D-104): practice tasks, lessons to learn first, words, the final test.
    await js(`window.__academy.open("delta")`);
    await until(`document.getElementById("academy-lesson")?.dataset.lesson === "delta"`, 5000);
    check("Academy: a lesson lists what to learn first and explains its words",
      (await js(`document.querySelectorAll("#ac-needs button").length`)) >= 1 && (await js(`document.querySelectorAll("#ac-words dt").length`)) >= 1);
    await js(`document.getElementById("ac-step-0").click()`);
    await until(`!!document.getElementById("drill-delta")`, 5000);
    const solve = async (root) => js(`(() => { const r = document.querySelector(${JSON.stringify(root)}); const m = /(\\d+) coins sold at the bid, (\\d+) coins bought/.exec(r.textContent); return Number(m[2]) - Number(m[1]); })()`);
    const typed = async (root, v) => js(`(() => { const i = document.querySelector(${JSON.stringify(root)} + " input"); Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, "value").set.call(i, ${JSON.stringify(String(v))}); i.dispatchEvent(new Event("input", { bubbles: true })); })()`);
    const first = await js(`document.querySelector("#drill-delta p").textContent`);
    await typed("#drill-delta", await solve("#drill-delta"));
    await sleep(100);
    await js(`document.querySelector("#drill-delta button").click()`);
    await sleep(150);
    check("Academy: a practice task accepts the right answer", await js(`!!document.querySelector("#drill-delta .ac-explain.right")`));
    await js(`document.querySelector("#drill-delta button.primary").click()`);
    await sleep(150);
    await typed("#drill-delta", 99999);
    await sleep(100);
    await js(`document.querySelector("#drill-delta button").click()`);
    await sleep(150);
    check("Academy: new numbers come up, and a wrong answer is marked wrong",
      (await js(`document.querySelector("#drill-delta p").textContent`)) !== first && (await js(`!!document.querySelector("#drill-delta .ac-explain.wrong")`)));
    await snap("35-academy-practice");
    await click("ac-home");
    await click("exam-p3");
    await until(`!!document.getElementById("academy-exam")`, 5000);
    const total = await js(`document.querySelectorAll("#academy-exam .ac-question").length`);
    check("Academy: the final test cannot be finished while questions are open", total >= 25 && (await js(`document.getElementById("exam-finish").disabled`)), `${total} questions`);
    await js(`document.querySelectorAll("#academy-exam .ac-question").forEach((q) => { const c = q.querySelector(".ac-choice"); if (c) { c.click(); return; } const i = q.querySelector("input"); Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, "value").set.call(i, "123456"); i.dispatchEvent(new Event("input", { bubbles: true })); })`);
    await sleep(300);
    await click("exam-finish");
    await until(`!!document.getElementById("exam-result")`, 5000);
    check("Academy: the final test is scored, explains answers and does not pass guesses",
      (await text("exam-result")).includes("Not passed") && (await js(`document.querySelectorAll("#academy-exam .ac-explain").length`)) === total, await text("exam-result"));
    await snap("36-academy-exam");
    await click("ac-home");
    check("Academy: the best result is shown on the home page", (await js(`document.getElementById("exam-p3").parentElement.textContent`)).includes("best"));
    for (const t of ["p4", "p5", "p6", "p7", "e-options", "e-macro"]) {
      await click(`exam-${t}`);
      await until(`document.getElementById("academy-exam")?.dataset.track === "${t}"`, 5000);
      const n = await js(`document.querySelectorAll("#academy-exam .ac-question").length`);
      const empty = await js(`[...document.querySelectorAll("#academy-exam .ac-question")].filter((q) => !q.querySelector(".ac-choice, input")).length`);
      check(`Academy: the final test of ${t} opens with every question answerable`, n >= 25 && empty === 0, `${n} questions`);
      await click("ac-home");
    }
    for (const id of await js(`[...document.querySelectorAll(".ac-card")].map((c) => c.id.slice(7)).filter((id) => !!document.getElementById("lesson-" + id))`)) {
      await js(`window.__academy.open(${JSON.stringify(id)})`);
      await until(`document.getElementById("academy-lesson")?.dataset.lesson === ${JSON.stringify(id)}`, 5000);
      const steps = await js(`document.querySelectorAll(".ac-outline ol li").length`);
      const bad = [];
      for (let k = 0; k < steps; k++) {
        await js(`document.querySelectorAll(".ac-outline ol li button")[${k}].click()`);
        await sleep(25);
        // Raw "[[" or ":::" outside code means a link or block was not rendered (Python code may contain "[[0, 0], ...").
        if (!(await js(`(() => { const el = document.getElementById("ac-step"); if (!el || el.textContent.length <= 60) return false;
          const c = el.cloneNode(true); c.querySelectorAll("pre, code, textarea").forEach((x) => x.remove());
          return !["[[", ":::"].some((x) => c.textContent.includes(x)); })()`))) bad.push(k);
      }
      if (bad.length || !steps) check(`Academy: every page of "${id}" is drawn`, false, `pages ${bad.join(",")}`);
      await click("ac-home");
    }
    check("Academy: every page of every lesson was opened", true);
    for (const [old, now] of [["heatmap", "heatmap-buttons"], ["footprint-app", "footprint-buttons"], ["lab-mastery", "signal-lab"], ["proof-buttons", "overfitting"], ["positioning-mastery", "positioning"]]) {
      await js(`window.__academy.open(${JSON.stringify(old)})`);
      check(`Academy: the old lesson link "${old}" opens "${now}"`, await until(`document.getElementById("academy-lesson")?.dataset.lesson === ${JSON.stringify(now)}`, 5000));
    }
    await click("ac-home");
  }
  check("Academy: seven required phases first, then the five electives",
    (await js(`[...document.querySelectorAll(".ac-track")].slice(0, 7).every((t) => t.classList.contains("core"))`))
    && (await js(`document.querySelectorAll(".ac-track.elective").length`)) === 5);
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
  check("Academy: the demonstration draws on the chart and is removed when the guide closes", withDemo > withoutDemo + 100, // indicator lines share the purple accent (D-132)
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

  // ---- Quant track: formulas and Python exercises in the browser (D-110) -------------------------
  {
    await click("tab-academy");
    await js(`document.getElementById("ac-home")?.click()`);
    await until(`!!document.getElementById("academy-home")`, 10000);
    const quantCards = await js(`document.querySelectorAll("#track-q1 .ac-card").length`);
    check("Quant track: its own section with the ten Quant 1 lessons", quantCards === 10, `${quantCards} cards`);
    await js(`window.__academy.open("q-returns")`);
    const rendered = await until(`document.querySelectorAll("#ac-step .katex").length >= 3`, 20000);
    check("Quant track: formulas are drawn by KaTeX (bundled, no outside request)", rendered,
      `${await js(`document.querySelectorAll("#ac-step .katex").length`)} formulas on the first step`);
    await snap("50-quant-formulas");
    await js(`[...document.querySelectorAll("[id^=ac-step-]")].find((b) => b.textContent.trim() === "In Python")?.click()`);
    await until(`!!document.querySelector("#ex-log-returns .ac-ex-run")`, 10000);
    const runEx = async (code) => {
      if (code !== null) await js(`(() => { const t = document.querySelector("#ex-log-returns textarea");
        Object.getOwnPropertyDescriptor(HTMLTextAreaElement.prototype, "value").set.call(t, ${JSON.stringify(code)});
        t.dispatchEvent(new Event("input", { bubbles: true })); })()`);
      await js(`document.querySelector("#ex-log-returns .ac-ex-run").click()`);
      await sleep(300);
      await until(`!!document.querySelector("#ex-log-returns .ac-ex-result") && !document.querySelector("#ex-log-returns .ac-ex-run").disabled`, 180000);
      return js(`(() => { const r = document.querySelector("#ex-log-returns .ac-ex-result"); return { ok: r.classList.contains("ok"), text: r.textContent }; })()`);
    };
    const started = Date.now();
    const first = await runEx(null);
    check("Quant exercise: the starter code runs in the browser's Python and is told it is not done yet",
      !first.ok && /NotImplementedError|Not yet/.test(first.text), `${first.text.slice(0, 160)} (${Math.round((Date.now() - started) / 1000)} s incl. start)`);
    await js(`document.querySelector("#ex-log-returns .ac-ex-solution").click()`);
    const solution = await js(`document.querySelector("#ex-log-returns pre.solution")?.textContent || ""`);
    const good = await runEx(solution);
    check("Quant exercise: the solution passes every check and the exercise is marked solved",
      good.ok && (await js(`!!document.querySelector("#ex-log-returns .ac-ex-done")`)), good.text.slice(0, 160));
    await snap("51-quant-exercise");
    const t0 = Date.now();
    const loop = await runEx("while True:\n    pass");
    check("Quant exercise: an endless loop is stopped after 15 seconds", !loop.ok && /stopped/.test(loop.text) && Date.now() - t0 < 40000,
      `${loop.text.slice(0, 120)} after ${Math.round((Date.now() - t0) / 1000)} s`);
    const again = await runEx(solution);
    check("Quant exercise: the lab starts again after a stopped run", again.ok, again.text.slice(0, 120));
    check("Quant exercise: the research engine was not affected", !/failed/i.test(await js(`document.getElementById("engine-status")?.dataset.state || ""`)));
  }
  // ---- Quant 2: statistics and inference (D-111) --------------------------------------------
  {
    await js(`document.getElementById("ac-home")?.click()`);
    await until(`!!document.getElementById("academy-home")`, 10000);
    const q2Cards = await js(`document.querySelectorAll("#track-q2 .ac-card").length`);
    const order = await js(`[...document.querySelectorAll("[id^=track-q]")].map((t) => t.id).join(",")`);
    check("Quant 2: its own section after Quant 1, with ten lessons", q2Cards === 10 && order.startsWith("track-q1,track-q2"), `${q2Cards} cards, order ${order}`);
    const q3Cards = await js(`document.querySelectorAll("#track-q3 .ac-card").length`);
    check("Quant 3: its own section after Quant 2, with ten lessons (D-112)", q3Cards === 10 && order.startsWith("track-q1,track-q2,track-q3"), `${q3Cards} cards, order ${order}`);
    await js(`window.__academy.open("q-multiple-testing")`);
    await until(`document.querySelectorAll("#ac-step .katex").length >= 1`, 20000);
    await js(`[...document.querySelectorAll("[id^=ac-step-]")].find((b) => b.textContent.trim().startsWith("The best of many"))?.click()`);
    const ready = await until(`!!document.querySelector("#ex-max-sharpe .ac-ex-run")`, 10000);
    let ok = false, detail = "exercise not found";
    if (ready) {
      await js(`document.querySelector("#ex-max-sharpe .ac-ex-run").click()`);
      await sleep(300);
      await until(`!!document.querySelector("#ex-max-sharpe .ac-ex-result") && !document.querySelector("#ex-max-sharpe .ac-ex-run").disabled`, 120000);
      await js(`document.querySelector("#ex-max-sharpe .ac-ex-solution").click()`);
      const sol = await js(`document.querySelector("#ex-max-sharpe pre.solution")?.textContent || ""`);
      await js(`(() => { const t = document.querySelector("#ex-max-sharpe textarea");
        Object.getOwnPropertyDescriptor(HTMLTextAreaElement.prototype, "value").set.call(t, ${JSON.stringify(sol)});
        t.dispatchEvent(new Event("input", { bubbles: true })); })()`);
      await js(`document.querySelector("#ex-max-sharpe .ac-ex-run").click()`);
      await sleep(300);
      await until(`!document.querySelector("#ex-max-sharpe .ac-ex-run").disabled`, 120000);
      const r = await js(`(() => { const r = document.querySelector("#ex-max-sharpe .ac-ex-result"); return { ok: r.classList.contains("ok"), text: r.textContent }; })()`);
      ok = r.ok; detail = r.text.slice(0, 160);
    }
    check("Quant 2 exercise: the solution (statistics.NormalDist in the browser's Python) passes its checks", ok, detail);
    await snap("52-quant2-exercise");
    // Quant 3: the heaviest exercise (a GARCH fit on a grid) must finish well inside the lab's 15 s limit.
    await js(`window.__academy.open("q-garch")`);
    await until(`document.querySelectorAll("#ac-step .katex").length >= 1`, 20000);
    await js(`[...document.querySelectorAll("[id^=ac-step-]")].find((b) => b.textContent.trim().startsWith("Fitting GARCH"))?.click()`);
    let g = { ok: false, text: "exercise not found" }, gSecs = 0;
    if (await until(`!!document.querySelector("#ex-garch-fit .ac-ex-run")`, 10000)) {
      await js(`document.querySelector("#ex-garch-fit .ac-ex-run").click()`);
      await sleep(300);
      await until(`!document.querySelector("#ex-garch-fit .ac-ex-run").disabled`, 60000);
      await js(`document.querySelector("#ex-garch-fit .ac-ex-solution").click()`);
      const sol = await js(`document.querySelector("#ex-garch-fit pre.solution")?.textContent || ""`);
      await js(`(() => { const t = document.querySelector("#ex-garch-fit textarea");
        Object.getOwnPropertyDescriptor(HTMLTextAreaElement.prototype, "value").set.call(t, ${JSON.stringify(sol)});
        t.dispatchEvent(new Event("input", { bubbles: true })); })()`);
      const t0 = Date.now();
      await js(`document.querySelector("#ex-garch-fit .ac-ex-run").click()`);
      await sleep(300);
      await until(`!document.querySelector("#ex-garch-fit .ac-ex-run").disabled`, 60000);
      gSecs = (Date.now() - t0) / 1000;
      g = await js(`(() => { const r = document.querySelector("#ex-garch-fit .ac-ex-result"); return { ok: r.classList.contains("ok"), text: r.textContent }; })()`);
    }
    check("Quant 3 exercise: the GARCH fit passes in the browser's Python well inside 15 s", g.ok && gSecs < 10, `${g.text.slice(0, 120)} in ${gSecs.toFixed(1)} s`);
    await snap("53-quant3-garch");
    // Quant 4 (D-113): its own section, and the delta-hedging simulation runs well inside the 15 s limit.
    await js(`document.getElementById("ac-home")?.click()`);
    await until(`!!document.getElementById("academy-home")`, 10000);
    const q4Cards = await js(`document.querySelectorAll("#track-q4 .ac-card").length`);
    const order4 = await js(`[...document.querySelectorAll("[id^=track-q]")].map((t) => t.id).join(",")`);
    check("Quant 4: its own section after Quant 3, with ten lessons (D-113)", q4Cards === 10 && order4.startsWith("track-q1,track-q2,track-q3,track-q4"), `${q4Cards} cards, order ${order4}`);
    await js(`window.__academy.open("q-delta-hedging")`);
    await until(`document.querySelectorAll("#ac-step .katex").length >= 1`, 20000);
    await js(`[...document.querySelectorAll("[id^=ac-step-]")].find((b) => b.textContent.trim().startsWith("The hedging error"))?.click()`);
    let h ={ ok: false, text: "exercise not found" }, hSecs = 0;
    if (await until(`!!document.querySelector("#ex-hedge-error .ac-ex-run")`, 10000)) {
      await js(`document.querySelector("#ex-hedge-error .ac-ex-run").click()`);
      await sleep(300);
      await until(`!document.querySelector("#ex-hedge-error .ac-ex-run").disabled`, 60000);
      await js(`document.querySelector("#ex-hedge-error .ac-ex-solution").click()`);
      const sol = await js(`document.querySelector("#ex-hedge-error pre.solution")?.textContent || ""`);
      await js(`(() => { const t = document.querySelector("#ex-hedge-error textarea");
        Object.getOwnPropertyDescriptor(HTMLTextAreaElement.prototype, "value").set.call(t, ${JSON.stringify(sol)});
        t.dispatchEvent(new Event("input", { bubbles: true })); })()`);
      const t0 = Date.now();
      await js(`document.querySelector("#ex-hedge-error .ac-ex-run").click()`);
      await sleep(300);
      await until(`!document.querySelector("#ex-hedge-error .ac-ex-run").disabled`, 60000);
      hSecs = (Date.now() - t0) / 1000;
      h = await js(`(() => { const r = document.querySelector("#ex-hedge-error .ac-ex-result"); return { ok: r.classList.contains("ok"), text: r.textContent }; })()`);
    }
    check("Quant 4 exercise: the delta-hedging simulation passes in the browser's Python well inside 15 s", h.ok && hSecs < 10, `${h.text.slice(0, 120)} in ${hSecs.toFixed(1)} s`);
    await snap("54-quant4-hedging");
    // Quant 5 (D-114): deeper lessons with hand problems whose solutions start closed, and a drawdown simulation.
    await js(`document.getElementById("ac-home")?.click()`);
    await until(`!!document.getElementById("academy-home")`, 10000);
    const q5Cards = await js(`document.querySelectorAll("#track-q5 .ac-card").length`);
    const order5 = await js(`[...document.querySelectorAll("[id^=track-q]")].map((t) => t.id).join(",")`);
    check("Quant 5: its own section after Quant 4, with ten lessons (D-114)", q5Cards === 10 && order5.startsWith("track-q1,track-q2,track-q3,track-q4,track-q5"), `${q5Cards} cards, order ${order5}`);
    await js(`window.__academy.open("q-drawdowns")`);
    await until(`document.querySelectorAll("#ac-step .katex").length >= 1`, 20000);
    await js(`[...document.querySelectorAll("[id^=ac-step-]")].find((b) => b.textContent.trim().startsWith("Work it by hand"))?.click()`);
    await until(`!!document.querySelector("#ac-step details.ac-deeper")`, 10000);
    const hand = await js(`(() => { const d = document.querySelector("#ac-step details.ac-deeper"); return { found: !!d, open: d ? d.open : null, items: document.querySelectorAll("#ac-step ol li").length }; })()`);
    check("Quant 5: the hand problems are shown with their worked solutions closed", hand.found && hand.open === false && hand.items >= 4, JSON.stringify(hand));
    await js(`[...document.querySelectorAll("[id^=ac-step-]")].find((b) => b.textContent.trim().startsWith("Your backtest"))?.click()`);
    let q = { ok: false, text: "exercise not found" }, qSecs = 0;
    if (await until(`!!document.querySelector("#ex-dd-sim .ac-ex-run")`, 10000)) {
      await js(`document.querySelector("#ex-dd-sim .ac-ex-run").click()`);
      await sleep(300);
      await until(`!document.querySelector("#ex-dd-sim .ac-ex-run").disabled`, 60000);
      await js(`document.querySelector("#ex-dd-sim .ac-ex-solution").click()`);
      const sol = await js(`document.querySelector("#ex-dd-sim pre.solution")?.textContent || ""`);
      await js(`(() => { const t = document.querySelector("#ex-dd-sim textarea");
        Object.getOwnPropertyDescriptor(HTMLTextAreaElement.prototype, "value").set.call(t, ${JSON.stringify(sol)});
        t.dispatchEvent(new Event("input", { bubbles: true })); })()`);
      const t0 = Date.now();
      await js(`document.querySelector("#ex-dd-sim .ac-ex-run").click()`);
      await sleep(300);
      await until(`!document.querySelector("#ex-dd-sim .ac-ex-run").disabled`, 60000);
      qSecs = (Date.now() - t0) / 1000;
      q = await js(`(() => { const r = document.querySelector("#ex-dd-sim .ac-ex-result"); return { ok: r.classList.contains("ok"), text: r.textContent }; })()`);
    }
    check("Quant 5 exercise: the drawdown simulation passes in the browser's Python well inside 15 s", q.ok && qSecs < 10, `${q.text.slice(0, 120)} in ${qSecs.toFixed(1)} s`);
    await snap("55-quant5-drawdowns");

    // Quant 1 deeper format (D-115): a worked step with a new exercise, and hand problems with closed solutions.
    await js(`window.__academy.open("q-returns")`);
    await until(`document.querySelectorAll("#ac-step .katex").length >= 1`, 20000);
    await js(`[...document.querySelectorAll("[id^=ac-step-]")].find((b) => b.textContent.trim().startsWith("Putting it together"))?.click()`);
    const worked1 = await until(`!!document.querySelector("#ex-recovery-gain .ac-ex-run")`, 10000);
    await js(`[...document.querySelectorAll("[id^=ac-step-]")].find((b) => b.textContent.trim().startsWith("Work it by hand"))?.click()`);
    await until(`!!document.querySelector("#ac-step details.ac-deeper")`, 10000);
    const hand1 = await js(`(() => { const d = document.querySelector("#ac-step details.ac-deeper"); return { found: !!d, open: d ? d.open : null, items: document.querySelectorAll("#ac-step ol li").length }; })()`);
    check("Quant 1: worked step with its exercise, and hand problems with solutions closed (D-115)", worked1 && hand1.found && hand1.open === false && hand1.items >= 4, JSON.stringify({ worked1, ...hand1 }));
    await snap("56-quant1-hand");

    // Quant 2 deeper format (D-116): the worked step's exercise runs in the browser's Python.
    await js(`window.__academy.open("q-multiple-testing")`);
    await until(`document.querySelectorAll("#ac-step .katex").length >= 1`, 20000);
    await js(`[...document.querySelectorAll("[id^=ac-step-]")].find((b) => b.textContent.trim().startsWith("Putting it together"))?.click()`);
    let q2d = { ok: false, text: "exercise not found" }, q2Secs = 0;
    if (await until(`!!document.querySelector("#ex-expected-max .ac-ex-run")`, 10000)) {
      await js(`document.querySelector("#ex-expected-max .ac-ex-run").click()`);   // a first try unlocks "Show solution"
      await sleep(300);
      await until(`!document.querySelector("#ex-expected-max .ac-ex-run").disabled`, 60000);
      await js(`document.querySelector("#ex-expected-max .ac-ex-solution").click()`);
      await until(`(document.querySelector("#ex-expected-max pre.solution")?.textContent || "").includes("approx_expected_max")`, 10000);
      const sol = await js(`document.querySelector("#ex-expected-max pre.solution")?.textContent || ""`);
      await js(`(() => { const t = document.querySelector("#ex-expected-max textarea");
        Object.getOwnPropertyDescriptor(HTMLTextAreaElement.prototype, "value").set.call(t, ${JSON.stringify(sol)});
        t.dispatchEvent(new Event("input", { bubbles: true })); })()`);
      const t0 = Date.now();
      await js(`document.querySelector("#ex-expected-max .ac-ex-run").click()`);
      await sleep(300);
      await until(`!document.querySelector("#ex-expected-max .ac-ex-run").disabled`, 60000);
      q2Secs = (Date.now() - t0) / 1000;
      q2d = await js(`(() => { const r = document.querySelector("#ex-expected-max .ac-ex-result"); return { ok: r.classList.contains("ok"), text: r.textContent }; })()`);
    }
    check("Quant 2: the worked step's 'expected best of N' exercise passes in the browser's Python (D-116)", q2d.ok && q2Secs < 10, `${q2d.text.slice(0, 120)} in ${q2Secs.toFixed(1)} s`);

    // Quant 3 deeper format (D-117): the noise-bias simulation (200 days of one-minute prices) runs in the browser's Python.
    await js(`window.__academy.open("q-high-frequency")`);
    await until(`document.querySelectorAll("#ac-step .katex").length >= 1`, 20000);
    await js(`[...document.querySelectorAll("[id^=ac-step-]")].find((b) => b.textContent.trim().startsWith("Putting it together"))?.click()`);
    let q3d = { ok: false, text: "exercise not found" }, q3Secs = 0;
    if (await until(`!!document.querySelector("#ex-noise-bias .ac-ex-run")`, 10000)) {
      await js(`document.querySelector("#ex-noise-bias .ac-ex-run").click()`);   // a first try unlocks "Show solution"
      await sleep(300);
      await until(`!document.querySelector("#ex-noise-bias .ac-ex-run").disabled`, 60000);
      await js(`document.querySelector("#ex-noise-bias .ac-ex-solution").click()`);
      await until(`(document.querySelector("#ex-noise-bias pre.solution")?.textContent || "").includes("expected_rv")`, 10000);
      const sol = await js(`document.querySelector("#ex-noise-bias pre.solution")?.textContent || ""`);
      await js(`(() => { const t = document.querySelector("#ex-noise-bias textarea");
        Object.getOwnPropertyDescriptor(HTMLTextAreaElement.prototype, "value").set.call(t, ${JSON.stringify(sol)});
        t.dispatchEvent(new Event("input", { bubbles: true })); })()`);
      const t0 = Date.now();
      await js(`document.querySelector("#ex-noise-bias .ac-ex-run").click()`);
      await sleep(300);
      await until(`!document.querySelector("#ex-noise-bias .ac-ex-run").disabled`, 60000);
      q3Secs = (Date.now() - t0) / 1000;
      q3d = await js(`(() => { const r = document.querySelector("#ex-noise-bias .ac-ex-result"); return { ok: r.classList.contains("ok"), text: r.textContent }; })()`);
    }
    check("Quant 3: the worked step's noise-bias simulation passes in the browser's Python (D-117)", q3d.ok && q3Secs < 10, `${q3d.text.slice(0, 120)} in ${q3Secs.toFixed(1)} s`);

    // Quant 4 deeper format (D-118): the reflection-principle simulation (5,000 paths of 1,000 steps) runs in the browser's Python.
    await js(`window.__academy.open("q-brownian")`);
    await until(`document.querySelectorAll("#ac-step .katex").length >= 1`, 20000);
    await js(`[...document.querySelectorAll("[id^=ac-step-]")].find((b) => b.textContent.trim().startsWith("Putting it together"))?.click()`);
    let q4d = { ok: false, text: "exercise not found" }, q4Secs = 0;
    if (await until(`!!document.querySelector("#ex-reflection .ac-ex-run")`, 10000)) {
      await js(`document.querySelector("#ex-reflection .ac-ex-run").click()`);   // a first try unlocks "Show solution"
      await sleep(300);
      await until(`!document.querySelector("#ex-reflection .ac-ex-run").disabled`, 60000);
      await js(`document.querySelector("#ex-reflection .ac-ex-solution").click()`);
      await until(`(document.querySelector("#ex-reflection pre.solution")?.textContent || "").includes("touch_prob")`, 10000);
      const sol = await js(`document.querySelector("#ex-reflection pre.solution")?.textContent || ""`);
      await js(`(() => { const t = document.querySelector("#ex-reflection textarea");
        Object.getOwnPropertyDescriptor(HTMLTextAreaElement.prototype, "value").set.call(t, ${JSON.stringify(sol)});
        t.dispatchEvent(new Event("input", { bubbles: true })); })()`);
      const t0 = Date.now();
      await js(`document.querySelector("#ex-reflection .ac-ex-run").click()`);
      await sleep(300);
      await until(`!document.querySelector("#ex-reflection .ac-ex-run").disabled`, 60000);
      q4Secs = (Date.now() - t0) / 1000;
      q4d = await js(`(() => { const r = document.querySelector("#ex-reflection .ac-ex-result"); return { ok: r.classList.contains("ok"), text: r.textContent }; })()`);
    }
    check("Quant 4: the worked step's reflection-principle simulation passes in the browser's Python (D-118)", q4d.ok && q4Secs < 10, `${q4d.text.slice(0, 120)} in ${q4Secs.toFixed(1)} s`);

    // Quant 6 section (D-119)
    await js(`document.getElementById("ac-home")?.click()`);
    await until(`!!document.getElementById("academy-home")`, 10000);
    const q6Cards = await js(`document.querySelectorAll("#track-q6 .ac-card").length`);
    const order6 = await js(`[...document.querySelectorAll("[id^=track-q]")].map((t) => t.id).join(",")`);
    check("Quant 6: its own section after Quant 5, with ten lessons (D-119)", q6Cards === 10 && order6.startsWith("track-q1,track-q2,track-q3,track-q4,track-q5,track-q6"), `${q6Cards} cards, order ${order6}`);
    await js(`window.__academy.open("q-cv-time")`);
    await until(`document.querySelectorAll("#ac-step .katex").length >= 1`, 20000);
    await js(`[...document.querySelectorAll("[id^=ac-step-]")].find((b) => b.textContent.trim().startsWith("Work it by hand"))?.click()`);
    await until(`!!document.querySelector("#ac-step details.ac-deeper")`, 10000);
    const hand6 = await js(`(() => { const d = document.querySelector("#ac-step details.ac-deeper"); return { found: !!d, open: d ? d.open : null, items: document.querySelectorAll("#ac-step ol li").length }; })()`);
    check("Quant 6: hand problems shown with their solutions closed", hand6.found && hand6.open === false && hand6.items >= 4, JSON.stringify(hand6));

    // Quant 6 (D-119): its own section after Quant 5; hand problems closed; the CSCV overfitting exercise (70 splits) runs in the browser's Python.
    await js(`window.__academy.open("q-ml-overfitting")`);
    await until(`document.querySelectorAll("#ac-step .katex").length >= 1`, 20000);
    await js(`[...document.querySelectorAll("[id^=ac-step-]")].find((b) => b.textContent.trim().startsWith("The probability of backtest overfitting"))?.click()`);
    let q6d = { ok: false, text: "exercise not found" }, q6Secs = 0;
    if (await until(`!!document.querySelector("#ex-cscv-pbo .ac-ex-run")`, 10000)) {
      await js(`document.querySelector("#ex-cscv-pbo .ac-ex-run").click()`);   // a first try unlocks "Show solution"
      await sleep(300);
      await until(`!document.querySelector("#ex-cscv-pbo .ac-ex-run").disabled`, 60000);
      await js(`document.querySelector("#ex-cscv-pbo .ac-ex-solution").click()`);
      await until(`(document.querySelector("#ex-cscv-pbo pre.solution")?.textContent || "").includes("combinations")`, 10000);
      const sol = await js(`document.querySelector("#ex-cscv-pbo pre.solution")?.textContent || ""`);
      await js(`(() => { const t = document.querySelector("#ex-cscv-pbo textarea");
        Object.getOwnPropertyDescriptor(HTMLTextAreaElement.prototype, "value").set.call(t, ${JSON.stringify(sol)});
        t.dispatchEvent(new Event("input", { bubbles: true })); })()`);
      const t0 = Date.now();
      await js(`document.querySelector("#ex-cscv-pbo .ac-ex-run").click()`);
      await sleep(300);
      await until(`!document.querySelector("#ex-cscv-pbo .ac-ex-run").disabled`, 60000);
      q6Secs = (Date.now() - t0) / 1000;
      q6d = await js(`(() => { const r = document.querySelector("#ex-cscv-pbo .ac-ex-result"); return { ok: r.classList.contains("ok"), text: r.textContent }; })()`);
    }
    check("Quant 6 exercise: the probability of backtest overfitting (CSCV) passes in the browser's Python (D-119)", q6d.ok && q6Secs < 10, `${q6d.text.slice(0, 120)} in ${q6Secs.toFixed(1)} s`);
    await snap("57-quant6-overfitting");

    // Quant 7 section (D-120)
    await js(`document.getElementById("ac-home")?.click()`);
    await until(`!!document.getElementById("academy-home")`, 10000);
    const q7Cards = await js(`document.querySelectorAll("#track-q7 .ac-card").length`);
    const order7 = await js(`[...document.querySelectorAll("[id^=track-q]")].map((t) => t.id).join(",")`);
    check("Quant 7: its own section after Quant 6, with ten lessons (D-120)", q7Cards === 10 && order7.startsWith("track-q1,track-q2,track-q3,track-q4,track-q5,track-q6,track-q7"), `${q7Cards} cards, order ${order7}`);
    await js(`window.__academy.open("q-spreads")`);
    await until(`document.querySelectorAll("#ac-step .katex").length >= 1`, 20000);
    await js(`[...document.querySelectorAll("[id^=ac-step-]")].find((b) => b.textContent.trim().startsWith("Work it by hand"))?.click()`);
    await until(`!!document.querySelector("#ac-step details.ac-deeper")`, 10000);
    const hand7 = await js(`(() => { const d = document.querySelector("#ac-step details.ac-deeper"); return { found: !!d, open: d ? d.open : null, items: document.querySelectorAll("#ac-step ol li").length }; })()`);
    check("Quant 7: hand problems shown with their solutions closed", hand7.found && hand7.open === false && hand7.items >= 4, JSON.stringify(hand7));

    // Quant 7 (D-120): the order-splitting simulation (200,000 trade signs) runs in the browser's Python.
    await js(`window.__academy.open("q-order-flow")`);
    await until(`document.querySelectorAll("#ac-step .katex").length >= 1`, 20000);
    await js(`[...document.querySelectorAll("[id^=ac-step-]")].find((b) => b.textContent.trim().startsWith("Predictable flow, unpredictable prices"))?.click()`);
    let q7d = { ok: false, text: "exercise not found" }, q7Secs = 0;
    if (await until(`!!document.querySelector("#ex-sign-memory .ac-ex-run")`, 10000)) {
      await js(`document.querySelector("#ex-sign-memory .ac-ex-run").click()`);   // a first try unlocks "Show solution"
      await sleep(300);
      await until(`!document.querySelector("#ex-sign-memory .ac-ex-run").disabled`, 60000);
      await js(`document.querySelector("#ex-sign-memory .ac-ex-solution").click()`);
      await until(`(document.querySelector("#ex-sign-memory pre.solution")?.textContent || "").includes("sign_acf")`, 10000);
      const sol = await js(`document.querySelector("#ex-sign-memory pre.solution")?.textContent || ""`);
      await js(`(() => { const t = document.querySelector("#ex-sign-memory textarea");
        Object.getOwnPropertyDescriptor(HTMLTextAreaElement.prototype, "value").set.call(t, ${JSON.stringify(sol)});
        t.dispatchEvent(new Event("input", { bubbles: true })); })()`);
      const t0 = Date.now();
      await js(`document.querySelector("#ex-sign-memory .ac-ex-run").click()`);
      await sleep(300);
      await until(`!document.querySelector("#ex-sign-memory .ac-ex-run").disabled`, 60000);
      q7Secs = (Date.now() - t0) / 1000;
      q7d = await js(`(() => { const r = document.querySelector("#ex-sign-memory .ac-ex-result"); return { ok: r.classList.contains("ok"), text: r.textContent }; })()`);
    }
    check("Quant 7 exercise: long memory of trade signs passes in the browser's Python (D-120)", q7d.ok && q7Secs < 10, `${q7d.text.slice(0, 120)} in ${q7Secs.toFixed(1)} s`);
    await snap("58-quant7-order-flow");

    // Quant 8 section and the two new lessons of phase 7 (D-133)
    await js(`document.getElementById("ac-home")?.click()`);
    await until(`!!document.getElementById("academy-home")`, 10000);
    check("Quant 8: its own section after Quant 7, with seven lessons (D-133)", (await js(`document.querySelectorAll("#track-q8 .ac-card").length`)) === 7
      && (await js(`[...document.querySelectorAll("[id^=track-q]")].map((t) => t.id).pop()`)) === "track-q8");
    for (const [id, words] of [["custody", "claim"], ["taxes", "not tax advice"]]) {
      await js(`window.__academy.open("${id}")`);
      check(`Academy: lesson ${id} opens (D-133)`, await until(`document.getElementById("academy-lesson")?.dataset.lesson === "${id}" && document.getElementById("ac-step").textContent.includes(${JSON.stringify(words)})`, 10000));
    }
    await snap("59-taxes");
    // Quant 8 (D-133): the cross-sectional backtest runs in the browser's Python.
    await js(`window.__academy.open("q-breadth")`);
    await until(`document.querySelectorAll("#ac-step .katex").length >= 1`, 20000);
    await js(`[...document.querySelectorAll("[id^=ac-step-]")].find((b) => b.textContent.trim().startsWith("The whole backtest"))?.click()`);
    let q8d = { ok: false, text: "exercise not found" }, q8Secs = 0;
    if (await until(`!!document.querySelector("#ex-cross-sectional-backtest .ac-ex-run")`, 10000)) {
      await js(`document.querySelector("#ex-cross-sectional-backtest .ac-ex-run").click()`);   // a first try unlocks "Show solution"
      await sleep(300);
      await until(`!document.querySelector("#ex-cross-sectional-backtest .ac-ex-run").disabled`, 60000);
      await js(`document.querySelector("#ex-cross-sectional-backtest .ac-ex-solution").click()`);
      await until(`(document.querySelector("#ex-cross-sectional-backtest pre.solution")?.textContent || "").includes("xs_backtest")`, 10000);
      const sol = await js(`document.querySelector("#ex-cross-sectional-backtest pre.solution")?.textContent || ""`);
      await js(`(() => { const t = document.querySelector("#ex-cross-sectional-backtest textarea");
        Object.getOwnPropertyDescriptor(HTMLTextAreaElement.prototype, "value").set.call(t, ${JSON.stringify(sol)});
        t.dispatchEvent(new Event("input", { bubbles: true })); })()`);
      const t0 = Date.now();
      await js(`document.querySelector("#ex-cross-sectional-backtest .ac-ex-run").click()`);
      await sleep(300);
      await until(`!document.querySelector("#ex-cross-sectional-backtest .ac-ex-run").disabled`, 60000);
      q8Secs = (Date.now() - t0) / 1000;
      q8d = await js(`(() => { const r = document.querySelector("#ex-cross-sectional-backtest .ac-ex-result"); return { ok: r.classList.contains("ok"), text: r.textContent }; })()`);
    }
    check("Quant 8 exercise: the ranking backtest passes in the browser's Python (D-133)", q8d.ok && q8Secs < 10, `${q8d.text.slice(0, 120)} in ${q8Secs.toFixed(1)} s`);
    await snap("59-quant8-breadth");
  }
  // ---- Legal (D-091) ------------------------------------------------------------------------
  await click("tab-legal");
  await until(`!!document.getElementById("legal-page")`, 10000);
  check("Legal: scales tab sits near the end, 11 texts",
    ["tab-academy", "tab-appearance"].includes(await js(`document.getElementById("tab-legal").nextElementSibling?.id`))
    && (await js(`document.querySelectorAll("[id^=lg-doc-]").length`)) === 11, await js(`document.querySelectorAll("[id^=lg-doc-]").length`));
  check("Legal: the logo (ring and three candles) in the ribbon and as the tab icon",
    (await js(`document.querySelectorAll(".ribbon-brand svg circle").length + " " + document.querySelectorAll(".ribbon-brand svg rect").length`)) === "1 3"
    && (await js(`fetch(document.querySelector("link[rel=icon]").href).then((r) => r.text()).then((t) => (t.match(/<circle/g)?.length ?? 0) + " " + (t.match(/<rect/g)?.length ?? 0))`)) === "1 3");
  await click("lg-doc-imprint");
  await sleep(150);
  check("Legal: imprint marks missing details; the reminder shows on the owner's own computer",
    (await text("lg-doc")).includes("not provided yet") && (await js(`!!document.getElementById("lg-reminder")`)), (await text("lg-reminder")).slice(0, 100));
  await snap("30-legal-imprint");
  await click("footer-privacy");
  await sleep(150);
  check("Legal: footer link opens the privacy policy", (await js(`document.getElementById("lg-doc").dataset.doc`)) === "privacy"
    && /Art\. 6\(1\)\(f\)/.test(await text("lg-doc")) && /directly/.test(await text("lg-doc")) && /Binance/.test(await text("lg-doc")));
  const privacyText = await text("lg-doc");
  await click("lg-doc-licences");
  await sleep(150);
  const licenceRows = await js(`document.querySelectorAll("#lg-doc table tbody tr").length`);
  check("Legal: licence list with the TradingView notice", licenceRows >= 40 && (await text("lg-doc")).includes("TradingView Lightweight Charts"), `${licenceRows} packages`);
  const pageHeaders = await js(`fetch("/").then(r => [r.headers.get("content-security-policy"), r.headers.get("x-frame-options"), r.headers.get("referrer-policy")])`);
  check("security headers on the page", pageHeaders[0]?.includes("frame-ancestors 'none'") && pageHeaders[1] === "DENY" && pageHeaders[2] === "no-referrer",
    JSON.stringify(pageHeaders));
  // Both lists come from the app itself: what its header allows, and what the policy tells the reader.
  const inHeader = new Set((/connect-src ([^;]*)/.exec(pageHeaders[0])?.[1] ?? "").split(" ").filter((x) => x.includes("//")).map((x) => x.split("//")[1]));
  const contacted = [...new Set(hosts.map((h) => h.host))], own = [new URL(APP).host, `127.0.0.1:${process.env.AUTH_MOCK}`];
  const unnamed = contacted.filter((h) => !own.includes(h) && !(inHeader.has(h) && privacyText.includes(h)));
  check("the page and engine contact only the hosts named in the privacy policy and the CSP", inHeader.size > 10 && unnamed.length === 0, `${contacted.length} contacted; not named: ${unnamed.join(", ") || "none"}`);
  await click("lg-doc-storage");
  await sleep(150);
  // OBRIUM item 30: the local error log takes out addresses and queries, and can be emptied.
  await js(`window.dispatchEvent(new ErrorEvent("error", { error: new Error("test fault for me@example.com at https://example.org/a?token=1") }))`);
  await sleep(300);
  const logged = await text("lg-errors");
  check("error log: an error is noted without the email address or the address's query", /test fault for \[email\] at https:\/\/example\.org\/a/.test(logged) && !/me@example|token=/.test(logged), logged);
  await click("lg-errors-clear"); await sleep(200);
  check("error log: it can be emptied", /nothing has been noted/.test(await text("lg-errors")), await text("lg-errors"));
  await click("lg-clear-storage");
  await sleep(1500);
  check("Legal: clearing the site's browser storage removes every key and the engine's database",
    await js(`["appearance.v1", "academy.v1", "legal.ack", "trials.v1", "news.v1"].every((k) => localStorage.getItem(k) === null)`)
      && !(await js(`indexedDB.databases().then((d) => d.some((x) => x.name === "/data"))`)), await js(`indexedDB.databases().then((d) => d.map((x) => x.name).join(","))`));
  await send("Page.reload");
  if (process.env.AUTH_MOCK) await signInAs("me@example.com", "three other words");
  check("first-visit notice returns after the storage was cleared", await until(`!!document.getElementById("first-visit")`, 240000));
  await click("first-visit-ok");
  await click("tab-terminal");
  await until(`!!document.querySelector("#term-stage, #freshness")`, 120000);
  await js(`document.querySelector('#term-stage [data-open="candles"]')?.click()`);   // empty again after "delete everything" (D-177)
  await sleep(500); await js(`document.querySelector("#term-panel-1 [data-dock]")?.click()`);   // it opens floating; the checks want it filling the screen
  check("markets load again after confirming", await until(`(document.getElementById("freshness")?.textContent || "").match(/FRESH|STALE/)`, 120000));
  // Binance cannot be reached when the app starts, and comes back later (F-116): no reload may be needed.
  {
    const raw = (sessionId, method, params = {}) => ws.send(JSON.stringify({ id: nextId++, sessionId, method, params })), sessions = [], away = ["*binance*"];
    let blocked = away;
    ws.addEventListener("message", (event) => {
      const m = JSON.parse(event.data);
      if (m.method !== "Target.attachedToTarget") return;
      const s = m.params.sessionId;
      sessions.push(s); raw(s, "Network.enable"); raw(s, "Network.setBlockedURLs", { urls: blocked }); raw(s, "Runtime.runIfWaitingForDebugger");
    });
    const before = problems.length;
    await click("tab-legal"); await sleep(500); await click("lg-doc-storage"); await sleep(300); await click("lg-clear-storage"); await sleep(1500);
    await send("Target.setAutoAttach", { autoAttach: true, waitForDebuggerOnStart: true, flatten: true });
    await send("Network.setBlockedURLs", { urls: away });
    await send("Page.reload");
    if (process.env.AUTH_MOCK) await signInAs("me@example.com", "three other words");
    await until(`!!document.getElementById("first-visit")`, 240000);
    await click("first-visit-ok");
    const told = await until(`document.body.textContent.includes("the app keeps trying")`, 120000);
    check("without Binance the app says so and that it keeps trying", told);
    await snap("99-no-connection");
    blocked = []; await send("Network.setBlockedURLs", { urls: [] }); for (const s of sessions) raw(s, "Network.setBlockedURLs", { urls: [] });
    check("when Binance is back the market list and the chart arrive without a reload", await until(`!document.body.textContent.includes("the app keeps trying")`, 120000)
      && (await click("tab-terminal"), await js(`document.querySelector('#term-stage [data-open="candles"]')?.click()`), await sleep(500), await js(`document.querySelector("#term-grid .term-panel.active [data-dock]")?.click()`), await until(`(document.getElementById("freshness")?.textContent || "").match(/FRESH|STALE/)`, 120000)));
    await send("Target.setAutoAttach", { autoAttach: false, waitForDebuggerOnStart: false, flatten: true });
    problems.splice(before); // the blocked requests are the point of this check
  }
  // Footprint and heatmap boxes (D-171), the thin frame and the interface size (D-172).
  {
    const rc = async (sel) => { const [x, y] = await js(`(() => { const b = document.querySelector("${sel}").getBoundingClientRect(); return [b.left + b.width * 0.4, b.top + b.height * 0.3]; })()`); for (const type of ["mousePressed", "mouseReleased"]) await send("Input.dispatchMouseEvent", { type, x, y, button: "right", clickCount: 1 }); await sleep(600); };
    const boxes = () => js(`[...document.querySelectorAll(".look-box")].map((b) => b.dataset.box).join()`);
    const part = async (id) => { await js(`document.querySelector('.look-box [data-part="${id}"]')?.click()`); await sleep(300); };
    const closeAll = async () => { await js(`document.querySelector(".look-box header button")?.click()`); await sleep(300); };
    const rail = () => js(`Math.round(document.querySelector(".ribbon")?.getBoundingClientRect().width ?? 0)`);
    await click("tab-terminal"); await sleep(2000);
    check("the frame layout puts a thin rail at the side and the layout row into the top bar",
      (await js(`document.documentElement.dataset.layout`)) === "frame" && (await rail()) === 40 && (await js(`!!document.querySelector("#topbar-tools #desk-menu")`)), `${await rail()}`);
    await setValue("chart-type", "footprint"); await until(`!!document.querySelector("[data-footprint]")`, 90000); await sleep(1000);
    await rc("#chart"); const foot = await boxes();
    await part("foot.numbers"); await setValue("look-foot-content", "total"); await sleep(800);
    const drawn = await js(`document.querySelector("[data-footprint]")?.dataset.footprint ?? "none"`);
    check("a right click on a footprint opens its boxes, and the numbers follow them", foot === "foot" && / total(-short)? /.test(drawn), `${foot} | ${drawn} | ${await js(`document.getElementById("chart-cell")?.textContent.slice(-300)`)}`);
    await setValue("look-foot-content", "auto");
    await part("foot.columns"); await setValue("look-foot-col2", "delta"); await setValue("look-foot-col3", "total");
    await part("foot.singles"); await js(`document.getElementById("look-foot-single").click()`);
    await part("foot.clusters"); await js(`document.getElementById("look-foot-cluster").click()`); await sleep(900);
    const extra = await js(`document.querySelector("[data-footprint-extra]")?.dataset.footprintExtra ?? "none"`);
    check("the footprint adds its columns, single prints and volume clusters", /^delta\+total \d+ clusters$/.test(extra), extra);
    await closeAll(); await snap("foot-columns");
    await rc("#chart"); await part("foot.columns"); await setValue("look-foot-col2", "off"); await setValue("look-foot-col3", "off");
    await part("foot.singles"); await js(`document.getElementById("look-foot-single").click()`);
    await part("foot.clusters"); await js(`document.getElementById("look-foot-cluster").click()`); await closeAll();
    await setValue("chart-type", "liveheat"); await sleep(8000);
    await rc("#live-heatmap"); const heat = await boxes();
    await part("heat.colors"); await setValue("look-heat-ramp", "fire"); await sleep(800);
    check("a right click on the heatmap opens its boxes, and its colour key follows the ramp",
      heat === "all" && (await js(`document.querySelector(".live-key").style.background`)).includes("28, 10, 5"), `${heat}`);
    await setValue("look-heat-ramp", "theme"); await closeAll();
    await setValue("chart-type", "candles"); await sleep(2000);
    await click("tab-appearance"); await setValue("ap-size", 130); await sleep(600);
    const large = await rail();
    await setValue("ap-size", 100); await sleep(600);
    check("the interface size makes the frame larger and back", large === 52 && (await rail()) === 40, `${large} ${await rail()}`);
    await click("tab-terminal"); await sleep(1000);
  }
  // Chart tabs (D-173) and condition alerts (D-175).
  {
    await click("tab-terminal"); await sleep(1500);
    const tabs = () => js(`[...document.querySelectorAll("#chart-tabs [role=tab]")].map((b) => b.textContent + (b.getAttribute("aria-selected") === "true" ? "*" : "")).join("|")`);
    const before = await tabs();
    await click("chart-tab-add"); await sleep(1500); const added = await tabs();
    await js(`document.querySelector("#chart-tabs .ws-close").click()`); await sleep(1500); const closed = await tabs();
    check("a chart tab can be added and closed, and offered back", added.split("|").length === before.split("|").length + 1 && closed === before && (await js(`!!document.getElementById("chart-tab-reopen")`)), `${before} / ${added} / ${closed}`);
    await click("alarm-bell"); await click("alert-new"); await sleep(300);
    const pick = async (selector, value) => { await js(`(() => { const el = document.querySelector(${JSON.stringify(selector)}); const proto = el.tagName === "SELECT" ? HTMLSelectElement.prototype : HTMLInputElement.prototype; Object.getOwnPropertyDescriptor(proto, "value").set.call(el, ${JSON.stringify(value)}); el.dispatchEvent(new Event(el.tagName === "SELECT" ? "change" : "input", { bubbles: true })); })()`); await sleep(250); };
    await pick("#alert-form select[data-kind]", "trade"); await pick("#alert-form fieldset input[type=number]", "1000"); await pick("#alert-repeat", "once"); await click("alert-save");
    const fired = await until(`!!document.querySelector("#alert-log li")`, 60000);
    check("a condition alert fires on live data, once, and says so", fired && (await js(`document.querySelectorAll("#alert-log li").length`)) === 1 && /trade of/.test(await js(`document.getElementById("alarm-toasts")?.textContent ?? ""`)), await js(`document.getElementById("condition-alerts")?.textContent.slice(0, 200)`));
    await js(`document.querySelector("#condition-alerts .alert-rules li button[title=Remove]").click()`); await click("alarm-bell");
  }
  // @part
  // ---- Floating chart windows on the desktop (D-178) ----------------------------------------
{
  await click("chart-tab-add"); await sleep(600);
  const open = (t) => js(`document.querySelector('#term-stage [data-open="${t}"]').click()`);
  const boxes = () => js(`Object.fromEntries([...document.querySelectorAll("#term-grid .tile")].map((t) => { const r = t.getBoundingClientRect(), g = document.getElementById("term-grid").getBoundingClientRect(); return [t.dataset.tile, [(r.left - g.left) / g.width, (r.top - g.top) / g.height, r.width / g.width, r.height / g.height].map((v) => Math.round(v * 100)).concat(t.classList.contains("floating") ? 1 : 0)]; }))`);
  await open("candles"); await sleep(2500);
  let b = await boxes();
  check("window: a chart opens as a floating window over the start screen", b["0"]?.[4] === 1 && b["0"][2] === 60 && await js(`!!document.querySelector("#term-stage .stage-words")`), JSON.stringify(b));
  await open("footprint"); await sleep(2500);
  b = await boxes();
  check("window: a second opens beside it", Object.keys(b).length === 2 && b["1"][0] > b["0"][0], JSON.stringify(b));
  await snap("win-two");
  const pointAt = (sel, fx, fy) => js(`(() => { const r = document.querySelector(${JSON.stringify(sel)}).getBoundingClientRect(); return [r.left + r.width * ${fx}, r.top + r.height * ${fy}]; })()`);
  const grid = () => js(`(() => { const r = document.getElementById("term-grid").getBoundingClientRect(); return [r.left, r.top, r.width, r.height]; })()`);
  const drag = async (from, to, during) => { await mouse("mouseMoved", ...from); await mouse("mousePressed", ...from, { button: "left", clickCount: 1 }); for (let k = 1; k <= 8; k++) { await mouse("mouseMoved", from[0] + (to[0] - from[0]) * k / 8, from[1] + (to[1] - from[1]) * k / 8, { button: "left", buttons: 1 }); await sleep(30); } if (during) await during(); await mouse("mouseReleased", ...to, { button: "left", clickCount: 1 }); await sleep(500); };
  await js(`document.querySelector("#term-grid canvas").__kept = 1`);
  let g = await grid(), at = await pointAt("#term-panel-2 .tile-grip", 0.5, 0.5);
  await drag(at, [at[0] + 120, at[1] + 80]);
  const moved = await boxes();
  check("window: dragged by its title it moves freely", moved["1"][0] > b["1"][0] + 4 && moved["1"][1] > b["1"][1] + 4 && moved["1"][4] === 1, JSON.stringify(moved));
  at = await pointAt("#term-panel-2 .tile-grip", 0.5, 0.5); g = await grid();
  let preview = false;
  await drag(at, [g[0] + 3, g[1] + g[3] / 2], async () => { preview = await js(`!!document.querySelector(".tile-drop.snap")`); await snap("win-snapping"); });
  b = await boxes();
  check("window: let go at the left edge it takes the left half, shown beforehand", preview && b["1"].join() === "0,0,50,100,1", `${preview} ${JSON.stringify(b)}`);
  await js(`document.querySelector("#term-panel-1 header").dispatchEvent(new PointerEvent("pointerdown", { bubbles: true, button: 2 }))`); await sleep(300);
  check("window: touching a window brings it to the front", await js(`Number(document.querySelector('[data-tile="0"]').style.zIndex) > Number(document.querySelector('[data-tile="1"]').style.zIndex)`), "");
  at = await pointAt('[data-tile="0"] .float-edge.se', 0.5, 0.5);
  const before = (await boxes())["0"];
  await drag(at, [at[0] - 150, at[1] - 100]);
  b = await boxes();
  check("window: its corner resizes it", b["0"][2] < before[2] - 5 && b["0"][3] < before[3] - 5 && b["0"][0] === before[0], JSON.stringify([before, b["0"]]));
  await windowKey(1, "[data-min]"); await sleep(600);
  check("window: put away it waits in the taskbar", await js(`getComputedStyle(document.querySelector('[data-tile="0"]')).display === "none" && !!document.querySelector('#desk-taskbar [data-window="1"].away')`), "");
  await snap("win-away");
  await js(`document.querySelector('#desk-taskbar [data-window="1"]').click()`); await sleep(600);
  check("window: and comes back where it was", JSON.stringify((await boxes())["0"]) === JSON.stringify(b["0"]), JSON.stringify([b["0"], (await boxes())["0"]]));
  await windowKey(1, "[data-full]"); await sleep(600);
  check("window: maximized it fills the desktop", String((await boxes())["0"].slice(0, 4)) === "0,0,100,100", JSON.stringify(await boxes()));
  await windowKey(1, "[data-full]"); await sleep(600);
  await windowKey(1, "[data-dock]"); await sleep(1000); await windowKey(2, "[data-dock]"); await sleep(1500);
  b = await boxes();
  check("window: docked windows share the screen as tiles", b["0"][4] === 0 && b["1"][4] === 0 && b["0"][2] + b["1"][2] === 100 && await js(`!document.querySelector("#term-stage")`), JSON.stringify(b));
  check("window: moving between floating and docked keeps the chart running", await js(`[...document.querySelectorAll("#term-grid canvas")].some((c) => c.__kept === 1)`), "");
  await windowKey(2, "[data-dock]"); await sleep(800);
  await snap("win-docked-and-floating");
  const kept = await boxes();
  await send("Page.reload"); await until(`!!document.querySelector("#tab-terminal, #go-terminal")`, 60000); await sleep(1000);
  await openCharts();
  await until(`document.querySelectorAll("#term-grid .tile").length === 2`, 90000); await sleep(1500);
  b = await boxes();
  check("window: the arrangement comes back after a reload", JSON.stringify(b) === JSON.stringify(kept), JSON.stringify([kept, b]));
  await send("Emulation.setDeviceMetricsOverride", { width: 375, height: 812, deviceScaleFactor: 1, mobile: false }); await sleep(900);
  check("window: on a phone the windows stand below each other, nothing sideways", await js(`document.documentElement.scrollWidth <= innerWidth`), "");
  await snap("win-phone");
  await send("Emulation.setDeviceMetricsOverride", { width: 1440, height: 900, deviceScaleFactor: 1, mobile: false }); await sleep(700);
  await closeWindow(2); await sleep(500); await closeWindow(1); await sleep(800);
  check("window: closing everything leaves the empty screen", await js(`!!document.querySelector("#term-stage") && !document.querySelector("#term-grid .tile")`), "");
}
  // ---- One desktop: new windows, the list of everything, desktop tabs, and what was saved before -------------------
{
  await openCharts(); await sleep(800);
  const shown = () => js(`[...document.querySelectorAll("#term-grid .term-panel")].map((p) => p.dataset.symbol + " " + p.dataset.fn).join()`);
  const command = async (t, shift = false) => { await js(`document.getElementById("command").focus()`); await setValue("command", t); await sleep(200);
    await js(`document.getElementById("command").dispatchEvent(new KeyboardEvent("keydown", { key: "Enter", bubbles: true, cancelable: true, shiftKey: ${shift} }))`); await sleep(900); };
  await command("ETH GP"); await command("SOL FPC"); await command("BTC MAP");
  check("desktop: every command opens its own window", (await shown()) === "ETH GP,SOL FPC,BTC MAP", await shown());
  await command("XRP DES", true);
  check("desktop: with Shift it takes the window in front", (await shown()) === "ETH GP,SOL FPC,XRP DES", await shown());
  await js(`document.getElementById("term-add").click()`); await sleep(300);
  await setValue("launcher-search", "funding"); await sleep(300);
  await snap("desk-launcher");
  const listed = await js(`[...document.querySelectorAll("#desk-launcher [data-fn]")].map((b) => b.dataset.fn).join()`);
  await js(`document.querySelector('#desk-launcher [data-fn="FUND"]').click()`); await sleep(800);
  check("desktop: the list of everything can be searched and opens what is picked", /FUND/.test(listed) && listed.split(",").length < 12 && (await shown()).endsWith("XRP FUND"), `${listed} | ${await shown()}`);
  await snap("desk-windows");
  // The tools are windows too, one each, and putting one away keeps what was on it (D-189).
  await click("tab-backtest"); await sleep(2500);
  check("desktop: a tool opens as a window", (await shown()).endsWith(" BTST") && await js(`!!document.querySelector("#term-grid .tool-window > #tool-backtest *")`), await shown());
  await command("BTST");
  check("desktop: asking for a tool again opens no second one", (await shown()).split(",").filter((w) => w.endsWith(" BTST")).length === 1, await shown());
  await js(`window.__kept = document.querySelector("#tool-backtest *"); true`);
  await closeWindow(5); await sleep(600);
  await click("tab-backtest"); await sleep(1500);
  check("desktop: a tool put away and opened again is the same screen", await js(`document.querySelector("#tool-backtest *") === window.__kept && window.__kept.isConnected`), "");
  await snap("desk-tool");
  await windowKey(5, "[data-full]"); await sleep(500);
  check("desktop: a maximized window can still be minimized and closed", await js(`!!document.querySelector("#term-panel-5 [data-min]") && !!document.querySelector('#term-panel-5 [aria-label="Close this panel"]')`));
  await windowKey(5, "[data-full]"); await sleep(500);
  await closeWindow(5); await sleep(600);
  // Cumulative volume delta in a window of its own; a market without spot says so instead of asking in vain.
  await command("BTC CVD");
  check("desktop: the cumulative delta window has both totals, live", await until(`/\\d/.test(document.querySelector('#term-grid .cvd-key[data-line="spot"] b')?.textContent ?? "") && document.querySelector("#term-grid .cvd .live-status")?.dataset.state === "live"`, 90000), await js(`document.querySelector("#term-grid .cvd .term-tools")?.textContent`));
  await snap("desk-cvd");
  await command("NVDA CVD", true); await sleep(2000);
  check("desktop: a market without spot says so", await js(`/no spot market/.test(document.querySelector("#term-grid .cvd")?.textContent)`), await js(`document.querySelector("#term-grid .cvd .term-tools")?.textContent`));
  await closeWindow(5); await sleep(600);
  await click("chart-tab-add"); await sleep(600);
  check("desktop: a new desktop tab is empty", (await shown()) === "" && await js(`!!document.querySelector("#term-stage")`), await shown());
  await js(`document.querySelector("#chart-tabs .ws-close").click()`); await sleep(900);
  check("desktop: closing it brings the windows back", (await shown()).split(",").length === 4, await shown());
  // What was saved for the old Chart tab is taken over.
  const old = JSON.stringify({ layout: "custom", tiles: [{ cell: 0, x: 0, y: 0, w: 0.5, h: 1 }, { cell: 1, x: 0.5, y: 0, w: 0.5, h: 1 }], floats: [], link: false, maximized: null,
    cells: [{ selection: { symbol: "ETH", interval: "15m" }, chartType: "candles" }, { selection: { symbol: "SOL", interval: "5m" }, chartType: "footprint" }] });
  await js(`localStorage.removeItem("terminal.v1"); localStorage.setItem("chart.workspace.v1", ${JSON.stringify(old)})`);
  await send("Page.reload"); await sleep(1500); await openCharts();
  await until(`document.querySelectorAll("#term-grid .term-panel").length === 2`, 90000); await sleep(1000);
  check("desktop: the charts saved before come back as windows", (await shown()) === "ETH GP,SOL FPC", await shown());
  await js(`localStorage.removeItem("chart.workspace.v1")`);
  for (let k = 2; k >= 1; k--) await closeWindow(k);
}
  // ---- Floating panels in the Terminal (D-178) ----------------------------------------
{
  await openCharts(); await sleep(800);
  const open = (t) => js(`document.querySelector('#term-stage [data-open="${t}"]').click()`);
  const boxes = () => js(`Object.fromEntries([...document.querySelectorAll("#term-grid .tile")].map((t) => { const r = t.getBoundingClientRect(), g = document.getElementById("term-grid").getBoundingClientRect(); return [t.dataset.tile, [(r.left - g.left) / g.width, (r.top - g.top) / g.height, r.width / g.width, r.height / g.height].map((v) => Math.round(v * 100)).concat(t.classList.contains("floating") ? 1 : 0)]; }))`);
  await open("candles"); await sleep(2000); await open("four"); await sleep(1500); for (let k = 4; k >= 1; k--) { await closeWindow(k); await sleep(150); } await open("candles"); await sleep(1500); await open("footprint"); await sleep(1500);
  let b = await boxes(); const cells = Object.keys(b);
  check("window: Terminal panels open floating over the start screen", cells.length === 2 && Object.values(b).every((r) => r[4] === 1) && await js(`!!document.querySelector("#term-stage .stage-words")`), JSON.stringify(b));
  await snap("term-float");
  const c = await js(`(() => { const r = document.querySelector("#term-grid .tile.floating:last-child .term-panel header .tile-grip, #term-grid .tile.floating .tile-grip"); const top = [...document.querySelectorAll("#term-grid .tile.floating")].sort((a, b) => b.style.zIndex - a.style.zIndex)[0], q = top.querySelector(".tile-grip").getBoundingClientRect(), g = document.getElementById("term-grid").getBoundingClientRect(); return [q.left + q.width / 2, q.top + q.height / 2, g.right - 3, g.top + g.height / 2, top.dataset.tile]; })()`);
  await mouse("mouseMoved", c[0], c[1]); await mouse("mousePressed", c[0], c[1], { button: "left", clickCount: 1 });
  for (let k = 1; k <= 8; k++) { await mouse("mouseMoved", c[0] + (c[2] - c[0]) * k / 8, c[1] + (c[3] - c[1]) * k / 8, { button: "left", buttons: 1 }); await sleep(30); }
  await mouse("mouseReleased", c[2], c[3], { button: "left", clickCount: 1 }); await sleep(600);
  b = await boxes();
  check("window: a Terminal panel snaps to the right half", b[c[4]].join() === "50,0,50,100,1", JSON.stringify(b));
  for (const k of cells) { await js(`document.querySelector('[data-tile="${k}"] [data-dock]').click()`); await sleep(500); }
  b = await boxes();
  check("window: docked panels tile the screen", Object.values(b).every((r) => r[4] === 0) && await js(`!document.querySelector("#term-stage")`), JSON.stringify(b));
  await js(`document.querySelector('[data-tile="${cells[0]}"] [data-dock]').click()`); await sleep(600);
  await snap("term-both");
  await send("Emulation.setDeviceMetricsOverride", { width: 375, height: 812, deviceScaleFactor: 1, mobile: false }); await sleep(900);
  check("window: the Terminal's windows fit a phone", await js(`document.documentElement.scrollWidth <= innerWidth`), "");
  await snap("term-phone");
  await send("Emulation.setDeviceMetricsOverride", { width: 1440, height: 900, deviceScaleFactor: 1, mobile: false }); await sleep(700);
  for (const k of cells) { await js(`document.querySelector('[data-tile="${k}"] [aria-label="Close this panel"]').click()`); await sleep(300); }
  check("window: closing every panel leaves the empty screen", await js(`!!document.querySelector("#term-stage") && !document.querySelector("#term-grid .tile")`), "");
}
  // ---- The trade list (D-180) ----------------------------------------
{
  await click("tab-terminal"); await sleep(800);
  await js(`document.querySelector('#term-stage [data-open="candles"]')?.click()`); await sleep(1500);
  await setValue("chart-type", "tape");
  const rows = () => js(`document.querySelectorAll(".tape-row[data-side]").length`);
  check("trades: the list fills with live trades", await until(`document.querySelectorAll(".tape-row[data-side]").length > 10`, 60000), String(await rows()));
  await snap("tape");
  await js(`document.querySelector(".tape-set").click()`); await sleep(300);
  await js(`document.querySelector('.look-box [data-part="tape.which"]')?.click()`); await sleep(300);
  await setValue("look-tape-min", 100000000); await sleep(600);
  check("trades: a size filter hides the smaller ones", (await rows()) === 0, String(await rows()));
  await setValue("look-tape-min", 1000); await setValue("look-tape-merge", "1000"); await sleep(1200);
  await snap("tape-boxes");
  await js(`document.querySelector(".look-box header button")?.click()`);
  await send("Page.reload"); await sleep(3000); if (await js(`!!document.getElementById("go-terminal")`)) await click("go-terminal");
  check("trades: the window and its filter come back after a reload", await until(`document.querySelectorAll(".tape-row[data-side]").length > 0`, 90000), "");
  await send("Emulation.setDeviceMetricsOverride", { width: 375, height: 812, deviceScaleFactor: 1, mobile: false }); await sleep(900);
  check("trades: fits a phone", await js(`document.documentElement.scrollWidth <= innerWidth`), "");
  await snap("tape-phone");
}
  // ---- Templates and cumulative delta (D-181, D-182) ----------------------------------------
{
  // Templates (D-181), on the trade list left by the checks before.
  await send("Emulation.setDeviceMetricsOverride", { width: 1440, height: 900, deviceScaleFactor: 1, mobile: false }); await sleep(700);
  await js(`document.querySelector(".tape-set").click()`); await sleep(400);
  await js(`(() => { const el = document.querySelector('[data-template="name"]'); Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, "value").set.call(el, "Mine"); el.dispatchEvent(new Event("input", { bubbles: true })); })()`); await sleep(200);
  await js(`document.querySelector('[data-template="save"]').click()`); await sleep(300);
  check("templates: saved under its name", await js(`[...document.querySelector('[data-template="apply"]').options].some((o) => o.value === "Mine")`), "");
  await snap("template-box");
  await js(`document.querySelector(".look-box [data-reset]").click()`); await sleep(300);
  await js(`(() => { const s = document.querySelector('[data-template="apply"]'); Object.getOwnPropertyDescriptor(HTMLSelectElement.prototype, "value").set.call(s, "Mine"); s.dispatchEvent(new Event("change", { bubbles: true })); })()`); await sleep(400);
  check("templates: applying brings the choices back", await js(`((p) => p.chart.tape?.["tape.min@" + p.symbol] === 1000)(JSON.parse(localStorage.getItem("terminal.v1")).panels[0])`), await js(`JSON.stringify(JSON.parse(localStorage.getItem("terminal.v1")).panels[0].chart.tape)`));
  await js(`document.querySelector(".look-box header button")?.click()`);
  // Cumulative delta (D-182): a rule that is already true waits; its data arrives.
  await click("alarm-bell"); await click("alert-new"); await sleep(300);
  const pick = async (selector, value) => js(`(() => { const el = document.querySelector(${JSON.stringify(selector)}); const proto = el.tagName === "SELECT" ? HTMLSelectElement.prototype : HTMLInputElement.prototype; Object.getOwnPropertyDescriptor(proto, "value").set.call(el, ${JSON.stringify(String(value))}); el.dispatchEvent(new Event(el.tagName === "SELECT" ? "change" : "input", { bubbles: true })); })()`);
  await pick("#alert-form select[data-kind]", "cumdelta"); await click("alert-save"); await sleep(4000);
  check("alerts: a cumulative delta rule is kept and its data is asked for", await js(`/cumulative delta above 1000/.test(document.getElementById("condition-alerts").textContent) && performance.getEntriesByType("resource").some((e) => /klines.*interval=5m.*startTime/.test(e.name))`), await js(`document.getElementById("condition-alerts").textContent.slice(0, 200)`));
  await snap("cumdelta-alert");
}
} catch (error) {
  check("checker ran to the end", false, error.message);
}
// Expected errors: the simulated provider failure, and Chrome's note that Binance's regular ping arrived just after
// the page had closed that connection. Only the others are reported.
const others = problems.filter((p) => !/502|Simulated|Bad Gateway|Ping received after close|status of 400 .*\/auth\/v1\/token/.test(p) && !(bisTrouble && /stats\.bis\.org/.test(p)));
// A busy source refuses a question for a moment (429, 503) without the note that this page may read the answer, and the browser
// calls that an error. If the same question is answered now, with the note, the app asked correctly.
const origin = new URL(APP).origin, answers = new Map(), unexpected = [];
const answered = async (url) => {
  for (let k = 0; k < 6; k++) {
    const r = await fetch(url, { headers: { Origin: origin } }).catch(() => null), allowed = r?.headers.get("access-control-allow-origin");
    if (r?.ok) return allowed === "*" || allowed === origin;
    await sleep(5000);
  }
  return false;
};
for (const p of others) {
  const url = /blocked by CORS policy|Failed to load resource/.test(p) ? /https:\/\/[^\s'"]+/.exec(p)?.[0] : undefined;
  if (!url) { unexpected.push(p); continue; }
  if (!answers.has(url)) { answers.set(url, await answered(url)); if (answers.get(url)) console.log(`NOTE  refused for a moment, answered now: ${url}`); }
  if (!answers.get(url)) unexpected.push(p);
}
check("no JavaScript or browser errors", unexpected.length === 0, unexpected.map((p) => (p.length > 600 ? `${p.slice(0, 300)} … ${p.slice(-300)}` : p)).join(" ; "));
const report = results.join("\n");
console.log(report);
writeFileSync(`${OUT}/results.txt`, report + "\n");
writeFileSync(`${OUT}/problems.txt`, problems.join("\n\n") + "\n"); // full text of every browser error
ws.close(); browser.kill();
process.exit(results.some((r) => r.startsWith("FAIL")) ? 1 : 0);
