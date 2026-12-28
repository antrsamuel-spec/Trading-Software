/**
 * The maths behind SEAS, LEAD, LIKE and PAIR (D-149). Pure functions on candles, so they are tested without a browser.
 * Every one of them also says what chance would show, because each looks through many hours, markets or old charts.
 * Moves are in percent. Series contain complete candles only.
 */
import { align, type Candle } from "./compare";

const DAY = 86_400, HOUR = 3600;
const mean = (v: readonly number[]): number => (v.length ? v.reduce((a, x) => a + x, 0) / v.length : 0);
const variance = (v: readonly number[]): number => { const m = mean(v); return v.length > 1 ? v.reduce((a, x) => a + (x - m) ** 2, 0) / (v.length - 1) : 0; };
export const deviation = (v: readonly number[]): number => Math.sqrt(variance(v));
/** Correlation; null without movement. */
export function linked(a: readonly number[], b: readonly number[]): number | null {
  const n = Math.min(a.length, b.length), x = mean(a.slice(0, n)), y = mean(b.slice(0, n));
  let ab = 0, aa = 0, bb = 0;
  for (let i = 0; i < n; i++) { const p = a[i]! - x, q = b[i]! - y; ab += p * q; aa += p * p; bb += q * q; }
  return n > 2 && aa > 0 && bb > 0 ? ab / Math.sqrt(aa * bb) : null;
}
/** How many of `n` coin throws with chance `p` come up at most in 95 of 100 rounds. */
export function luckyAtMost(n: number, p: number, sure = 0.95): number {
  let term = (1 - p) ** n, sum = term, k = 0;
  while (sum < sure && k < n) { term *= ((n - k) / (k + 1)) * (p / (1 - p)); sum += term; k++; }
  return k;
}

// ---- SEAS: hours, weekdays and months ----------------------------------------------------------------------------------------
export interface Cell { count: number; /** Average move, percent. */ mean: number; /** Standard error of it. */ error: number; /** Share of rises. */ up: number; /** Average size of the move, up or down. */ size: number; /** Average dollars traded. */ volume: number }
const cellOf = (moves: readonly number[], volume: readonly number[]): Cell => ({ count: moves.length, mean: mean(moves), error: moves.length > 1 ? deviation(moves) / Math.sqrt(moves.length) : 0,
  up: moves.length ? moves.filter((m) => m > 0).length / moves.length : 0, size: mean(moves.map(Math.abs)), volume: mean(volume) });
export interface Seasons { /** [weekday, Monday first][hour] */ cells: Cell[][]; hours: Cell[]; days: Cell[]; all: Cell; /** Cells further from the average than 1.96 errors. */ standOut: number; luck: number; luckHigh: number;
  /** How alike the pattern of the first half and of the second half are: 1 the same, 0 nothing in common. */ repeats: { mean: number | null; size: number | null; chance: number } }

/** Weekday (Monday = 0) and hour of a moment, on the clock that is `shift` seconds ahead of world time. */
export const slotOf = (time: number, shift: number): { day: number; hour: number } => { const t = time + shift; return { day: (Math.floor(t / DAY) + 3) % 7, hour: Math.floor((t % DAY) / HOUR) }; };

export function seasons(hourly: readonly Candle[], clock: (seconds: number) => number): Seasons | null {
  if (hourly.length < 24 * 28) return null;
  const grid = () => Array.from({ length: 7 }, () => Array.from({ length: 24 }, () => [] as number[])), moves = grid(), volume = grid(), halves = [grid(), grid()], middle = Math.floor(hourly.length / 2);
  hourly.forEach((c, k) => {
    const { day, hour } = slotOf(c.time, clock(c.time)), m = (c.close / c.open - 1) * 100;
    if (!Number.isFinite(m)) return;
    moves[day]![hour]!.push(m); volume[day]![hour]!.push(c.volume ?? 0); halves[k < middle ? 0 : 1]![day]![hour]!.push(m);
  });
  const cells = moves.map((row, d) => row.map((m, h) => cellOf(m, volume[d]![h]!))), all = cellOf(moves.flat(2), volume.flat(2));
  const hours = Array.from({ length: 24 }, (_, h) => cellOf(moves.flatMap((r) => r[h]!), volume.flatMap((r) => r[h]!))), days = moves.map((r, d) => cellOf(r.flat(), volume[d]!.flat()));
  const seen = cells.flat().filter((c) => c.count > 2), standOut = seen.filter((c) => c.error > 0 && Math.abs(c.mean - all.mean) > 1.96 * c.error).length;
  const pairs = halves[0]!.flatMap((r, d) => r.flatMap((a, h) => { const b = halves[1]![d]![h]!; return a.length && b.length ? [[a, b] as const] : []; }));
  const of = (f: (v: readonly number[]) => number) => linked(pairs.map(([a]) => f(a)), pairs.map(([, b]) => f(b)));
  return { cells, hours, days, all, standOut, luck: seen.length * 0.05, luckHigh: luckyAtMost(seen.length, 0.05), repeats: { mean: of(mean), size: of((v) => mean(v.map(Math.abs))), chance: 2 / Math.sqrt(Math.max(pairs.length, 1)) } };
}

