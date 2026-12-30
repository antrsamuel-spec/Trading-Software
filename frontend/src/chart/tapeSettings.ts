/** The trade-list window's boxes and which trades it lists (W3, D-180). */
import type { Trade } from "../live/tape";
import { makeModel, type Field, type Look, type Section } from "./look";

const color = (key: string, label: string): Field => ({ key, label, type: "color", def: "" });
const toggle = (key: string, label: string, def = true): Field => ({ key, label, type: "toggle", def });
const number = (key: string, label: string, def: number, min: number, max: number, step = 1): Field => ({ key, label, type: "number", def, min, max, step });
const select = (key: string, label: string, def: string, options: [string, string][]): Field => ({ key, label, type: "select", def, options });

export const TAPE: Section[] = [
  { id: "tape.which", title: "Which trades", fields: [number("tape.min", "Hide under $ (kept for each market)", 0, 0, 1_000_000, 500), number("tape.big", "Big from $", 100_000, 1000, 10_000_000, 1000),
    select("tape.merge", "Add up trades of one side and price within", "0", [["0", "Each on its own"], ["-1", "One order (same moment and side)"], ["10", "10 ms"], ["100", "100 ms"], ["1000", "1 second"]]),
    number("tape.most", "Rows kept", 100, 10, 500, 10)] },
  { id: "tape.columns", title: "Columns", fields: [toggle("tape.time", "Time"), toggle("tape.price", "Price"), toggle("tape.size", "Size"), toggle("tape.value", "Value in $"),
    toggle("tape.count", "Number of trades added up", false), toggle("tape.head", "Column names")] },
  { id: "tape.look", title: "Look", fields: [number("tape.font", "Text size", 12, 9, 20), number("tape.row", "Row height", 20, 14, 36),
    toggle("tape.speed", "Speed of the last 10 seconds"), toggle("tape.bar", "Bar as long as the value"), toggle("tape.bigBold", "Big trades bold"), toggle("tape.bigFill", "Big trades filled"),
    color("tape.up", "Buyers"), color("tape.down", "Sellers")] },
];
export const tapeModel = makeModel(TAPE);

const OWN = "tape.min@";

/** The saved boxes: the usual ones, and each market's own smallest size. */
export function cleanTape(raw: unknown): Look {
  const out = tapeModel.clean(raw);
  if (raw && typeof raw === "object") for (const [key, v] of Object.entries(raw)) {
    const size = key.startsWith(OWN) ? tapeModel.clean({ "tape.min": v })["tape.min"] : undefined;
    if (size !== undefined) out[key] = size;
  }
  return out;
}

/** What the boxes of one market show. */
export function forMarket(look: Look, market: string): Look {
  const next = { ...look };
  delete next["tape.min"];
  const own = look[OWN + market];
  return own === undefined ? next : { ...next, "tape.min": own };
}

/** And back again after a change. */
export function fromMarket(look: Look, market: string): Look {
  const next = { ...look };
  delete next["tape.min"]; delete next[OWN + market];
  const size = look["tape.min"];
  return size === undefined ? next : { ...next, [OWN + market]: size };
}

export interface TapeRow extends Trade { count: number; usd: number; big: boolean }

/** Newest first. Trades are added up before the size filter, so that a large order split into pieces still shows. */
export function tapeRows(trades: readonly Trade[], o: { min: number; big: number; merge: number; most: number }): TapeRow[] {
  const out: TapeRow[] = [];
  let row: TapeRow | null = null, first = 0;
  const keep = () => {
    if (!row) return;
    row.usd = row.p * row.q; row.big = row.usd >= o.big;
    if (row.usd >= o.min) out.push(row);
    row = null;
  };
  for (let i = trades.length - 1; i >= 0 && out.length < o.most; i--) {
    const x = trades[i]!;
    // One order: the same millisecond and side, at whatever prices it took. Its price is the average paid.
    if (row && o.merge < 0 && x.sell === row.sell && x.t === first) { row.p = (row.p * row.q + x.p * x.q) / (row.q + x.q); row.q += x.q; row.count += 1; continue; }
    if (row && o.merge > 0 && x.sell === row.sell && x.p === row.p && first - x.t <= o.merge) { row.q += x.q; row.count += 1; continue; }
    keep();
    if (out.length >= o.most) break;
    row = { ...x, count: 1, usd: 0, big: false }; first = x.t;
  }
  if (out.length < o.most) keep();
  return out;
}

/** Which way a trade went, said without colour (brief item 41). */
export const sideMark = (sell: boolean): string => (sell ? "▼" : "▲");
