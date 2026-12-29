/**
 * DATA (D-144): what can be saved as a file, with exact numbers. Every set is put together in this browser when it is asked
 * for, from the same open sources the screens use; nothing passes through a server of this site except the US Treasury's and
 * the energy agency's files.
 */
import { FIGURES } from "../economy/figures";
import type { Point } from "../economy/measures";
import { FLOWS } from "../economy/energy";
import { PARTS } from "../economy/prices";
import { currencies, energy, fedRate, figures, priceParts, usCurve } from "../economy/sources";
import { INTERVAL_S } from "../live/candleFeed";
import { get, klines, payment } from "../live/oneMarket";
import { OPTION_COINS, type Chain } from "../options/chain";
import { byStrike, MEASURES, openOf, priceOf } from "../options/exposure";
import { optionFeed } from "../options/feed";
import { drift, tradeFeed } from "../options/flow";
import { greeks } from "../options/pricing";
import { books, marks } from "../options/record";
import { allStraitDays, quakes, ships } from "../world/load";
import { KINDS } from "../world/ships";
import { STRAITS } from "../world/straits";
import type { Column } from "./DataScreen";

export type Cell = string | number | boolean | null;
export interface Sheet { head: string[]; rows: Cell[][] }
export interface Wish { binance: string | null; coin: string; interval: string; from: number; to: number }
/** Says how far it is, and stops when the visitor wants something else. */
export interface Work { tell: (share: number) => void; signal: AbortSignal }
export type DataGroup = "Prices" | "Options" | "Economy" | "World";
export interface Dataset {
  word: string; name: string; group: DataGroup; about: string; columns: Column[]; source: string;
  /** What can be chosen. */
  market?: boolean; coin?: boolean; intervals?: readonly string[]; days?: readonly number[];
  /** Lines a day at a time step of so many seconds: a file of more than MOST lines is not offered. */
  perDay?: (step: number) => number;
  load: (w: Wish, k: Work) => Promise<Sheet>;
}
export const MOST = 120_000;
const DAY = 86_400_000, HOUR = 3_600_000;
/** "2026-12-25 02:15:00", in UTC: every spreadsheet reads it. */
export const stamp = (ms: number): string => new Date(ms).toISOString().slice(0, 19).replace("T", " ");
const date = (ms: number): string => new Date(ms).toISOString().slice(0, 10);
const round = (v: number, digits: number): number => Number(v.toFixed(digits));
/** Greeks are tiny: nine digits after the first that is not zero. */
const exact = (v: number): number => (Number.isFinite(v) ? Number(v.toPrecision(9)) : 0);

/** Cuts a period into pieces that one answer can hold and asks for three at a time. */
export async function pieces<T>(from: number, to: number, size: number, ask: (from: number, to: number) => Promise<T[]>, k: Work): Promise<T[]> {
  const parts = Math.max(1, Math.ceil((to - from) / size)), out: T[][] = [];
  let next = 0, done = 0;
  const one = async () => { while (next < parts) { const n = next++; k.signal.throwIfAborted(); out[n] = await ask(from + n * size, Math.min(to, from + (n + 1) * size - 1)); k.tell(++done / parts); } };
  await Promise.all([one(), one(), one()]);
  return out.flat();
}
const onBinance = (w: Wish): string => { if (!w.binance) throw new Error("Binance does not trade this market. Choose another one, for example BTC DATA."); return w.binance; };

/** Waits until something that is loading has arrived. */
function until<T>(subscribe: (fn: () => void) => () => void, look: () => T | null, failed: () => string | null, seconds: number, signal: AbortSignal): Promise<T> {
  return new Promise((ok, no) => {
    let off: (() => void) | null = null, over = false;
    const end = (act: () => void) => { if (over) return; over = true; clearInterval(timer); signal.removeEventListener("abort", stop); off?.(); act(); };
    const check = () => { const v = look(); if (v !== null) end(() => ok(v)); };
    const stop = () => end(() => no(signal.reason as Error)), started = Date.now();
    const timer = setInterval(() => { check(); if (Date.now() - started > seconds * 1000) end(() => no(new Error(failed() ?? "The answer took too long. Try again."))); }, 500);
    signal.addEventListener("abort", stop);
    off = subscribe(check);
    if (over) off(); else check();
  });
}
const chainOf = (coin: string, k: Work): Promise<Chain> => { const f = optionFeed(coin); return until((fn) => f.subscribe(fn), () => f.chain(), () => f.error, 30, k.signal); };