export interface Months { years: { year: number; months: (number | null)[]; total: number }[]; average: { mean: number; up: number; count: number; error: number }[]; /** The month that has not ended: [year, month]. */ open: [number, number] }
/** Change of every calendar month from daily candles (UTC), in percent. The first month counts only if it was traded from its first day. */
export function monthly(daily: readonly Candle[], now: number): Months | null {
  if (daily.length < 60) return null;
  const by = new Map<string, { open: number; close: number }>(), first = new Date(daily[0]!.time * 1000), open: [number, number] = [new Date(now).getUTCFullYear(), new Date(now).getUTCMonth()];
  for (const c of daily) { const d = new Date(c.time * 1000), key = `${d.getUTCFullYear()}-${d.getUTCMonth()}`, m = by.get(key); if (m) m.close = c.close; else by.set(key, { open: c.open, close: c.close }); }
  if (first.getUTCDate() > 1) by.delete(`${first.getUTCFullYear()}-${first.getUTCMonth()}`);
  const years: Months["years"] = [];
  for (let y = first.getUTCFullYear(); y <= open[0]; y++) {
    const months = Array.from({ length: 12 }, (_, m) => { const x = by.get(`${y}-${m}`); return x ? (x.close / x.open - 1) * 100 : null; });
    if (months.some((m) => m !== null)) years.push({ year: y, months, total: (months.reduce<number>((a, m) => a * (1 + (m ?? 0) / 100), 1) - 1) * 100 });
  }
  const average = Array.from({ length: 12 }, (_, m) => { const v = years.flatMap((y) => (y.months[m] === null || (y.year === open[0] && m === open[1]) ? [] : [y.months[m]!])); return { mean: mean(v), up: v.filter((x) => x > 0).length, count: v.length, error: v.length > 1 ? deviation(v) / Math.sqrt(v.length) : 0 }; });
  return { years, average, open };
}

