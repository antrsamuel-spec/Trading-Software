/**
 * What the pages SEAS, LEAD, LIKE and PAIR say over many markets: the numbers that the lessons of phase 60 quote (D-149).
 * The calculations are those of the pages themselves (frontend/src/terminal/edge.ts), so the script is bundled first:
 *
 *   npx rolldown scripts/edge_pages_study.ts --platform node --format esm --file <folder>/pages.mjs      (rolldown comes with the interface)
 *   node <folder>/pages.mjs <folder> [seas] [months] [lead] [quiet] [like] [twins] [pairs]
 *
 * Candles are loaded once and kept in the folder, one market after the other, because Binance allows only so much a minute.
 * They end at a fixed moment, so that the result stays the same; "quiet" depends on today's volumes.
 */
import { existsSync, readFileSync, writeFileSync } from "node:fs";

import { align, type Candle } from "../frontend/src/terminal/compare";
import * as E from "../frontend/src/terminal/edge";

const [folder, ...parts] = process.argv.slice(2), STEP: Record<string, number> = { "1m": 60, "5m": 300, "1h": 3600, "1d": 86400 };
const NOON = Date.parse("2026-12-25T12:00:00Z") / 1000, MIDNIGHT = Date.parse("2026-12-25T00:00:00Z") / 1000;
const COINS = "BTC ETH SOL XRP BNB DOGE ADA LINK AVAX LTC BCH SUI".split(" "), SHARES = "NVDA TSLA MSTR COIN MU SNDK INTC AMZN META GOOGL AMD PLTR".split(" ");
const n = (v: number | null | undefined, d = 2) => (v === null || v === undefined ? "none" : v.toFixed(d)), mean = (v: number[]) => v.reduce((a, b) => a + b, 0) / v.length, pause = (ms: number) => new Promise((r) => setTimeout(r, ms));
const wanted = (part: string) => { const yes = !parts.length || parts.includes(part); if (yes) console.log(`\n== ${part}`); return yes; };

async function get(symbol: string, interval: string, count: number, end = NOON): Promise<Candle[]> {
  const file = `${folder}/${symbol}-${interval}-${count}-${end}.json`, step = STEP[interval]!, first = Math.floor(end / step) * step - count * step, out: Candle[] = [];
  if (existsSync(file)) return JSON.parse(readFileSync(file, "utf8")) as Candle[];
  for (let from = first; from < end; from += 1500 * step) {
    const answer = await fetch(`https://fapi.binance.com/fapi/v1/klines?symbol=${symbol}&interval=${interval}&limit=1500&startTime=${from * 1000}&endTime=${end * 1000 - 1}`);
    if (!answer.ok) throw new Error(`${symbol}: Binance answered ${answer.status}`);
    for (const r of (await answer.json()) as (string | number)[][]) out.push({ time: Number(r[0]) / 1000, open: Number(r[1]), high: Number(r[2]), low: Number(r[3]), close: Number(r[4]), volume: Number(r[7]) });
    await pause(400);           // weight 10 each: about 1,500 of the 2,400 a minute
  }
  const complete = out.filter((c) => c.time + step <= end); writeFileSync(file, JSON.stringify(complete)); return complete;
}
const closes = (c: readonly Candle[]) => c.map((x) => x.close), fourHours = (c: readonly Candle[]) => c.filter((x) => (x.time / 3600) % 4 === 3).map((x) => x.close);
const table = async (names: string[], interval: string, count: number, end = MIDNIGHT) => { const out = new Map<string, Candle[]>(); for (const s of names) out.set(s, await get(`${s}USDT`, interval, count, end)); return out; };

