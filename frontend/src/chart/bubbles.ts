/**
 * Large trades as circles on the candles (brief item 25). One aggressive order shows up as several trades at the
 * same moment and side, often at several prices: they are added up before the size is judged.
 */
import type { Trade } from "../live/tape";
import { startOf } from "./intervals";

export interface Bubble { t: number; p: number; usd: number; sell: boolean }

export const MOST_BUBBLES = 500;

export class BubbleLog {
  private orders: { t: number; sell: boolean; usd: number; q: number }[] = [];
  private seen = 0;

  /** `count` is how many trades the feed has ever had; `trades` may have lost its oldest ones. */
  add(trades: readonly Trade[], count: number): void {
    for (let i = Math.max(0, trades.length - (count - this.seen)); i < trades.length; i++) {
      const x = trades[i]!;
      let order = this.orders.length - 1;
      while (order >= 0 && this.orders[order]!.t === x.t && this.orders[order]!.sell !== x.sell) order--;
      const o = this.orders[order];
      if (o && o.t === x.t && o.sell === x.sell) { o.usd += x.p * x.q; o.q += x.q; } else this.orders.push({ t: x.t, sell: x.sell, usd: x.p * x.q, q: x.q });
    }
    this.seen = count;
    // Small orders of long ago can never become large: only the newest moment is still open.
    if (this.orders.length > 20_000) this.orders.splice(0, this.orders.length - 10_000);
  }

  /** The orders worth at least `min`, oldest first. */
  list(min: number): Bubble[] {
    const out: Bubble[] = [];
    for (let i = this.orders.length - 1; i >= 0 && out.length < MOST_BUBBLES; i--) {
      const o = this.orders[i]!;
      if (o.usd >= min) out.push({ t: o.t, p: o.usd / o.q, usd: o.usd, sell: o.sell });
    }
    return out.reverse();
  }
}

/** The circle's area grows with the money, from the smallest size shown, up to sixteen times as much. */
export function bubbleMarks(bubbles: readonly Bubble[], interval: string, min: number, buy: string, sell: string) {
  return bubbles.map((b) => ({ time: startOf(b.t / 1000, interval), position: "atPriceMiddle" as const, shape: b.sell ? "square" as const : "circle" as const, price: b.p,
    color: b.sell ? sell : buy, size: Math.min(4, Math.max(1, Math.sqrt(b.usd / Math.max(1, min)))) }))
    .sort((a, b) => a.time - b.time);
}