// ---- LEAD: who moves first -------------------------------------------------------------------------------------------------------
export interface Lag { /** Candles by which the second market comes later; below zero it comes first. */ lag: number; value: number; error: number }
/** Changes from close to close in percent; jumps over more than one candle are left out, single wild ones cut at 6 times the usual size. */
export function calmChanges(series: readonly Candle[], step: number): (number | null)[] {
  const raw = series.map((c, i) => (i && c.time - series[i - 1]!.time === step ? Math.log(c.close / series[i - 1]!.close) * 100 : null)), size = raw.flatMap((x) => (x === null ? [] : [Math.abs(x)])).sort((a, b) => a - b);
  const most = 6 * 1.4826 * (size[Math.floor(size.length / 2)] ?? 0) || Infinity;
  return raw.map((x) => (x === null ? null : Math.max(-most, Math.min(most, x))));
}
const BLOCKS = 20;
/** Correlation of `a` with `b` some candles later, for every lag up to `most`. The error comes from the differences between 20 stretches of time. */
export function lagged(a: readonly (number | null)[], b: readonly (number | null)[], most: number): Lag[] {
  const n = Math.min(a.length, b.length), out: Lag[] = [];
  for (let lag = -most; lag <= most; lag++) {
    const x: number[] = [], y: number[] = [], block: number[] = [];
    for (let i = Math.max(0, -lag); i < n - Math.max(0, lag); i++) { const p = a[i], q = b[i + lag]; if (p != null && q != null) { x.push(p); y.push(q); block.push(Math.floor((i / n) * BLOCKS)); } }
    const parts: number[] = [];
    for (let k = 0; k < BLOCKS; k++) { const from = block.indexOf(k), to = block.lastIndexOf(k); if (from >= 0 && to - from > 20) { const r = linked(x.slice(from, to + 1), y.slice(from, to + 1)); if (r !== null) parts.push(r); } }
    out.push({ lag, value: linked(x, y) ?? 0, error: parts.length > 4 ? deviation(parts) / Math.sqrt(parts.length) : 1 });
  }
  return out;
}
export interface Follow { count: number; /** Smallest move of the leader that counts, percent. */ from: number; /** Average move of the other market in the same candle, and in the next one, in the leader's direction. */ same: number; next: number; error: number }
/** After the largest moves of `a` (the top `share` of all candles): what `b` did in the next candle, counted in the direction of `a`. */
export function follow(a: readonly (number | null)[], b: readonly (number | null)[], share = 0.05): Follow | null {
  const size = a.flatMap((x) => (x === null ? [] : [Math.abs(x)])).sort((p, q) => q - p), from = size[Math.floor(size.length * share)] ?? 0;
  if (!(from > 0)) return null;
  const next: number[] = [], same: number[] = [];
  for (let i = 0; i < Math.min(a.length, b.length) - 1; i++) { const x = a[i], now = b[i], then = b[i + 1]; if (x != null && now != null && then != null && Math.abs(x) >= from) { next.push(Math.sign(x) * then); same.push(Math.sign(x) * now); } }
  return next.length < 20 ? null : { count: next.length, from, same: mean(same), next: mean(next), error: deviation(next) / Math.sqrt(next.length) };
}
export interface LeadRow { /** At the same time. */ together: number; /** The main market first, the other one candle later. */ leads: number; /** The other way round. */ follows: number; net: number; error: number }
export function leadRow(main: readonly Candle[], other: readonly Candle[], step: number): LeadRow | null {
  const [a, b] = align([main, other]);
  if (!a || a.length < 300) return null;
  const l = lagged(calmChanges(a, step), calmChanges(b!, step), 1);
  return { together: l[1]!.value, leads: l[2]!.value, follows: l[0]!.value, net: l[2]!.value - l[0]!.value, error: Math.hypot(l[2]!.error, l[0]!.error) };
}

// ---- LIKE: times that looked like this one ----------------------------------------------------------------------------------------
export interface Match { /** Index of the last candle of the old stretch. */ at: number; /** 0: the same shape. */ distance: number; /** What followed, percent, in swings of today: [0] is the first candle after it. */ after: number[] }
/** Logarithms, and the sum of the squared changes up to each candle. */
export interface Ready { log: Float64Array; square: Float64Array }
export function readySeries(close: readonly number[]): Ready {
  const log = Float64Array.from(close, Math.log), square = new Float64Array(close.length);
  for (let i = 1; i < log.length; i++) square[i] = square[i - 1]! + (log[i]! - log[i - 1]!) ** 2;
  return { log, square };
}
/** Usual size of one change in the `length` candles that end at `at`. */
const swing = (r: Ready, at: number, length: number): number => Math.sqrt((r.square[at]! - r.square[at - length]!) / length);

/**
 * The `most` stretches of `length` candles whose shape was closest to the one that ends at `end`. A shape is the way of the price
 * since the start of the stretch, measured in its own swings, so that a quiet and a wild time can look alike. Two stretches
 * found lie at least half a length apart. Only stretches that end at `last` or earlier: what followed them was known at `end`.
 */
export function similar(r: Ready, end: number, length: number, ahead: number, most: number, last = end - ahead): Match[] {
  const now = swing(r, end, length), scale = now * Math.sqrt(length), found: { at: number; d: number }[] = [];
  if (!(now > 0) || end < length) return [];
  const shape = new Float64Array(length);
  for (let i = 0; i < length; i++) shape[i] = (r.log[end - length + 1 + i]! - r.log[end - length]!) / scale;
  const keep = most * 4;       // some of them will be neighbours of a better one
  let worst = Infinity;
  for (let at = length; at <= last; at++) {
    const s = swing(r, at, length) * Math.sqrt(length);
    if (!(s > 0)) continue;
    const from = r.log[at - length]!;
    let d = 0;
    for (let i = 0; i < length && d < worst; i++) d += ((r.log[at - length + 1 + i]! - from) / s - shape[i]!) ** 2;
    if (d >= worst) continue;
    const near = found.findIndex((f) => at - f.at < length / 2);
    if (near >= 0) { if (found[near]!.d <= d) continue; found.splice(near, 1); }
    found.push({ at, d });
    if (found.length > keep) { found.sort((a, b) => a.d - b.d); found.pop(); found.sort((a, b) => a.at - b.at); }
    if (found.length === keep) worst = Math.max(...found.map((f) => f.d));
  }
  return found.sort((a, b) => a.d - b.d).slice(0, most).map(({ at, d }) => {
    const factor = now / swing(r, at, length);
    return { at, distance: Math.sqrt(d / length), after: Array.from({ length: ahead }, (_, j) => (r.log[at + 1 + j]! - r.log[at]!) * factor * 100) };
  });
}
export interface LikeRecord { tries: number; /** How often the direction was right. */ right: number; /** What chance reaches in 95 of 100 rounds. */ chance: number; /** Share of rises among all tries: what "always up" would have scored. */ up: number; link: number | null; /** Average move in the direction it named, percent. */ earned: number; error: number;
  /** Share of the tries that ended within the range of all stretches found, and what an exact range would reach. */ inside: number; fair: number }