if (wanted("seas")) for (const [days, list] of [[365, [...COINS, "XAU", "NVDA", "TSLA", "MSTR"]], [1095, ["BTC", "ETH", "SOL", "XRP", "DOGE", "LINK"]]] as const) for (const s of list) {
  const r = E.seasons(await get(`${s}USDT`, "1h", days * 24), () => 0); if (!r) continue;
  const by = r.hours.map((x, h) => ({ h, size: x.size, mean: x.mean, z: (x.mean - r.all.mean) / x.error })), size = [...by].sort((a, b) => b.size - a.size), strong = [...by].sort((a, b) => Math.abs(b.z) - Math.abs(a.z));
  console.log(`${s} ${days} days: ${r.standOut} hours of the week stand out (luck ${n(r.luck, 1)}, up to ${r.luckHigh}); alike in both halves: size ${n(r.repeats.size)}, direction ${n(r.repeats.mean)}; busiest ${size.slice(0, 3).map((x) => `${x.h}:00 ${n(x.size)} %`).join(", ")}, calmest ${size.slice(-2).map((x) => `${x.h}:00 ${n(x.size)} %`).join(", ")}; strongest ${strong.slice(0, 2).map((x) => `${x.h}:00 ${n(x.mean, 3)} % (z ${n(x.z, 1)})`).join(", ")}; days ${r.days.map((d) => n(d.mean * 24)).join(" ")}`);
}
if (wanted("months")) for (const s of ["BTC", "ETH", "SOL", "XRP", "DOGE", "BNB"]) console.log(s, E.monthly(await get(`${s}USDT`, "1d", 3650), NOON * 1000)!.average.map((a, k) => `${k + 1}: ${n(a.mean, 0)} % (${a.up} of ${a.count})`).join(", "));
if (wanted("lead")) for (const i of ["1m", "5m", "1h"]) {
  const main = await get("BTCUSDT", i, 4320);
  for (const s of [...COINS.slice(1), "1000PEPE", "WIF", "MSTR", "COIN", "XAU"]) {
    const c = await get(`${s}USDT`, i, 4320), r = E.leadRow(main, c, STEP[i]!), [x, y] = align([main, c]), f = E.follow(E.calmChanges(x!, STEP[i]!), E.calmChanges(y!, STEP[i]!));
    if (r && f) console.log(`${i} ${s}: together ${n(r.together)}, Bitcoin first ${n(r.leads, 3)}, it first ${n(r.follows, 3)}, ${n(r.net / r.error, 1)} errors | after ${n(f.from)} % of Bitcoin: ${n(f.same, 3)} % at once, ${n(f.next, 3)} % next (± ${n(2 * f.error, 3)})`);
  }
}
if (wanted("quiet")) {
  const known = (await (await fetch("https://fapi.binance.com/fapi/v1/exchangeInfo")).json()) as { symbols: { symbol: string; status: string; contractType: string; quoteAsset: string; underlyingType: string }[] };
  const dollars = new Map(((await (await fetch("https://fapi.binance.com/fapi/v1/ticker/24hr")).json()) as { symbol: string; quoteVolume: string }[]).map((x) => [x.symbol, Number(x.quoteVolume)]));
  const coins = known.symbols.filter((s) => s.status === "TRADING" && s.contractType === "PERPETUAL" && s.quoteAsset === "USDT" && s.underlyingType === "COIN" && s.symbol !== "BTCUSDT").map((s) => s.symbol).sort((a, b) => dollars.get(b)! - dollars.get(a)!), main = await get("BTCUSDT", "1m", 4320);
  for (const at of [0, 125, 251, 376, coins.length - 12]) {
    const rows = [];
    for (const s of coins.slice(at, at + 12)) { const c = await get(s, "1m", 4320), r = E.leadRow(main, c, 60), [x, y] = align([main, c]), f = E.follow(E.calmChanges(x!, 60), E.calmChanges(y!, 60)); if (r && f) rows.push({ s, r, f, none: c.filter((q) => !q.volume).length / c.length }); }
    const firm = rows.filter((x) => x.r.net > 3 * x.r.error);
    console.log(`places ${at + 1} to ${at + 12} of ${coins.length}, ${n(dollars.get(coins[at]!)! / 1e6, 1)} million dollars and less: Bitcoin first ${n(mean(rows.map((x) => x.r.leads)), 3)}, clear ${firm.length} of ${rows.length} (${firm.map((x) => x.s).join(" ")}), minutes without a trade ${n(mean(rows.map((x) => x.none)) * 100, 1)} %, after a jump ${n(mean(rows.map((x) => x.f.same)), 3)} % at once, ${n(mean(rows.map((x) => x.f.next)), 3)} % next`);
  }
}
if (wanted("like")) {
  const hours = await table(COINS, "1h", 26304);
  for (const i of ["1h", "4h", "1d"]) {
    let tries = 0, right = 0, up = 0, earned = 0, inside = 0, fair = 0, lucky = 0, runs = 0;
    for (const s of i === "1d" ? COINS.slice(0, 6) : COINS) { const c = i === "1h" ? closes(hours.get(s)!.slice(-17520)) : i === "4h" ? fourHours(hours.get(s)!) : closes(await get(`${s}USDT`, "1d", 3650));
      for (const length of [24, 48, 96]) { const r = c.length < length * 10 ? null : E.likeRecord(E.readySeries(c), length, length / 2, 20); if (!r) continue; runs++; tries += r.tries; right += r.right * r.tries; up += r.up * r.tries; earned += r.earned * r.tries; inside += r.inside * r.tries; fair += r.fair * r.tries; if (r.right > r.chance) lucky++; } }
    console.log(`${i}: ${tries} tries, right ${n(right / tries * 100, 1)} %, always up ${n(up / tries * 100, 1)} %, earned ${n(earned / tries, 3)} %, ended inside the range ${n(inside / tries * 100, 1)} % (exact ${n(fair / tries * 100, 1)} %), better than luck ${lucky} of ${runs}`);
  }
}
if (wanted("twins")) {
  // Are there closer twins in real prices than in the same changes in a random order?
  let seed = 7; const chance = () => { seed = (seed * 48271) % 2147483647; return seed / 2147483647; };
  const best = (c: number[], length: number) => { const r = E.readySeries(c), d: number[] = []; for (let at = 9000; at < c.length - 100; at += 170) d.push(E.similar(r, at, length, length / 2, 20)[0]!.distance); return mean(d); };
  const c = closes((await get("BTCUSDT", "1h", 26304, MIDNIGHT)).slice(-17520)), moves = c.slice(1).map((v, k) => Math.log(v / c[k]!));
  for (const length of [24, 48, 96]) { const mixed = Array.from({ length: 4 }, () => { const v = [...moves]; for (let k = v.length - 1; k > 0; k--) { const j = Math.floor(chance() * (k + 1)); [v[k], v[j]] = [v[j]!, v[k]!]; } let p = 0; return best([1, ...v.map((x) => Math.exp((p += x)))], length); }); console.log(`${length} candles: closest twin ${n(best(c, length), 3)} in real prices, ${n(mean(mixed), 3)} in shuffled ones`); }
}
if (wanted("pairs")) {
  const run = (data: Map<string, Candle[]>, window: number, hold: number) => {
    const t = { tests: 0, first: 0, later: 0, before: [0, 0, 0], after: [0, 0, 0] }, add = (to: number[], s: E.Stretch | null | undefined) => { if (s) { to[0]! += s.count; to[1]! += s.right * s.count; to[2]! += s.mean * s.count; } };
    for (const a of data.keys()) for (const b of data.keys()) { if (a === b) continue; const v = E.pairView(data.get(a)!, data.get(b)!, window); if (!v?.first || !v.rest) continue; t.tests++; if (v.first.t >= E.BELONG) continue; t.first++; if (v.rest.t < E.RETURNS) t.later++; const two = E.pairTests(v, hold).find((x) => x.from === 2); add(t.before, two?.first); add(t.after, two?.rest); }
    return t;
  }, show = (name: string, t: ReturnType<typeof run>) => { const line = ([k, r, m]: number[]) => (k ? `${k} trades, ${n(r! / k * 100, 0)} % came closer, ${n(m! / k, 3)} %` : "none"); console.log(`${name}: ${t.tests} tests, belonged together ${t.first} (luck ${n(t.tests * 0.05, 0)}), still later ${t.later} | from 2 deviations: ${line(t.before)}; later ${line(t.after)}`); };
  const hours = await table(COINS, "1h", 26304), all = Array.from({ length: 6 }, (_, k) => run(new Map([...hours].map(([s, c]) => [s, c.slice(26304 - (k + 1) * 4320, 26304 - k * 4320)])), 168, 24)), sum = (x: number[][]) => [0, 1, 2].map((k) => x.reduce((a, v) => a + v[k]!, 0));
  show("coins, hourly, six half-years", { tests: all.reduce((a, t) => a + t.tests, 0), first: all.reduce((a, t) => a + t.first, 0), later: all.reduce((a, t) => a + t.later, 0), before: sum(all.map((t) => t.before)), after: sum(all.map((t) => t.after)) });
  show("coins, daily, three years", run(await table(COINS, "1d", 1096), 30, 10));
  show("shares, hourly, half a year", run(await table(SHARES, "1h", 4320), 168, 24));
}
