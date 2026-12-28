// OBRIUM item 1: one reference price, Deribit's index; every expiry is priced on its own futures price.
import { describe, expect, it } from "vitest";

import { buildChain, type Summary } from "./options/chain";
import { effect, levelsOf, openOf, priceOf, sum, sweep, type Open } from "./options/exposure";
import { YEAR_MS } from "./options/pricing";
import { pack, unpack } from "./options/record";

const NOW = Date.UTC(2026, 11, 1);
const row = (name: string, future: number, more: Partial<Summary> = {}): Summary => ({ instrument_name: name, bid_price: null, ask_price: null, mark_iv: 60, mark_price: 0.01, open_interest: 10, volume: 1,
  underlying_price: future, estimated_delivery_price: 100_000, creation_timestamp: NOW - 5000, ...more });
// Most options sit in expiries whose futures trade well above the index, as on the exchange.
const ROWS = [row("BTC-25DEC26-100000-C", 100_500), row("BTC-26MAR27-90000-P", 103_000), row("BTC-26MAR27-100000-C", 103_000), row("BTC-26MAR27-110000-C", 103_000)];

describe("the reference price of the hedging screens", () => {
  const chain = buildChain("BTC", ROWS, NOW)!;

  it("is Deribit's index, not a futures price", () => {
    expect(priceOf(chain)).toBe(100_000);
  });

  it("prices every option on the future of its own expiry", () => {
    const list = openOf(chain);
    expect(list.map((o) => o.basis)).toEqual([1.005, 1.03, 1.03, 1.03]);
    const o: Open = { strike: 100_000, call: true, iv: 0.6, expiry: NOW + 0.5 * YEAR_MS, open: 10 };
    expect(effect("gamma", { ...o, basis: 1.03 }, 100_000, NOW)).toBeCloseTo(effect("gamma", o, 103_000, NOW), 6);
    expect(effect("delta", { ...o, basis: 1.03 }, 100_000, NOW)).toBeCloseTo(effect("delta", o, 103_000, NOW), 6);
  });

  it("gives the same for many prices at once as one by one", () => {
    const list = openOf(chain), prices = [80_000, 95_000, 100_000, 120_000];
    const all = sweep("gamma", list, prices)(NOW);
    prices.forEach((p, k) => expect(all[k]!).toBeCloseTo(sum("gamma", list, p, NOW), 6));
  });

  it("states the zero-gamma level as an index price", () => {
    const list: Open[] = [{ strike: 90_000, call: false, iv: 0.5, expiry: NOW + 0.1 * YEAR_MS, open: 500 }, { strike: 110_000, call: true, iv: 0.5, expiry: NOW + 0.1 * YEAR_MS, open: 500 }];
    const plain = levelsOf(list, 100_000, NOW).flip!, above = levelsOf(list.map((o) => ({ ...o, basis: 1.02 })), 100_000, NOW).flip!;
    expect(above * 1.02 / plain).toBeCloseTo(1, 3);
  });

  it("is kept with the record, and records made before stay readable", () => {
    const book = { time: NOW, price: 100_000, options: openOf(chain) };
    expect(unpack(pack("BTC", book)).options.map((o) => Number(o.basis!.toFixed(4)))).toEqual([1.005, 1.03, 1.03, 1.03]);
    const { basis: _basis, ...old } = pack("BTC", book);
    expect(unpack(old).options.every((o) => o.basis === undefined)).toBe(true);
    expect(sum("gamma", unpack(old).options, 100_000, NOW)).not.toBe(0);
  });
});
