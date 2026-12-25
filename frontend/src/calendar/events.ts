/**
 * Event calendar (D-100): official release dates shipped with the app, and the rules for building events
 * from Binance and Deribit data. Pure functions; the clock is always passed in.
 */

import { nameOf } from "../assets";

export type EventKind = "fed" | "inflation" | "jobs" | "growth" | "options" | "futures" | "funding" | "listing" | "delisting" | "holiday";

export const KIND_LABELS: Record<EventKind, string> = {
  fed: "Central bank", inflation: "Inflation", jobs: "Jobs", growth: "Growth", options: "Options expiry", futures: "Futures expiry",
  funding: "Funding", listing: "New market", delisting: "Market closing", holiday: "Exchange closed",
};

export interface CalEvent {
  id: string;
  /** UTC ms */
  t: number;
  title: string;
  kind: EventKind;
  /** 3 = often moves the whole market, 2 = can move prices, 1 = routine */
  importance: 1 | 2 | 3;
  /** Markets it concerns directly; "market" = the whole crypto market */
  coins: string[] | "market";
  /** What it is and why it can matter */
  why: string;
  source: string;
  /** The time follows a published rule or may still change */
  tentative?: boolean;
}

/** The official pages were read on this day (Notes/Verification, S19; again in S43). */
export const SCHEDULE_CHECKED = Date.UTC(2026, 11, 16);
/** After this long the app asks the reader to check the official pages. */
export const SCHEDULE_MAX_AGE_MS = 45 * 86_400_000;

/** New York wall-clock time -> UTC ms (handles daylight saving). */
export const newYork = (date: string, time: string): number => wallClock("America/New_York", date, time);

/** Wall-clock time in any zone -> UTC ms. */
export function wallClock(timeZone: string, date: string, time: string): number {
  const guess = Date.parse(`${date}T${time}:00Z`);
  const parts = new Intl.DateTimeFormat("en-CA", { timeZone, hourCycle: "h23", year: "numeric", month: "2-digit", day: "2-digit",
    hour: "2-digit", minute: "2-digit" }).formatToParts(new Date(guess));
  const get = (type: string) => parts.find((p) => p.type === type)!.value;
  const shown = Date.parse(`${get("year")}-${get("month")}-${get("day")}T${get("hour")}:${get("minute")}:00Z`);
  return guess + (guess - shown);
}

// federalreserve.gov, "Meeting calendars and information" (2027 as revised on 12 November 2026): second day of each meeting.
const FOMC = ["2026-12-09", "2027-01-27", "2027-03-17", "2027-04-28", "2027-06-09", "2027-07-28", "2027-09-15", "2027-11-17"];
// ecb.europa.eu, calendar of the Governing Council: second day of each monetary policy meeting; published at 14:15 in Frankfurt.
const ECB = ["2026-12-17", "2027-02-04", "2027-03-18", "2027-04-29", "2027-06-10", "2027-07-22", "2027-09-09", "2027-10-28", "2027-12-16"];
// bankofengland.co.uk, upcoming MPC dates; published at 12 noon in London.
const BOE = ["2026-12-17", "2027-02-04", "2027-03-18", "2027-04-29", "2027-06-17", "2027-07-29", "2027-09-16", "2027-11-04", "2027-12-16"];
// boj.or.jp, schedule of monetary policy meetings: second day. The bank names no time of day.
const BOJ = ["2026-12-18", "2027-01-22", "2027-03-18", "2027-04-28", "2027-06-11", "2027-07-22", "2027-09-22", "2027-10-29", "2027-12-17"];
// bls.gov release schedules, all at 08:30 New York time: [month covered, date].
const CPI: [string, string][] = [["October", "2026-11-10"], ["November", "2026-12-10"], ["December", "2027-01-13"], ["January", "2027-02-11"], ["February", "2027-03-10"],
  ["March", "2027-04-13"], ["April", "2027-05-12"], ["May", "2027-06-10"], ["June", "2027-07-14"], ["July", "2027-08-11"],
  ["August", "2027-09-14"], ["September", "2027-10-14"], ["October", "2027-11-10"], ["November", "2027-12-10"]];
