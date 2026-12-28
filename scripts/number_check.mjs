/** Compares the figures on screen with the exchanges' own answers, asked at the same moment (OBRIUM item 30).
 * Node built-ins only. Start the app, then:  node scripts/number_check.mjs http://127.0.0.1:8000/ <output-folder> [--coin=ETH] [--wrong=price]
 * --wrong=<figure> makes that reference wrong on purpose: the check must then fail. Exit code 0 only when every figure agrees. */
import { spawn } from "node:child_process";
import { existsSync, mkdirSync, mkdtempSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";

import { agrees, spoil } from "./number_compare.mjs";

const [APP, OUT] = process.argv.slice(2).filter((a) => !a.startsWith("--"));
const option = (name, otherwise) => process.argv.find((a) => a.startsWith(`--${name}=`))?.split("=")[1] ?? otherwise;
const COIN = option("coin", "BTC").toUpperCase(), WRONG = option("wrong", "");
if (!APP || !OUT) { console.error("usage: node scripts/number_check.mjs <url> <output-folder> [--coin=ETH] [--wrong=price]"); process.exit(2); }
mkdirSync(OUT, { recursive: true });

const BROWSER = process.env.BROWSER || ["C:/Program Files/Google/Chrome/Application/chrome.exe", "C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe"].find(existsSync);
const PORT = 9333 + Math.floor(Math.random() * 500), profile = mkdtempSync(join(tmpdir(), "obrium-numbers-"));
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const browser = spawn(BROWSER, ["--headless=new", `--remote-debugging-port=${PORT}`, `--user-data-dir=${profile}`, "--window-size=1440,900", "--disable-gpu", "about:blank"], { stdio: "ignore" });

let ws, next = 1;
const waiting = new Map(), rows = [];
const send = (method, params = {}) => new Promise((r) => { const id = next++; waiting.set(id, r); ws.send(JSON.stringify({ id, method, params })); });
const js = async (expression) => {
  const m = await send("Runtime.evaluate", { expression, awaitPromise: true, returnByValue: true });
  if (m.error || m.result?.exceptionDetails) throw new Error(`browser refused: ${expression.slice(0, 120)}`);
  return m.result.result.value;
};
const until = async (expression, ms = 60000) => {
  for (const end = Date.now() + ms; Date.now() < end; await sleep(200)) if (await js(expression)) return;
  throw new Error(`timed out waiting for: ${expression.slice(0, 120)}`);
};
const click = (selector) => js(`document.querySelector(${JSON.stringify(selector)}).click()`);
const command = async (line) => {
  await js(`(() => { const el = document.getElementById("command"); Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, "value").set.call(el, ${JSON.stringify(line)}); el.dispatchEvent(new Event("input", { bubbles: true })); })()`);
  await click("#command-go");
};
const get = async (url) => {
  const r = await fetch(url);
  if (!r.ok) throw new Error(`${new URL(url).host} answered ${r.status}`);
  return r.json();
};

/** One figure: read the screen and ask the exchange together; a moving market gets five tries. */
async function compare(name, read, ask, tolerance) {
  let text = "", reference = NaN, ok = false;
  for (let i = 0; i < 5 && !ok; i++) {
    if (i) await sleep(1500);
    const [a, b] = await Promise.all([read(), ask()]);
    [text, reference] = [a ?? "", spoil(name, b, WRONG)];
    ok = agrees(text, reference, tolerance);
  }
  rows.push({ name, shown: text, exchange: reference, ok });
  console.log(`${ok ? "PASS" : "FAIL"}  ${COIN} ${name}: shown ${text || "nothing"} · exchange ${reference}`);
}

try {
  let page;
  for (let i = 0; i < 80 && !page; i++) {
    try { page = (await get(`http://127.0.0.1:${PORT}/json/list`)).find((t) => t.type === "page"); } catch { /* starting */ }
    if (!page) await sleep(250);
  }
  if (!page) throw new Error("the browser did not start");
  ws = new WebSocket(page.webSocketDebuggerUrl);
  await new Promise((r) => (ws.onopen = r));
  ws.onmessage = (e) => { const m = JSON.parse(e.data); waiting.get(m.id)?.(m); waiting.delete(m.id); };
  await send("Page.enable"); await send("Page.navigate", { url: APP });
  await until(`!!document.getElementById("first-visit")`, 240000);
  await click("#first-visit-ok");
  await until(`!!document.getElementById("go-terminal")`);
  await click("#go-terminal");
  await until(`!!document.getElementById("command")`);

  await command(`${COIN} DES`);
  const fact = (label) => () => js(`[...document.querySelectorAll(".des .des-facts > div")].find((d) => d.querySelector("dt")?.textContent === ${JSON.stringify(label)})?.querySelector("dd")?.textContent ?? ""`);
  const text = (selector) => () => js(`document.querySelector(${JSON.stringify(selector)})?.textContent ?? ""`);
  await until(`(document.querySelector(".des .des-facts")?.textContent ?? "").includes("Open interest") && /\\d/.test(document.querySelector(".des .des-last")?.textContent ?? "")`);
  await sleep(4000);
  const symbol = `${COIN}USDT`, FAPI = "https://fapi.binance.com/fapi/v1";
  const day = (key) => async () => Number((await get(`${FAPI}/ticker/24hr?symbol=${symbol}`))[key]);
  const premium = (key) => async () => Number((await get(`${FAPI}/premiumIndex?symbol=${symbol}`))[key]);
  await compare("price", text(".des .des-last"), day("lastPrice"), { rel: 0.001 });
  await compare("change", text(".des .des-price b"), async () => (await day("priceChangePercent")()) / 100, { abs: 0.0015 });
  await compare("high", fact("Highest, 24 h"), day("highPrice"), { rel: 0.0005 });
  await compare("low", fact("Lowest, 24 h"), day("lowPrice"), { rel: 0.0005 });
  await compare("volume", fact("Traded, 24 h"), day("quoteVolume"), { rel: 0.01 });
  await compare("mark", fact("Mark price"), premium("markPrice"), { rel: 0.001 });
  await compare("index", fact("Index price"), premium("indexPrice"), { rel: 0.001 });
  await compare("funding", fact("Next funding"), premium("lastFundingRate"), { abs: 0.00001 });
  // The screen shows open interest in money (contracts times the mark price).
  await compare("open-interest", fact("Open interest"), async () => Number((await get(`${FAPI}/openInterest?symbol=${symbol}`)).openInterest) * (await premium("markPrice")()), { rel: 0.01 });

  if (COIN === "BTC" || COIN === "ETH") {
    await command(`${COIN} OMON`);
    await until(`document.querySelectorAll("tr[data-expiry]").length >= 4`);
    // The expiry nearest to a month away: liquid, and not about to run out.
    await js(`[...document.querySelectorAll("tr[data-expiry]")][Math.floor(document.querySelectorAll("tr[data-expiry]").length / 2)].click()`);
    await until(`!!document.querySelector("tr.price-line button[data-option]")`);
    const names = await js(`[...document.querySelectorAll("tr.price-line button[data-option]")].map((b) => b.dataset.option)`);
    for (const [i, instrument] of names.entries()) {
      await compare(i ? "option-put" : "option-call", text(`button[data-option="${instrument}"]`), async () => {
        const t = (await get(`https://www.deribit.com/api/v2/public/ticker?instrument_name=${instrument}`)).result;
        return t.mark_price * t.underlying_price;
      }, { rel: 0.02 });
    }
  }
} catch (error) {
  console.log(`FAIL  the check did not finish: ${error.message}`);
  rows.push({ name: "run", ok: false, shown: "", exchange: error.message });
} finally {
  writeFileSync(join(OUT, "numbers.json"), JSON.stringify({ at: new Date().toISOString(), coin: COIN, wrong: WRONG || null, rows }, null, 2));
  browser.kill();
  await sleep(500);
  try { rmSync(profile, { recursive: true, force: true }); } catch { /* the browser still holds a file */ }
}
const failed = rows.filter((r) => !r.ok).length;
console.log(`${rows.length - failed} of ${rows.length} figures agree`);
process.exit(failed || !rows.length ? 1 : 0);
