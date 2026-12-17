/** Trade list, seconds and trade-count bars, and the order ladder of the Orderbook chart (D-099). */

export interface Trade {
  id: number;
  /** Exchange time (ms) */
  t: number;
  p: number;
  q: number;
  /** true = a seller hit the bid */
  sell: boolean;
}

export type BarMode = { kind: "time"; ms: number } | { kind: "ticks"; n: number };

export const BAR_MODES: { id: string; label: string; mode: BarMode }[] = [
  { id: "1s", label: "1 second", mode: { kind: "time", ms: 1000 } },
  { id: "5s", label: "5 seconds", mode: { kind: "time", ms: 5000 } },
  { id: "15s", label: "15 seconds", mode: { kind: "time", ms: 15000 } },
  { id: "30s", label: "30 seconds", mode: { kind: "time", ms: 30000 } },
  { id: "50t", label: "50 trades", mode: { kind: "ticks", n: 50 } },
  { id: "200t", label: "200 trades", mode: { kind: "ticks", n: 200 } },
  { id: "1000t", label: "1,000 trades", mode: { kind: "ticks", n: 1000 } },
];

export const barMode = (id: string): BarMode => (BAR_MODES.find((m) => m.id === id) ?? BAR_MODES[1]!).mode;

export interface TapeBar { time: number; open: number; high: number; low: number; close: number; buy: number; sell: number; n: number }

const MAX_BARS = 5000;
/** At most this many empty bars are filled in after a pause. */
const MAX_FILL = 120;

export class TapeBars {
  readonly bars: TapeBar[] = [];
  /** Set when the chart has to load every bar again (at the start, and after old bars were dropped). */
  reload = true;
  /** Index of the first bar changed since the last `takeChanged`. */
  private dirty = 0;

  constructor(readonly mode: BarMode) {}

  add(tr: Trade): void {
    const m = this.mode;
    const last = this.bars[this.bars.length - 1];
    if (m.kind === "time") {
      const time = (Math.floor(tr.t / m.ms) * m.ms) / 1000;
      if (last && time < last.time) return;   // a straggler of a finished bar
      if (last && time > last.time) {
        // Bars without a trade are flat at the last price, so equal distance means equal time.
        const step = m.ms / 1000;
        for (let t = Math.max(last.time + step, time - step * MAX_FILL); t < time; t += step) {
          this.push({ time: t, open: last.close, high: last.close, low: last.close, close: last.close, buy: 0, sell: 0, n: 0 });
        }
      }
      if (last && last.time === time) this.merge(last, tr); else this.push(fresh(time, tr));
    } else if (last && last.n < m.n) this.merge(last, tr);
    // Chart times must rise: two bars that start in the same millisecond are placed one millisecond apart.
    else this.push(fresh(last ? Math.max(tr.t, Math.round(last.time * 1000) + 1) / 1000 : tr.t / 1000, tr));
  }

  /** Bars to redraw since the last call. */
  takeChanged(): TapeBar[] {
    const out = this.bars.slice(this.dirty);
    this.dirty = this.bars.length;
    return out;
  }

  private merge(b: TapeBar, tr: Trade): void {
    b.close = tr.p;
    b.high = Math.max(b.high, tr.p);
    b.low = Math.min(b.low, tr.p);
    if (tr.sell) b.sell += tr.q; else b.buy += tr.q;
    b.n += 1;
    this.dirty = Math.min(this.dirty, this.bars.length - 1);
  }

  private push(b: TapeBar): void {
    this.dirty = Math.min(this.dirty, this.bars.length);
    this.bars.push(b);
    if (this.bars.length > MAX_BARS) { this.bars.splice(0, 500); this.dirty = 0; this.reload = true; }
  }
}

function fresh(time: number, tr: Trade): TapeBar {
  return { time, open: tr.p, high: tr.p, low: tr.p, close: tr.p, buy: tr.sell ? 0 : tr.q, sell: tr.sell ? tr.q : 0, n: 1 };
}

export interface LadderRow { index: number; price: number; bid: number; ask: number; bought: number; sold: number }

/** Row number of a price. */
export const rowIndex = (price: number, row: number): number => Math.floor(price / row + 1e-6);

/** `count` price rows, highest first, around row `centre`, with waiting orders and traded volume. */
export function ladder(bids: ReadonlyMap<number, number>, asks: ReadonlyMap<number, number>,
  traded: ReadonlyMap<number, { buy: number; sell: number }>, row: number, centre: number, count: number): LadderRow[] {
  const top = centre + Math.floor(count / 2);
  const rows: LadderRow[] = Array.from({ length: count }, (_, i) =>
    ({ index: top - i, price: Math.round((top - i) * row * 1e8) / 1e8, bid: 0, ask: 0, bought: 0, sold: 0 }));
  const at = (p: number) => rows[top - rowIndex(p, row)];
  for (const [p, q] of bids) { const r = at(p); if (r) r.bid += q; }
  for (const [p, q] of asks) { const r = at(p); if (r) r.ask += q; }
  for (const [p, v] of traded) { const r = at(p); if (r) { r.bought += v.buy; r.sold += v.sell; } }
  return rows;
}

/** Bought and sold (coins) and trades per second over the last `ms`. */
export function flow(trades: readonly Trade[], now: number, ms: number): { buy: number; sell: number; perSecond: number } {
  let buy = 0, sell = 0, n = 0;
  for (let i = trades.length - 1; i >= 0 && trades[i]!.t > now - ms; i--) {
    const t = trades[i]!;
    if (t.sell) sell += t.q; else buy += t.q;
    n += 1;
  }
  return { buy, sell, perSecond: n / (ms / 1000) };
}