const JOBS: [string, string][] = [["October", "2026-11-06"], ["November", "2026-12-04"], ["December", "2027-01-08"], ["January", "2027-02-05"], ["February", "2027-03-05"],
  ["March", "2027-04-02"], ["April", "2027-05-07"], ["May", "2027-06-04"], ["June", "2027-07-02"], ["July", "2027-08-06"],
  ["August", "2027-09-03"], ["September", "2027-10-08"], ["October", "2027-11-05"], ["November", "2027-12-03"]];
const PPI: [string, string][] = [["October", "2026-11-13"], ["November", "2026-12-15"], ["December", "2027-01-14"], ["January", "2027-02-12"], ["February", "2027-03-12"],
  ["March", "2027-04-14"], ["April", "2027-05-13"], ["May", "2027-06-11"], ["June", "2027-07-15"], ["July", "2027-08-10"],
  ["August", "2027-09-10"], ["September", "2027-10-15"], ["October", "2027-11-12"], ["November", "2027-12-15"]];
// bea.gov release calendar (UTC times as published).
const PCE: [string, string][] = [["November", "20261223T1330"], ["December", "20270128T1330"], ["January", "20270225T1330"], ["February", "20270331T1230"],
  ["March", "20270429T1230"], ["April", "20270527T1230"], ["May", "20270625T1230"], ["June", "20270729T1230"], ["July", "20270825T1230"],
  ["August", "20270930T1230"], ["September", "20271028T1230"], ["October", "20271124T1330"], ["November", "20271222T1330"]];
const GDP: [string, string][] = [["third estimate, Q3 2026", "20261223T1330"], ["first estimate, Q4 2026", "20270128T1330"],
  ["second estimate, Q4 2026", "20270225T1330"], ["third estimate, Q4 2026", "20270331T1230"], ["first estimate, Q1 2027", "20270429T1230"],
  ["second estimate, Q1 2027", "20270527T1230"], ["third estimate, Q1 2027", "20270625T1230"], ["first estimate, Q2 2027", "20270729T1230"],
  ["second estimate, Q2 2027", "20270825T1230"], ["third estimate, Q2 2027", "20270930T1230"], ["first estimate, Q3 2027", "20271028T1230"],
  ["second estimate, Q3 2027", "20271124T1330"], ["third estimate, Q3 2027", "20271222T1330"]];

const utc = (s: string) => Date.UTC(+s.slice(0, 4), +s.slice(4, 6) - 1, +s.slice(6, 8), +s.slice(9, 11), +s.slice(11, 13));