/** Series with the same dates side by side: one line per date. */
export function wide(first: string, series: readonly { name: string; points: readonly Point[] }[], from = -Infinity): Sheet {
  const lines = new Map<number, Cell[]>();
  series.forEach((s, n) => { for (const p of s.points) if (p.time * 1000 >= from) { const l = lines.get(p.time) ?? Array<Cell>(series.length).fill(null); l[n] = p.value; lines.set(p.time, l); } });
  return { head: [first, ...series.map((s) => s.name)], rows: [...lines].sort((a, b) => a[0] - b[0]).map(([t, l]) => [date(t * 1000), ...l]) };
}

const LONG = [1, 7, 30, 90, 365, 1095] as const, ALL_STEPS = ["1m", "3m", "5m", "15m", "30m", "1h", "2h", "4h", "6h", "12h", "1d"] as const;
const BINANCE = "Binance, loaded by your browser for your own use", DERIBIT = "Deribit, loaded by your browser for your own use", OWN = "Your own record, made by this app from Deribit's data";
const T: Column = ["Time", "World time (UTC)"];

export const DATASETS: Dataset[] = [
  { word: "CANDLES", name: "Candles", group: "Prices", market: true, intervals: ALL_STEPS, days: LONG, perDay: (s) => 86_400 / s, source: BINANCE,
    about: "Open, high, low, close and volume of one market, finished candles only. Prices and sizes before a share split are converted.",
    columns: [T, ["Open … Close", "Prices in dollars"], ["Volume", "In the coin"], ["Volume $", "In dollars"], ["Trades", "Number of trades"], ["Bought", "Part of the volume in which the buyer was in a hurry (took the ask), in the coin"]],
    load: async (w, k) => {
      const m = onBinance(w), step = (INTERVAL_S[w.interval] ?? 3600) * 1000;
      const got = await pieces(w.from, w.to, step * 1500, (a, b) => klines(m, w.interval, 1500, a, b), k);
      return { head: ["Time", "Open", "High", "Low", "Close", "Volume", "Volume $", "Trades", "Bought"], rows: got.filter((r) => Number(r[6]) < w.to).map((r) => [stamp(Number(r[0])), +r[1]!, +r[2]!, +r[3]!, +r[4]!, +r[5]!, +r[7]!, +r[8]!, +r[9]!]) };
    } },
  { word: "FUNDING", name: "Funding payments", group: "Prices", market: true, days: [30, 90, 365, 1095], source: BINANCE,
    about: "Every finished payment between buyers and sellers of the perpetual contract.", columns: [T, ["Rate %", "Above zero: those who bought pay those who sold"], ["Price", "Price used for the payment"], ["Kind", "Funding, or the dividend of a share"]],
    load: async (w, k) => {
      const m = onBinance(w), got = await pieces(w.from, w.to, 41 * DAY, (a, b) => get<Parameters<typeof payment>[0][]>(`/fapi/v1/fundingRate?symbol=${m}&limit=1000&startTime=${a}&endTime=${b}`), k);
      return { head: ["Time", "Rate %", "Price", "Kind"], rows: got.map(payment).sort((a, b) => a.time - b.time).map((p) => [stamp(p.time * 1000), round(p.rate * 100, 6), p.mark, p.dividend ? "dividend" : "funding"]) };
    } },
  { word: "INTEREST", name: "Open interest", group: "Prices", market: true, intervals: ALL_STEPS.slice(1), days: [1, 7, 29], perDay: (s) => 86_400 / s, source: BINANCE,
    about: "How many contracts are open. The exchange gives away the last 30 days only.", columns: [T, ["Contracts", "Open, in the coin"], ["Worth $", "The same in dollars"]],
    load: async (w, k) => {
      const m = onBinance(w), step = (INTERVAL_S[w.interval] ?? 3600) * 1000;
      const got = await pieces(w.from, w.to, step * 500, (a, b) => get<{ sumOpenInterest: string; sumOpenInterestValue: string; timestamp: number }[]>(`/futures/data/openInterestHist?symbol=${m}&period=${w.interval}&limit=500&startTime=${a}&endTime=${b}`), k);
      return { head: ["Time", "Contracts", "Worth $"], rows: got.sort((a, b) => a.timestamp - b.timestamp).map((r) => [stamp(r.timestamp), Number(r.sumOpenInterest), Number(r.sumOpenInterestValue)]) };
    } },

  { word: "CHAIN", name: "All options now", group: "Options", coin: true, source: DERIBIT,
    about: "Every option of the coin with its prices, open interest, volatility and sensitivities at this moment.",
    columns: [["Expiry", "World time (UTC)"], ["Open", "Coins open"], ["Bid, Ask", "Best offers in dollars"], ["Volatility %", "At which the exchange marks it, a year"], ["Delta … Charm", "Calculated here from that volatility: per 1 $, per point of volatility, per day"]],
    load: async (w, k) => {
      const c = await chainOf(w.coin, k), rows: Cell[][] = [];
      for (const e of c.expiries) for (const o of [...e.calls.values(), ...e.puts.values()].sort((a, b) => a.strike - b.strike)) {
        const g = greeks(o.kind, e.forward, o.strike, o.iv, e.years);
        rows.push([o.name, stamp(e.time), o.strike, o.kind, o.open, o.volume, o.bid, o.ask, round(o.iv * 100, 2), round(e.forward, 4), exact(g.price), exact(g.delta), exact(g.gamma), exact(g.vega), exact(g.theta), exact(g.vanna), exact(g.charm)]);
      }
      return { head: ["Option", "Expiry", "Strike", "Type", "Open", "Traded 24 h", "Bid", "Ask", "Volatility %", "Futures price", "Worth", "Delta", "Gamma", "Vega", "Theta", "Vanna", "Charm"], rows };
    } },
  { word: "STRIKES", name: "Hedging by strike now", group: "Options", coin: true, source: `${DERIBIT}; estimate`,
    about: "What GEX shows, for every strike and all measures. An estimate: nobody publishes who holds which option.",
    columns: [["Calls, puts open", "Coins"], ["Gamma", "Dollars the firms trade against a move of 1 %"], ["Gross", "The same without a sign"], ["Delta … Theta", "Dollars; see the lesson on gamma"]],
    load: async (w, k) => {
      const c = await chainOf(w.coin, k), now = Date.now(), price = priceOf(c), list = openOf(c), by = MEASURES.map((m) => new Map(byStrike(list, m, price, now).map((r) => [r.strike, r])));
      return { head: ["Strike", "From the price %", "Calls open", "Puts open", ...MEASURES.map((m) => m[0]!.toUpperCase() + m.slice(1))],
        rows: [...by[0]!.values()].sort((a, b) => a.strike - b.strike).map((r) => [r.strike, round((r.strike / price - 1) * 100, 2), r.callOpen, r.putOpen, ...by.map((m) => Math.round(m.get(r.strike)?.net ?? 0))]) };
    } },
  { word: "TRADES", name: "Option trades, 24 hours", group: "Options", coin: true, source: DERIBIT,
    about: "Every option trade of the last day. The exchange gives away no older ones in a browser.",
    columns: [T, ["Side", "Who was in a hurry: the buyer or the seller"], ["Premium $", "Paid for the options"], ["Block", "Agreed privately and then reported"]],
    load: async (w, k) => {
      const f = tradeFeed(w.coin), all = await until((fn) => f.subscribe(fn), () => (f.complete ? f.trades : null), () => f.error, 90, k.signal);
      return { head: ["Time", "Option", "Strike", "Type", "Expiry", "Side", "Coins", "Premium $", "Volatility %", "Price of the coin", "Block"], rows: all.map((t) => [stamp(t.time), t.name, t.strike, t.call ? "call" : "put", stamp(t.expiry), t.buy ? "buy" : "sell", t.coins, round(t.premium, 2), round(t.iv * 100, 2), t.index, t.block]) };
    } },
  { word: "PREMIUM", name: "Premium by five minutes", group: "Options", coin: true, source: `${DERIBIT}; sums and hedging calculated here`,
    about: "What FLOW draws: premium bought minus sold for calls and puts, added up over the last day.", columns: [T, ["Calls $, Puts $", "Bought minus sold since the start"], ["Hedging $", "Estimate of the coins the other side had to buy"]],
    load: async (w, k) => {
      const f = tradeFeed(w.coin), all = await until((fn) => f.subscribe(fn), () => (f.complete ? f.trades : null), () => f.error, 90, k.signal), now = Date.now();
      return { head: ["Time", "Calls $", "Puts $", "Hedging $", "Price of the coin"], rows: drift(all, now - DAY, now, 300_000).map((d) => [stamp(d.time * 1000), Math.round(d.calls), Math.round(d.puts), Math.round(d.hedge), d.price]) };
    } },
  { word: "BOOKS", name: "Recorded option books", group: "Options", coin: true, days: [1, 3, 7], source: OWN,
    about: "Open interest and volatility of every option near the price, once an hour, as far as this app was open (GXF, \"Keep recording\").",
    columns: [T, ["Open", "Coins open"], ["Volatility %", "A year"]],
    load: async (w) => ({ head: ["Time", "Price", "Expiry", "Strike", "Type", "Open", "Volatility %"], rows: (await books(w.coin, w.from, w.to)).flatMap((b) => b.options.map((o): Cell[] => [stamp(b.time), b.price, stamp(o.expiry), o.strike, o.call ? "call" : "put", round(o.open, 4), round(o.iv * 100, 2)])) }) },
  { word: "LEVELS", name: "Recorded levels", group: "Options", coin: true, days: [1, 7, 30, 90, 365], source: OWN,
    about: "Total gamma, the flip and the walls every five minutes, as far as this app was open.",
    columns: [T, ["Gamma $", "All options together, per move of 1 %"], ["Flip", "Price at which the sign changes"], ["Pressure", "0 to 100, from the trades of the 30 minutes before"]],
    load: async (w) => ({ head: ["Time", "Price", "Gamma $", "Flip", "Call wall", "Put wall", "Volatility 30 days %", "Pressure", "Hedging $"], rows: (await marks(w.coin, w.from, w.to)).map((m) => [stamp(m.time), m.price, Math.round(m.total), m.flip === null ? null : round(m.flip, 2), m.call, m.put, m.vol === null ? null : round(m.vol * 100, 2), m.score === null ? null : round(m.score, 1), m.hedging === null ? null : Math.round(m.hedging)]) }) },

  { word: "YIELDS", name: "US yields", group: "Economy", days: [365, 1825], source: "US Department of the Treasury",
    about: "What the US government pays for loans of one month to 30 years, every working day.", columns: [["Date", "Working day"], ["1M … 30Y", "Percent a year"]],
    load: async (w) => { const c = await usCurve(w.to - w.from > 400 * DAY ? 5 : 1); return { head: ["Date", ...c.maturities.map((m) => m.label)], rows: c.days.filter((d) => d.time * 1000 >= w.from).map((d) => [date(d.time * 1000), ...d.values]) }; } },
  { word: "REALYIELDS", name: "US yields after inflation", group: "Economy", days: [365, 1825], source: "US Department of the Treasury",
    about: "The same for loans that are protected against inflation.", columns: [["Date", "Working day"], ["5Y … 30Y", "Percent a year above inflation"]],
    load: async (w) => { const c = await usCurve(w.to - w.from > 400 * DAY ? 5 : 1, true); return { head: ["Date", ...c.maturities.map((m) => m.label)], rows: c.days.filter((d) => d.time * 1000 >= w.from).map((d) => [date(d.time * 1000), ...d.values]) }; } },
  { word: "KEYRATE", name: "The Fed's key rate", group: "Economy", days: [365, 1825], source: "Federal Reserve Bank of New York",
    about: "The middle of the range the central bank sets, every working day.", columns: [["Date", "Working day"], ["Rate %", "A year"]], load: async (w) => wide("Date", [{ name: "Rate %", points: await fedRate(6) }], w.from) },
  { word: "FIGURES", name: "US figures and parts of inflation", group: "Economy", source: "US Bureau of Labor Statistics, US Bureau of Economic Analysis (through DBnomics)",
    about: "Index numbers behind ECST by month: prices and their 14 parts, jobs, pay, producer prices, growth.",
    columns: [["Month", "Growth stands in the last month of its quarter"], ["Prices", "Index numbers, not percent: divide a month by the same month a year before"], ["(adjusted)", "Without the usual pattern of the season"]],
    load: async () => {
      const [parts, jobs, ppi, pce, gdp] = await Promise.all([priceParts(), figures("jobs"), figures("ppi"), figures("pce"), figures("gdp")]), all: Record<string, Point[]> = { ...parts.series, ...jobs, ...ppi, ...pce, ...gdp };
      const named = new Map<string, string>([["CUUR0000SA0", "All prices"], ["CUSR0000SA0", "All prices (adjusted)"], ["CUUR0000SA0L1E", "Without food and energy"], ...PARTS.flatMap((p): [string, string][] => [[`CUUR0000${p.id}`, p.name], [`CUSR0000${p.id}`, `${p.name} (adjusted)`]])]);
      for (const f of FIGURES) if (!named.has(f.series)) named.set(f.series, { WPUFD4: "Producer prices", CES0000000001: "Jobs, thousands", LNS14000000: "Unemployment %", CES0500000003: "Hourly pay $" }[f.series] ?? f.name.replace(/, over a year$/, ""));
      const sheet = wide("Month", [...named].filter(([s]) => all[s]?.length).map(([s, name]) => ({ name, points: all[s]! })), Date.UTC(2017, 0, 1));
      return { ...sheet, rows: sheet.rows.map(([d, ...rest]) => [String(d).slice(0, 7), ...rest]) };
    } },
  { word: "OIL", name: "US oil and gas by week", group: "Economy", source: "US Energy Information Administration",
    about: "Stocks, production, imports, exports and use since 2016.", columns: [["Week to", "A Friday"], ["Others", "As published: thousand barrels, or thousand barrels a day; gas in billion cubic feet"]],
    load: async () => { const e = await energy(); return wide("Week to", FLOWS.map((f) => ({ name: f.name, points: e.weekly[f.id] ?? [] }))); } },
  { word: "CURRENCIES", name: "Currencies", group: "Economy", days: [365, 1825], source: "European Central Bank, through Frankfurter",
    about: "Reference rates of 30 currencies on every working day.", columns: [["Date", "Working day"], ["EUR …", "How many of them one dollar buys"]],
    load: async (w) => { const d = (await currencies(w.to - w.from > 400 * DAY ? 5 : 1)).filter((r) => r.time * 1000 >= w.from), names = [...new Set(d.flatMap((r) => Object.keys(r.rates)))].sort(); return { head: ["Date", ...names], rows: d.map((r) => [date(r.time * 1000), ...names.map((n) => r.rates[n] ?? null)]) }; } },

  { word: "STRAITS", name: "Ships through straits", group: "World", days: [90, 365, 1095], perDay: () => 28, source: "International Monetary Fund, PortWatch",
    about: "Ships and tankers a day through 28 straits and canals.", columns: [["Date", "Day"], ["Ships", "All ships counted that day"], ["Tankers", "Of these, tankers"]],
    load: async (w) => { const names = new Map(STRAITS.map((s) => [s.id, s.name])); return { head: ["Date", "Strait", "Ships", "Tankers"], rows: (await allStraitDays(date(w.from))).map((r) => [r.date, names.get(r.id) ?? r.id, r.ships, r.tankers]) }; } },
  { word: "SHIPS", name: "Ships in the Baltic Sea now", group: "World", source: "Fintraffic / digitraffic.fi, licence CC BY 4.0",
    about: "Every trading ship the Finnish stations hear at this moment.", columns: [["Number", "The ship's radio number (MMSI)"], ["Speed", "Knots"], ["Draught", "Metres below the water"]],
    load: async () => ({ head: ["Ship", "Number", "Type", "Longitude", "Latitude", "Speed", "Course", "Status", "Length m", "Draught m", "Heading to", "Seen"], rows: (await ships()).ships.map((s) => [s.name, s.mmsi, KINDS[s.kind], s.lon, s.lat, s.speed, s.course, s.status, s.length, s.draught, s.destination, stamp(s.seen)]) }) },
  { word: "QUAKES", name: "Earthquakes, 7 days", group: "World", source: "US Geological Survey",
    about: "Every earthquake of magnitude 5 or more in the last week.", columns: [T, ["Depth", "Kilometres"]],
    load: async () => ({ head: ["Time", "Magnitude", "Place", "Longitude", "Latitude", "Depth"], rows: (await quakes()).map((q) => [stamp(q.time), q.size, q.name, q.lon, q.lat, q.depth]) }) },
];

