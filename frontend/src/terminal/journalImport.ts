/**
 * Trades from a CSV file (brief item 26): either one row per trade, or one row per fill, which is merged into trades from
 * flat to flat. Nothing is made up: a row that cannot be read is left out and said so.
 */
import type { Draft } from "./journal";

export type Mode = "trades" | "fills";
export const FIELDS: Record<Mode, { key: string; label: string; needed: boolean; names: string[] }[]> = {
  trades: [
    { key: "symbol", label: "Market", needed: true, names: ["symbol", "market", "contract", "pair", "instrument"] },
    { key: "side", label: "Side (long/short, buy/sell)", needed: true, names: ["side", "direction", "type"] },
    { key: "entry", label: "Entry price", needed: true, names: ["entryprice", "entry", "avgentryprice", "openprice"] },
    { key: "exit", label: "Exit price", needed: true, names: ["exitprice", "exit", "avgexitprice", "closeprice"] },
    { key: "opened", label: "Opened", needed: true, names: ["opened", "openedutc", "opentime", "entrytime"] },
    { key: "closed", label: "Closed", needed: false, names: ["closed", "closedutc", "closetime", "exittime"] },
    { key: "stop", label: "Stop price", needed: false, names: ["stop", "stopprice", "stoploss"] },
    { key: "pnl", label: "Result in money, after fees", needed: false, names: ["resultmoney", "netpnl", "pnl", "closedpnl", "realizedpnl", "realizedprofit"] },
    { key: "fee", label: "Fees in money", needed: false, names: ["fee", "fees", "commission"] },
    { key: "setup", label: "Setup", needed: false, names: ["setup", "tag", "strategy"] },
    { key: "note", label: "Note", needed: false, names: ["note", "notes", "comment"] },
  ],
  fills: [
    { key: "time", label: "Time", needed: true, names: ["dateutc", "date", "time", "timestamp", "transactiontime", "exectime", "tradetime"] },
    { key: "symbol", label: "Market", needed: true, names: ["symbol", "market", "contract", "contracts", "pair"] },
    { key: "side", label: "Side (buy/sell)", needed: true, names: ["side", "direction", "type"] },
    { key: "price", label: "Price", needed: true, names: ["price", "execprice", "filledprice", "avgprice"] },
    { key: "qty", label: "Quantity in coins", needed: true, names: ["quantity", "qty", "execqty", "filledqty", "size"] },
    { key: "fee", label: "Fee in money", needed: false, names: ["fee", "fees", "commission", "execfee"] },
    { key: "pnl", label: "Realized profit (before fees)", needed: false, names: ["realizedprofit", "realizedpnl", "closedpnl"] },
  ],
};
export type Columns = Record<string, number>;

export function parseCsv(text: string): string[][] {
  const t = text.replace(/^\ufeff/, ""), head = t.slice(0, t.indexOf("\n") + 1 || t.length);
  const sep = head.split(";").length > head.split(",").length ? ";" : head.split("\t").length > head.split(",").length ? "\t" : ",";
  const rows: string[][] = [];
  let row: string[] = [], cell = "", quoted = false;
  const end = () => { row.push(cell); cell = ""; if (row.some((c) => c.trim() !== "")) rows.push(row); row = []; };
  for (let k = 0; k < t.length; k++) {
    const c = t[k]!;
    if (quoted) { if (c !== '"') cell += c; else if (t[k + 1] === '"') { cell += '"'; k++; } else quoted = false; }
    else if (c === '"') quoted = true;
    else if (c === sep) { row.push(cell); cell = ""; }
    else if (c === "\n") end();
    else if (c !== "\r") cell += c;
  }
  end();
  return rows;
}

export function guessColumns(head: string[], mode: Mode): Columns {
  const plain = head.map((h) => h.toLowerCase().replace(/[^a-z]/g, "")), got: Columns = {};
  for (const f of FIELDS[mode]) {
    const at = f.names.map((n) => plain.indexOf(n)).find((i) => i >= 0);
    if (at !== undefined) got[f.key] = at;
  }
  return got;
}

/** Year first, or milliseconds or seconds since 1970. Day/month orders are refused: they cannot be told apart. */
export function parseTime(text: string, utc: boolean): number {
  const s = text.trim();
  if (/^\d{10}(\d{3})?$/.test(s)) return Number(s) * (s.length === 10 ? 1000 : 1);
  const m = /^(\d{4})-(\d\d)-(\d\d)(?:[ T](\d\d):(\d\d)(?::(\d\d)(?:\.\d+)?)?)?\s*(Z|[+-]\d\d:?\d\d)?$/i.exec(s);
  if (!m) return NaN;
  const [, y, mo, d, h = "00", mi = "00", sec = "00", zone] = m;
  const iso = `${y}-${mo}-${d}T${h}:${mi}:${sec}`;
  return Date.parse(zone ? iso + (zone.length === 5 ? `${zone.slice(0, 3)}:${zone.slice(3)}` : zone.toUpperCase()) : utc ? `${iso}Z` : iso);
}