/** Every official event shipped with the app, earliest first. */
export function officialEvents(): CalEvent[] {
  const out: CalEvent[] = [];
  const add = (e: Omit<CalEvent, "coins">) => out.push({ ...e, coins: "market" });
  for (const d of FOMC) {
    const t = newYork(d, "14:00");
    add({ id: `fomc-${d}`, t, title: "US interest rate decision (Fed)", kind: "fed", importance: 3, source: "Federal Reserve", tentative: d > "2026-12-31",
      why: "The US central bank announces its interest rate. Half an hour later its chair answers questions. Higher rates make safe savings more attractive, which often weighs on crypto; lower rates often do the opposite." });
    const minutes = new Date(Date.parse(d) + 21 * 86_400_000).toISOString().slice(0, 10);
    add({ id: `minutes-${d}`, t: newYork(minutes, "14:00"), title: "Minutes of the last Fed meeting", kind: "fed", importance: 2, source: "Federal Reserve (rule: three weeks after the decision)", tentative: true,
      why: "The detailed record of the last meeting. It can show how likely the next rate change is." });
  }
  add({ id: "fomc-strategy-2027-10-27", t: newYork("2027-10-27", "14:00"), title: "Fed strategy meeting ends (no rate decision)", kind: "fed", importance: 1, source: "Federal Reserve", tentative: true,
    why: "The Fed discusses its long-term approach. No interest rate decision is planned." });
  for (const d of ECB) add({ id: `ecb-${d}`, t: wallClock("Europe/Berlin", d, "14:15"), title: "Euro area interest rate decision (ECB)", kind: "fed", importance: 2, source: "European Central Bank",
    why: "The central bank of the countries with the euro announces its interest rates; its president answers questions half an hour later. It moves the euro, and through the dollar also crypto." });
  for (const d of BOE) add({ id: `boe-${d}`, t: wallClock("Europe/London", d, "12:00"), title: "UK interest rate decision (Bank of England)", kind: "fed", importance: 2, source: "Bank of England",
    why: "The British central bank announces its interest rate, with how its members voted. It moves the pound most." });
  for (const d of BOJ) add({ id: `boj-${d}`, t: wallClock("Asia/Tokyo", d, "12:00"), title: "Japanese interest rate decision (Bank of Japan)", kind: "fed", importance: 2, source: "Bank of Japan", tentative: true,
    why: "The bank names no time; it usually comes around midday in Tokyo, so the countdown ends at 12:00 there. Many investors borrow cheaply in yen to buy other things. When Japan raises rates, they may sell those, crypto included." });
  for (const [m, d] of CPI) add({ id: `cpi-${d}`, t: newYork(d, "08:30"), title: `US consumer prices (CPI) for ${m}`, kind: "inflation", importance: 3, source: "US Bureau of Labor Statistics",
    why: "How fast prices in shops rise. It is the number the Fed is asked about most, so a surprise often moves every coin within seconds." });
  for (const [m, d] of JOBS) add({ id: `jobs-${d}`, t: newYork(d, "08:30"), title: `US jobs report for ${m}`, kind: "jobs", importance: 3, source: "US Bureau of Labor Statistics",
    why: "How many jobs were added and how many people are out of work. A surprise changes what people expect the Fed to do." });
  for (const [m, d] of PPI) add({ id: `ppi-${d}`, t: newYork(d, "08:30"), title: `US producer prices (PPI) for ${m}`, kind: "inflation", importance: 2, source: "US Bureau of Labor Statistics",
    why: "How fast prices rise for companies. It can hint at where shop prices go next." });
  for (const [m, d] of PCE) add({ id: `pce-${d}`, t: utc(d), title: `US income, spending and PCE inflation for ${m}`, kind: "inflation", importance: 2, source: "US Bureau of Economic Analysis",
    why: "Includes the inflation measure the Fed itself uses for its 2 % goal." });
  for (const [q, d] of GDP) add({ id: `gdp-${d}`, t: utc(d), title: `US economic growth (GDP), ${q}`, kind: "growth", importance: q.startsWith("first") ? 2 : 1, source: "US Bureau of Economic Analysis",
    why: "How much the US economy grew. The first estimate is the one that can surprise." });
  return out.sort((a, b) => a.t - b.t);
}

// ---- built from live data ------------------------------------------------------------------------

export interface OptionSummary { instrument_name: string; open_interest: number; underlying_price: number }

const MONTHS = ["JAN", "FEB", "MAR", "APR", "MAY", "JUN", "JUL", "AUG", "SEP", "OCT", "NOV", "DEC"];

/** "BTC-26MAR27-40000-C" -> expiry (08:00 UTC) and side, or null. */
export function parseOption(name: string): { t: number; call: boolean } | null {
  const m = /^[A-Z]+-(\d{1,2})([A-Z]{3})(\d{2})-[\d.d]+-([CP])$/.exec(name);
  const month = m ? MONTHS.indexOf(m[2]!) : -1;
  return m && month >= 0 ? { t: Date.UTC(2000 + +m[3]!, month, +m[1]!, 8), call: m[4] === "C" } : null;
}

/** One event per option expiry, with the value of all open options. */
export function optionEvents(coin: string, rows: readonly OptionSummary[], now: number): CalEvent[] {
  const by = new Map<number, { call: number; put: number; price: number }>();
  for (const r of rows) {
    const p = parseOption(r.instrument_name);
    if (!p || p.t < now - 3 * 86_400_000) continue;
    const e = by.get(p.t) ?? { call: 0, put: 0, price: 0 };
    if (p.call) e.call += r.open_interest || 0; else e.put += r.open_interest || 0;
    e.price = r.underlying_price || e.price;
    by.set(p.t, e);
  }
  return [...by].map(([t, e]): CalEvent => {
    const usd = (e.call + e.put) * e.price;
    const ratio = e.call > 0 ? (e.put / e.call).toFixed(2) : "n/a";
    return { id: `opt-${coin}-${t}`, t, kind: "options", importance: usd >= 3e9 ? 3 : usd >= 5e8 ? 2 : 1, coins: [coin], source: "Deribit (live)",
      title: `${coin} options expire: ${usdText(usd)} open`,
      why: `Open options worth ${usdText(usd)} end at 08:00 UTC; ${ratio} puts for every call. Large expiries can hold the price near popular strike prices before, and free it afterwards.` };
  });
}