/** How good the method was: the same search at many past moments, each with only the candles before it. */
export function likeRecord(r: Ready, length: number, ahead: number, most: number, tries = 200): LikeRecord | null {
  const n = r.log.length, from = Math.max(length * 8, Math.floor(n * 0.4)), to = n - ahead - 1, step = Math.max(ahead, Math.floor((to - from) / tries)), said: number[] = [], was: number[] = [];
  let inside = 0, fair = 0;
  for (let at = from; at <= to; at += step) {
    const m = similar(r, at, length, ahead, most);
    if (m.length < Math.min(5, most)) continue;
    const ends = m.map((x) => x.after[ahead - 1]!), real = (r.log[at + ahead]! - r.log[at]!) * 100;
    said.push(mean(ends));
    was.push(real);
    if (real >= Math.min(...ends) && real <= Math.max(...ends)) inside++;
    fair += (ends.length - 1) / (ends.length + 1);       // a further value of the same kind lies inside this often
  }
  if (said.length < 20) return null;
  const right = said.filter((s, i) => s * was[i]! > 0).length, earned = said.map((s, i) => Math.sign(s) * was[i]!), k = said.length;
  return { tries: k, right: right / k, chance: luckyAtMost(k, 0.5) / k, up: was.filter((w) => w > 0).length / k, link: linked(said, was), earned: mean(earned), error: deviation(earned) / Math.sqrt(k), inside: inside / k, fair: fair / k };
}

// ---- PAIR: two markets that belong together ------------------------------------------------------------------------------------------
/** a = alpha + beta b, by least squares. */
export function fit(b: readonly number[], a: readonly number[]): { alpha: number; beta: number } | null {
  const x = mean(b), y = mean(a);
  let xy = 0, xx = 0;
  for (let i = 0; i < a.length; i++) { xy += (b[i]! - x) * (a[i]! - y); xx += (b[i]! - x) ** 2; }
  return xx > 0 ? { alpha: y - (xy / xx) * x, beta: xy / xx } : null;
}
/**
 * Does it come back to its middle? Dickey-Fuller test with one lag: change(t) = c + rho * level(t-1) + g * change(t-1).
 * `t` is rho in its standard errors: far below zero means it comes back. `half` is the time until half of a distance is gone.
 */
export function returning(level: readonly number[]): { t: number; half: number | null } | null {
  const n = level.length - 2;
  if (n < 50) return null;
  // Three columns: 1, level before, change before. Normal equations, solved by elimination.
  const s = Array.from({ length: 3 }, () => [0, 0, 0, 0]), row = (i: number) => [1, level[i + 1]!, level[i + 1]! - level[i]!], y = (i: number) => level[i + 2]! - level[i + 1]!;
  for (let i = 0; i < n; i++) { const v = row(i), z = y(i); for (let p = 0; p < 3; p++) { for (let q = 0; q < 3; q++) s[p]![q]! += v[p]! * v[q]!; s[p]![3]! += v[p]! * z; } }
  const inverse = invert3(s.map((r) => r.slice(0, 3)));
  if (!inverse) return null;
  const w = inverse.map((r) => r.reduce((a, v, k) => a + v * s[k]![3]!, 0));
  let left = 0;
  for (let i = 0; i < n; i++) { const v = row(i); left += (y(i) - v.reduce((a, x, k) => a + x * w[k]!, 0)) ** 2; }
  const error = Math.sqrt((left / (n - 3)) * inverse[1]![1]!), rho = w[1]!;
  return error > 0 ? { t: rho / error, half: rho < 0 && rho > -1 ? Math.log(0.5) / Math.log(1 + rho) : null } : null;
}
function invert3(m: number[][]): number[][] | null {
  const a = m.map((r, i) => [...r, ...[0, 1, 2].map((k) => (k === i ? 1 : 0))]);
  for (let c = 0; c < 3; c++) {
    let p = c;
    for (let r = c + 1; r < 3; r++) if (Math.abs(a[r]![c]!) > Math.abs(a[p]![c]!)) p = r;
    if (Math.abs(a[p]![c]!) < 1e-14) return null;
    [a[c], a[p]] = [a[p]!, a[c]!];
    const d = a[c]![c]!;
    for (let k = 0; k < 6; k++) a[c]![k]! /= d;
    for (let r = 0; r < 3; r++) if (r !== c) { const f = a[r]![c]!; for (let k = 0; k < 6; k++) a[r]![k]! -= f * a[c]![k]!; }
  }
  return a.map((r) => r.slice(3));
}
/** Two markets fitted to each other: below this the link is stronger than what two unrelated prices show in 95 of 100 cases (MacKinnon, two markets). */
export const BELONG = -3.34;
/** One series whose weights are already fixed (the unseen part). */
export const RETURNS = -2.86;

