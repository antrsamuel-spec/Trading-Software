/** Made-up figures for the demos on the page that presents OBRIUM (D-199). None of them is market data. */

/** A small seeded generator, so that every visit shows the same example. */
export function seeded(seed: number): () => number {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export interface Row { price: number; sold: number; bought: number }
export interface DemoCandle { open: number; close: number; high: number; low: number; rows: Row[] }

/** Candles with what was sold and bought at each price, highest price first. Prices are whole steps. */
export function makeCandles(seed: number, count: number): DemoCandle[] {
  const r = seeded(seed), out: DemoCandle[] = [];
  let open = 100;
  for (let i = 0; i < count; i++) {
    const close = open + Math.round((r() - 0.47) * 8), high = Math.max(open, close) + Math.round(r() * 2), low = Math.min(open, close) - Math.round(r() * 2);
    const rows: Row[] = [], busy = low + Math.round(r() * (high - low));
    for (let price = high; price >= low; price--) {
      const size = 6 + r() * 30 + Math.max(0, 40 - Math.abs(price - busy) * 14);
      const lean = Math.min(0.9, Math.max(0.1, 0.5 + (close - open) * 0.03 + (r() - 0.5) * 0.7));
      rows.push({ price, sold: Math.round(size * (1 - lean)), bought: Math.round(size * lean) });
    }
    out.push({ open, close, high, low, rows });
    open = close;
  }
  return out;
}

/** Bought minus sold, everything traded, the busiest price, and the prices where one side was three times the other. */
export function candleFigures(rows: readonly Row[]): { delta: number; volume: number; poc: number; oneSided: number[] } {
  let delta = 0, volume = 0, most = -1, poc = 0;
  const oneSided: number[] = [];
  for (const row of rows) {
    const total = row.sold + row.bought;
    delta += row.bought - row.sold;
    volume += total;
    if (total > most) { most = total; poc = row.price; }
    if (Math.max(row.sold, row.bought) >= 3 * Math.max(1, Math.min(row.sold, row.bought))) oneSided.push(row.price);
  }
  return { delta, volume, poc, oneSided };
}

/** Results of made-up trades before costs, in dollars: a small edge and a lot of noise. */
export function makeTrades(seed: number, count: number): number[] {
  const r = seeded(seed);
  return Array.from({ length: count }, () => Math.round((r() - 0.5) * 220 + 9));
}

/** The running result before and after paying a fee and slippage twice on every trade. */
export function afterCosts(trades: readonly number[], o: { notional: number; feePerSide: number; slippagePerSide: number }): { before: number[]; after: number[]; costs: number } {
  const each = 2 * o.notional * (o.feePerSide + o.slippagePerSide), before: number[] = [], after: number[] = [];
  let sum = 0;
  trades.forEach((t, i) => { sum += t; before.push(sum); after.push(sum - each * (i + 1)); });
  return { before, after, costs: each * trades.length };
}
