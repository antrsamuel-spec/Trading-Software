/** Lists of markets for W, CORR and PERF (D-145): your own, and ready-made ones with the busiest markets of a class or a sector. */
import type { Meta } from "../api";
import { CLASSES } from "../assets";
import { allMarkets } from "../live/allMarkets";
import { groupName, groupNamed, inGroup, SECTORS } from "./sectors";
import { listNamed, type WatchList } from "./store";

export interface ShownList { name: string; coins: string[]; /** Ready-made: the class or sector it shows. */ group: string | null }
export const READY_SIZE = 40;
const KEEP_MS = 10 * 60_000;
const made = new Map<string, { at: number; coins: string[] }>();

/** The busiest markets of a class or sector. The choice stays for ten minutes, so that rows do not come and go. */
export function busiest(meta: Meta, group: string, most = READY_SIZE, now = Date.now()): string[] {
  const key = `${group}:${most}`, have = made.get(key);
  if (have && now - have.at < KEEP_MS) return have.coins;
  const rows = allMarkets().rows, all = meta.symbols.filter((s) => s.binance_symbol && inGroup(s, group));
  const coins = all.map((s) => ({ s: s.symbol, v: rows.get(s.binance_symbol!)?.volume ?? 0 })).filter((x) => x.v > 0).sort((a, b) => b.v - a.v).slice(0, most).map((x) => x.s);
  if (coins.length) made.set(key, { at: now, coins });
  return coins;
}
export const forgetBusiest = (): void => made.clear();

/** Own lists go first: a list called "Chips" is yours, not the sector. */
export function listFor(name: string, lists: readonly WatchList[], meta: Meta, most = READY_SIZE): ShownList {
  const n = name.trim(), own = lists.find((l) => l.name.toUpperCase() === n.toUpperCase()), group = own || !n ? null : groupNamed(n);
  if (group) return { name: groupName(group), coins: busiest(meta, group, most), group };
  const l = own ?? listNamed(n, lists as WatchList[]);
  return { name: l.name, coins: l.coins, group: null };
}

/** The ready-made lists that have markets, for a menu. */
export const readyLists = (meta: Meta): { title: string; items: { id: string; name: string }[] }[] => CLASSES.map((c) => ({
  title: c.name, items: [{ id: c.id, name: c.id === "MACRO" ? c.name : `The busiest ${c.name.toLowerCase()}` }, ...SECTORS.filter((x) => x.cls === c.id && meta.symbols.some((s) => inGroup(s, x.id))).map(({ id, name }) => ({ id, name }))],
})).filter((g) => g.items.length > 1);