export interface ExchangeSymbol { symbol: string; baseAsset: string; quoteAsset: string; contractType: string; status: string; underlyingType?: string; onboardDate: number; deliveryDate: number }

/** Binance gives perpetuals without an end date a delivery date in the year 2100. */
const NO_END = Date.UTC(2099, 0, 1);

/** New markets, markets that will close, and dated futures that end. */
export function exchangeEvents(symbols: readonly ExchangeSymbol[], now: number): CalEvent[] {
  const out: CalEvent[] = [];
  const recent = now - 7 * 86_400_000;
  for (const s of symbols) {
    const source = "Binance (live)", coin = s.underlyingType === "COIN";
    if (s.contractType === "TRADIFI_PERPETUAL" && s.quoteAsset === "USDT") {   // a stock, fund, metal, energy or currency (D-145)
      const name = nameOf(s.baseAsset), title = name === s.baseAsset ? name : `${name} (${s.baseAsset})`;
      if (s.onboardDate > recent && s.status !== "SETTLING") out.push({ id: `list-${s.symbol}`, t: s.onboardDate, title: `${title}: new contract on Binance`,
        kind: "listing", importance: 1, coins: [s.baseAsset], source, why: "A contract that follows this price starts trading around the clock. It has no history yet; in its first weeks few people trade it, above all at night and on weekends." });
      if (s.deliveryDate < NO_END && s.deliveryDate > recent && s.status !== "PENDING_TRADING") out.push({ id: `delist-${s.symbol}`, t: s.deliveryDate, title: `${title}: contract closes on Binance`,
        kind: "delisting", importance: 2, coins: [s.baseAsset], source, why: "Open positions are closed automatically at this time. What the contract follows goes on trading at its own exchange; sometimes a new contract takes its place." });
      continue;
    }
    if (!coin) continue;
    if (s.contractType === "PERPETUAL" && s.quoteAsset === "USDT") {
      if (s.onboardDate > recent && s.status !== "SETTLING") out.push({ id: `list-${s.symbol}`, t: s.onboardDate, title: `${s.baseAsset}: new perpetual market on Binance`,
        kind: "listing", importance: 2, coins: [s.baseAsset], source, why: "A new market starts trading. The first hours are often wild and hard to trade." });
      if (s.deliveryDate < NO_END && s.deliveryDate > recent && s.status !== "PENDING_TRADING") out.push({ id: `delist-${s.symbol}`, t: s.deliveryDate, title: `${s.baseAsset}: perpetual market closes on Binance`,
        kind: "delisting", importance: 3, coins: [s.baseAsset], source, why: "Open positions are closed automatically at this time. Coins often fall and become hard to sell when this is announced." });
    } else if (/QUARTER/.test(s.contractType) && s.deliveryDate > recent) {
      out.push({ id: `fut-${s.symbol}`, t: s.deliveryDate, title: `${s.baseAsset} dated futures end on Binance`, kind: "futures", importance: 1, coins: [s.baseAsset], source,
        why: "Traders who hold this contract must close or move to a later one, which can add volume around this time." });
    }
  }
  return out;
}

export interface Premium { symbol: string; lastFundingRate: string; nextFundingTime: number }
export interface FundingRow { coin: string; rate: number; next: number }

/** The current funding rates of the coins in `coins` (Binance symbol -> coin), largest first. */
export function fundingRows(rows: readonly Premium[], coins: ReadonlyMap<string, string>): FundingRow[] {
  return rows.flatMap((r) => {
    const coin = coins.get(r.symbol), rate = Number(r.lastFundingRate);
    return coin && r.nextFundingTime > 0 && Number.isFinite(rate) ? [{ coin, rate, next: r.nextFundingTime }] : [];
  }).sort((a, b) => Math.abs(b.rate) - Math.abs(a.rate));
}

