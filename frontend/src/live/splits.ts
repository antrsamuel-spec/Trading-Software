/**
 * Stock splits (D-146): older prices converted, so that a split does not look like a crash. The same rules as the engine
 * (src/tradinglab/splits.py), which sends its table along with the list of markets.
 *
 * Binance pauses a contract, multiplies the positions and divides the price, but leaves its old candles as they were.
 * Everything here works on rows as Binance sends them: [open time, open, high, low, close, volume, close time, volume in
 * dollars, trades, bought, bought in dollars, …]. Prices before a split are multiplied by old/new, sizes by new/old.
 */
export interface Split { symbol: string; /** First trade at the new price, in seconds. */ time: number; new: number; old: number; /** Recognised in the candles, not in the table. */ found: boolean }
export type Kline = (string | number)[];
/** Loads candles of `step` minutes from a moment (ms) on, as the exchange sends them. */
export type Ask = (interval: "5m" | "15m", from: number, count: number) => Promise<Kline[]>;

const RATIOS = [1.5, 2, 2.5, 3, 4, 5, 6, 7, 8, 9, 10, 12, 15, 20, 25, 30, 40, 50, 60, 75, 80, 100];
const SMALLEST_GAP = 1.4, TOLERANCE = 0.15, HOUR = 3_600_000;
const NONE: readonly Split[] = [];

const known = new Map<string, Split[]>(), looked = new Set<string>();
let shares: ReadonlySet<string> = new Set(), checked = Infinity;

/** Called when the list of markets arrives. `symbols`: the contracts that follow something with shares. */
export function setSplits(list: readonly Split[] | undefined, checkedUntil: number | undefined, symbols: ReadonlySet<string>): void {
  known.clear(); looked.clear();
  for (const s of list ?? []) known.set(s.symbol, [...(known.get(s.symbol) ?? []), s].sort((a, b) => a.time - b.time));
  shares = symbols; checked = (checkedUntil ?? Infinity) * 1000;
}
export const splitsOf = (binance: string): readonly Split[] => known.get(binance) ?? NONE;

/** What a price of the past is multiplied by. `end` in ms: a candle counts with its end. */
export function factorAt(binance: string, end: number): number {
  let f = 1;
  for (const s of splitsOf(binance)) if (end <= s.time * 1000) f *= s.old / s.new;
  return f;
}

/** [new, old] for a price that is `jump` times the price before, or null if no usual split fits. */
export function nearestRatio(jump: number): [number, number] | null {
  const size = Math.max(jump, 1 / jump);
  if (!(jump > 0) || !(size >= SMALLEST_GAP) || !Number.isFinite(size)) return null;
  const ratio = RATIOS.reduce((a, r) => (Math.abs(Math.log(size / r)) < Math.abs(Math.log(size / a)) ? r : a));
  return Math.abs(size / ratio - 1) > TOLERANCE ? null : jump > 1 ? [1, ratio] : [ratio, 1];
}

/** Candles after which the price starts somewhere else entirely. */
const steps = (rows: readonly Kline[]): number[] => rows.slice(1).flatMap((r, i) => { const j = Number(r[1]) / Number(rows[i]![4]); return Math.max(j, 1 / j) >= SMALLEST_GAP ? [i] : []; });

/** The last split inside these candles: a step between two of them, after one without a trade. */
export function findSplit(symbol: string, rows: readonly Kline[]): Split | null {
  for (const i of steps(rows).reverse()) {
    const ratio = nearestRatio(Number(rows[i + 1]![1]) / Number(rows[i]![4]));
    if (ratio && Number(rows[i]![5]) === 0 && Number(rows[i + 1]![5]) > 0) return { symbol, time: Number(rows[i + 1]![0]) / 1000, new: ratio[0], old: ratio[1], found: true };
  }
  return null;
}
function remember(s: Split | null): void {
  if (!s || splitsOf(s.symbol).some((x) => Math.abs(x.time - s.time) < 86_400)) return;
  known.set(s.symbol, [...splitsOf(s.symbol), s].sort((a, b) => a.time - b.time));
}

const scaled = (r: Kline, f: number): Kline => r.map((v, i) => (i >= 1 && i <= 4 ? Number(v) * f : i === 5 || i === 9 ? Number(v) / f : v));
const holds = (binance: string, r: Kline, step: number): boolean => splitsOf(binance).some((s) => Number(r[0]) < s.time * 1000 && s.time * 1000 < Number(r[0]) + step);

/** Converts what lies before a split. A candle of up to an hour that holds the first new price is new: trading was paused before it. */
export function convert(binance: string, step: number, rows: Kline[]): Kline[] {
  const last = splitsOf(binance).at(-1);
  if (!last || !rows.length || Number(rows[0]![0]) + step > last.time * 1000) return rows;
  return rows.map((r) => { const f = factorAt(binance, Number(r[0]) + step); return f === 1 ? r : scaled(r, f); });
}

/** A long candle with old and new prices in it, put together again from short ones. */
async function rebuilt(binance: string, r: Kline, step: number, ask: Ask): Promise<Kline> {
  const from = Number(r[0]), parts = convert(binance, 900_000, (await ask("15m", from, step / 900_000)).filter((p) => Number(p[0]) < from + step));
  if (!parts.length) return r;
  const sum = (i: number) => parts.reduce((a, p) => a + Number(p[i]), 0), all = (i: number) => parts.map((p) => Number(p[i]));
  return [r[0]!, parts[0]![1]!, Math.max(...all(2)), Math.min(...all(3)), parts.at(-1)![4]!, sum(5), r[6]!, r[7]!, r[8]!, sum(9), ...r.slice(10)];
}

/**
 * Candles on one scale of prices. For contracts with shares it also looks for a split that the table does not know yet:
 * where the price jumps, five-minute candles of these hours decide (once a day and market).
 */
export async function oneScale(binance: string, step: number, rows: Kline[], ask: Ask): Promise<Kline[]> {
  if (shares.has(binance) && rows.length) {
    const recent = rows.filter((r) => Number(r[0]) + step > checked), odd = new Set<number>();
    for (const i of steps(recent)) odd.add(Number(recent[i]![0]));
    if (step > HOUR) for (const r of recent) if (Number(r[2]) / Number(r[3]) >= SMALLEST_GAP) odd.add(Number(r[0]));
    for (const at of odd) {
      const key = `${binance}:${Math.floor(at / 86_400_000)}`;
      if (looked.has(key)) continue;
      looked.add(key);
      // Two days of five-minute candles at most: enough for a daily candle and the first one after it.
      try { remember(findSplit(binance, await ask("5m", at, Math.min(576, Math.max(48, Math.ceil((2 * step) / 300_000)))))); } catch { looked.delete(key); }
    }
  }
  if (!splitsOf(binance).length) return rows;
  const out = convert(binance, step, rows);
  if (step <= HOUR) return out;
  return Promise.all(out.map((r, i) => (holds(binance, r, step) ? rebuilt(binance, rows[i]!, step, ask) : r)));
}

/** The numbers of the last 24 hours in the hours after a split: what belongs to the old price is converted. */
export function convertDay(binance: string, price: number, value: number, now: number): number {
  const s = splitsOf(binance).at(-1);
  if (!s || now - s.time * 1000 > 86_400_000 || !(value > 0)) return value;
  const f = s.old / s.new, off = (v: number) => Math.abs(Math.log(v / price));
  return off(value * f) < off(value) ? value * f : value;
}
export const splitText = (s: Split): string => `${s.new} for ${s.old}`;