/** "1,234.5 USDT" or "1,5": NaN when there is no number. */
function number(text: string | undefined): number {
  let s = (text ?? "").trim().replace(/\s*[A-Za-z]+$/, "").replace(/\s/g, "");
  if (/^-?\d+,\d+$/.test(s)) s = s.replace(",", ".");
  else if (/^-?\d{1,3}(,\d{3})+(\.\d+)?$/.test(s)) s = s.replace(/,/g, "");
  return s === "" ? NaN : Number(s);
}
const sideOf = (s: string) => (/^\s*(buy|long|open long)/i.test(s) ? 1 : /^\s*(sell|short|open short)/i.test(s) ? -1 : 0);

export interface Imported { drafts: Draft[]; skipped: { line: number; why: string }[] }
const blank = { stop: null, setup: "", cost: 0, risked: null, followed: true, note: "" };

/** `rows` without the heading row; `known` turns an exchange's market name into the app's. */
export function importTrades(rows: string[][], columns: Columns, mode: Mode, utc: boolean, known: (name: string) => string | null): Imported {
  const skipped: Imported["skipped"] = [], drafts: Draft[] = [];
  const at = (row: string[], key: string) => (columns[key] === undefined ? "" : row[columns[key]!] ?? "");
  const market = (name: string) => { const s = name.trim().toUpperCase(); return known(s) ?? s.replace(/[^\p{L}\p{N}_]/gu, "").slice(0, 24); };
  const opt = (row: string[], key: string) => { const n = number(at(row, key)); return Number.isFinite(n) ? n : null; };

  if (mode === "trades") {
    rows.forEach((row, k) => {
      const symbol = market(at(row, "symbol")), way = sideOf(at(row, "side")), entry = number(at(row, "entry")), exit = number(at(row, "exit"));
      const opened = parseTime(at(row, "opened"), utc), closed = parseTime(at(row, "closed"), utc), stop = opt(row, "stop");
      const why = !symbol ? "no market" : !way ? "no side" : !(entry > 0) || !(exit > 0) ? "no entry or exit price" : !Number.isFinite(opened) ? "no time that can be read" : "";
      if (why) { skipped.push({ line: k + 2, why }); return; }
      const fine = stop !== null && stop > 0 && (way > 0 ? stop < entry : stop > entry);
      drafts.push({ ...blank, symbol, side: way > 0 ? "long" : "short", entry, exit, opened, closed: Number.isFinite(closed) ? Math.max(closed, opened) : opened,
        stop: fine ? stop : null, pnl: opt(row, "pnl"), fee: opt(row, "fee"), setup: at(row, "setup").trim().slice(0, 40), note: at(row, "note").trim().slice(0, 500) });
    });
    return { drafts, skipped };
  }

  const fills = rows.flatMap((row, k) => {
    const time = parseTime(at(row, "time"), utc), symbol = market(at(row, "symbol")), way = sideOf(at(row, "side")), price = number(at(row, "price")), qty = Math.abs(number(at(row, "qty")));
    const why = !Number.isFinite(time) ? "no time that can be read" : !symbol ? "no market" : !way ? "no side" : !(price > 0) || !(qty > 0) ? "no price or quantity" : "";
    if (why) { skipped.push({ line: k + 2, why }); return []; }
    return [{ time, symbol, way, price, qty, fee: Math.abs(opt(row, "fee") ?? 0), pnl: opt(row, "pnl"), line: k }];
  });
  // Exports come newest first or oldest first; within one second the file's own order, read the same way, decides.
  const newestFirst = fills.length > 1 && fills[0]!.time > fills[fills.length - 1]!.time;
  fills.sort((a, b) => a.time - b.time || (newestFirst ? b.line - a.line : a.line - b.line));

  interface Open { way: number; held: number; in: number; inQty: number; out: number; outQty: number; fee: number; pnl: number | null; opened: number; closed: number }
  const open = new Map<string, Open>();
  const finish = (symbol: string, o: Open, done: boolean) => {
    const entry = o.in / o.inQty, exit = done ? o.out / o.outQty : null;
    // An open position has no result yet; a closed one takes the exchange's own figure when the file has it.
    const gross = o.pnl ?? (exit === null ? null : o.way * (exit - entry) * o.outQty);
    drafts.push({ ...blank, symbol, side: o.way > 0 ? "long" : "short", entry, exit, opened: o.opened, closed: done ? o.closed : null, pnl: done && gross !== null ? gross - o.fee : null, fee: o.fee });
  };
  for (const f of fills) {
    let left = f.qty;
    while (left > 1e-12) {
      let o = open.get(f.symbol);
      if (!o) { o = { way: f.way, held: 0, in: 0, inQty: 0, out: 0, outQty: 0, fee: 0, pnl: null, opened: f.time, closed: f.time }; open.set(f.symbol, o); }
      const adds = f.way === o.way, take = adds ? left : Math.min(left, o.held), share = take / f.qty;
      o.fee += f.fee * share;
      if (adds) { o.in += f.price * take; o.inQty += take; o.held += take; }
      else {
        o.out += f.price * take; o.outQty += take; o.held -= take; o.closed = f.time;
        if (f.pnl !== null) o.pnl = (o.pnl ?? 0) + f.pnl; // the closing part of a fill carries its whole realized profit
      }
      left -= take;
      if (!adds && o.held <= o.inQty * 1e-9) { finish(f.symbol, o, true); open.delete(f.symbol); }
    }
  }
  for (const [symbol, o] of open) finish(symbol, o, false);
  drafts.sort((a, b) => a.opened - b.opened);
  return { drafts, skipped };
}