/** One event per upcoming funding payment, naming the coins with the largest rates. */
export function fundingEvents(rows: readonly FundingRow[], now: number): CalEvent[] {
  const by = new Map<number, FundingRow[]>();
  for (const r of rows) if (r.next > now) by.set(r.next, [...(by.get(r.next) ?? []), r]);
  return [...by].map(([t, list]): CalEvent => {
    const top = list.slice(0, 5);
    const big = Math.abs(top[0]!.rate) >= 0.001;
    return { id: `fund-${t}`, t, kind: "funding", importance: big ? 2 : 1, coins: top.map((r) => r.coin), source: "Binance (live)",
      title: `Funding payment for ${list.length} coin${list.length === 1 ? "" : "s"}`,
      why: `Traders on one side pay the other. A plus means buyers pay sellers. Largest now: ${top.map((r) => `${r.coin} ${rateText(r.rate)}`).join(", ")}.` };
  });
}

export const rateText = (r: number): string => `${r >= 0 ? "+" : ""}${(r * 100).toFixed(4)} %`;

export function usdText(v: number): string {
  return v >= 1e9 ? `$${(v / 1e9).toFixed(1)} billion` : v >= 1e6 ? `$${(v / 1e6).toFixed(0)} million` : `$${Math.round(v / 1e3)} thousand`;
}

// ---- how strongly coins move with Bitcoin --------------------------------------------------------

/** Average move of a coin per 1 % move of Bitcoin, from closing prices at the same times (least squares on log returns). */
export function beta(coin: readonly number[], btc: readonly number[]): number | null {
  const n = Math.min(coin.length, btc.length);
  if (n < 50) return null;
  const x: number[] = [], y: number[] = [];
  for (let i = 1; i < n; i++) { x.push(Math.log(btc[i]! / btc[i - 1]!)); y.push(Math.log(coin[i]! / coin[i - 1]!)); }
  const mx = x.reduce((a, b) => a + b, 0) / x.length, my = y.reduce((a, b) => a + b, 0) / y.length;
  let sxy = 0, sxx = 0;
  for (let i = 0; i < x.length; i++) { sxy += (x[i]! - mx) * (y[i]! - my); sxx += (x[i]! - mx) ** 2; }
  return sxx > 0 ? sxy / sxx : null;
}

// ---- display -------------------------------------------------------------------------------------

/** "2d 03:15:07", "03:15:07", or "12 min ago". */
export function countdown(ms: number): string {
  if (ms < 0) {
    const m = Math.floor(-ms / 60_000);
    return m < 1 ? "just now" : m < 60 ? `${m} min ago` : m < 1440 ? `${Math.floor(m / 60)} h ago` : `${Math.floor(m / 1440)} d ago`;
  }
  const s = Math.floor(ms / 1000), d = Math.floor(s / 86_400);
  const p = (v: number) => String(v).padStart(2, "0");
  return `${d ? `${d}d ` : ""}${p(Math.floor((s % 86_400) / 3600))}:${p(Math.floor((s % 3600) / 60))}:${p(s % 60)}`;
}

/** Kinds whose results are worth reading for longer than a day. */
export const ECONOMY: ReadonlySet<EventKind> = new Set(["fed", "inflation", "jobs", "growth"]);
export interface Filter { minImportance: 1 | 2 | 3; kinds: ReadonlySet<EventKind> | null; coin: string; days: number;
  /** How many days back economic events are listed (others: one day). */
  past?: number }

/** Events to list: from a day ago (economic ones: `past` days) to `days` ahead, earliest first. */
export function visible(events: readonly CalEvent[], now: number, f: Filter): CalEvent[] {
  return events.filter((e) => e.t > now - (ECONOMY.has(e.kind) ? f.past ?? 1 : 1) * 86_400_000 && e.t < now + f.days * 86_400_000 && e.importance >= f.minImportance
    && (!f.kinds || f.kinds.has(e.kind)) && (!f.coin || e.coins === "market" || e.coins.includes(f.coin)))
    .sort((a, b) => a.t - b.t || b.importance - a.importance);
}