/** The choice typed after DATA: "CANDLES 1H 30" or nothing. */
export function readWish(arg: string): { set: Dataset; interval: string; days: number } {
  const words = arg.trim().toUpperCase().split(/\s+/).filter(Boolean), set = DATASETS.find((d) => words.includes(d.word)) ?? DATASETS[0]!;
  const interval = set.intervals?.find((x) => words.includes(x.toUpperCase())) ?? (set.intervals?.includes("1h") ? "1h" : ""), step = INTERVAL_S[interval] ?? 0;
  const fits = (set.days ?? []).filter((d) => !set.perDay || set.perDay(step || 86_400) * d <= MOST), asked = Number(words.find((w) => /^\d+$/.test(w)));
  return { set, interval, days: fits.includes(asked) ? asked : fits.find((d) => d >= 30) ?? fits.at(-1) ?? 0 };
}
/** The periods that a file of reasonable size can hold. */
export const periods = (set: Dataset, interval: string): { days: number; fits: boolean }[] => (set.days ?? []).map((days) => ({ days, fits: !set.perDay || set.perDay(INTERVAL_S[interval] ?? 86_400) * days <= MOST }));
export const coinFor = (base: string | undefined): string => (OPTION_COINS as readonly string[]).includes(base ?? "") ? base! : "BTC";
export const windowFor = (days: number, now: number): { from: number; to: number } => ({ from: now - (days || 1) * DAY - (days ? 0 : HOUR), to: now });