export interface PairView { times: number[]; beta: number; /** First candle of the unseen part. */ cut: number; /** Distance between the two, percent, with the weights of the first part. */ gap: number[]; /** Distance in standard deviations of the last `window` candles. */ z: (number | null)[];
  first: { t: number; half: number | null } | null; rest: { t: number; half: number | null } | null; link: number | null }
/** Weights from the first 60 % only; the rest shows whether the link lasted. */
export function pairView(a: readonly Candle[], b: readonly Candle[], window: number): PairView | null {
  const [x, y] = align([a, b]);
  if (!x || x.length < Math.max(200, window * 3)) return null;
  const p = x.map((c) => Math.log(c.close)), q = y!.map((c) => Math.log(c.close)), cut = Math.floor(p.length * 0.6), f = fit(q.slice(0, cut), p.slice(0, cut));
  if (!f) return null;
  const gap = p.map((v, i) => (v - f.alpha - f.beta * q[i]!) * 100), z = distances(gap, window);
  return { times: x.map((c) => c.time), beta: f.beta, cut, gap, z, first: returning(gap.slice(0, cut)), rest: returning(gap.slice(cut)), link: linked(p.slice(1).map((v, i) => v - p[i]!), q.slice(1).map((v, i) => v - q[i]!)) };
}
/** Distance from the average of the last `window` values, in their standard deviations. */
export function distances(v: readonly number[], window: number): (number | null)[] {
  const out: (number | null)[] = [];
  let sum = 0, square = 0;
  for (let i = 0; i < v.length; i++) {
    sum += v[i]!; square += v[i]! ** 2;
    if (i >= window) { sum -= v[i - window]!; square -= v[i - window]! ** 2; }
    const m = sum / window, s = Math.sqrt(Math.max(0, (square - window * m * m) / (window - 1)));
    out.push(i >= window - 1 && s > 1e-9 ? (v[i]! - m) / s : null);
  }
  return out;
}
export interface Stretch { count: number; right: number; mean: number; error: number }
export interface PairTest { from: number; first: Stretch | null; rest: Stretch | null }
/**
 * Every time the distance reached `from` standard deviations: how far the two came together again within `hold` candles.
 * Result per dollar of both positions together (a bought, beta times as much of b sold, or the other way round), percent, before costs.
 */
export function pairTests(v: PairView, hold: number, levels = [1.5, 2, 2.5, 3]): PairTest[] {
  const gross = 1 + Math.abs(v.beta), n = v.gap.length;
  return levels.map((from) => {
    const done: { at: number; r: number }[] = [];
    for (let i = 1; i < n - hold - 1; i++) {
      const z = v.z[i], before = v.z[i - 1];
      if (z == null || before == null || Math.abs(z) < from || Math.abs(before) >= from) continue;
      done.push({ at: i, r: (-Math.sign(z) * (v.gap[i + 1 + hold]! - v.gap[i + 1]!)) / gross });   // in at the next candle, out after `hold`
      i += hold;
    }
    const part = (rows: typeof done): Stretch | null => (rows.length < 5 ? null : { count: rows.length, right: rows.filter((x) => x.r > 0).length / rows.length, mean: mean(rows.map((x) => x.r)), error: deviation(rows.map((x) => x.r)) / Math.sqrt(rows.length) });
    return { from, first: part(done.filter((d) => d.at + hold + 1 < v.cut)), rest: part(done.filter((d) => d.at >= v.cut)) };
  });
}
