/** Further markets for a test in the edge lab (D-147): the more markets show the same thing, the less it is luck in one of them. */
import { BULK_LIMIT, budget } from "../live/budget";
import { INTERVAL_S } from "../live/candleFeed";
import { api, type DataSelection, type Meta } from "../api";
import { CLASSES } from "../assets";
import { loadTickers, type Ticker24h } from "../live/tickers24h";
import { groupName, inGroup, SECTORS } from "../terminal/sectors";
import { terminal } from "../terminal/store";

/** `pick`: "" (none), "#STOCKS" (a class or sector) or the name of one of your lists. */
export interface Further { pick: string; most: number; markets: (meta: Meta, main: string) => Promise<string[]> }
export const SIZES = [5, 10, 19] as const;

/** The most traded markets of the group, without the main one. */
export function choose(meta: Meta, pick: string, main: string, most: number, tickers: ReadonlyMap<string, Ticker24h>, lists = terminal().lists): string[] {
  if (!pick) return [];
  const own = pick.startsWith("#") ? null : lists.find((l) => l.name === pick), known = meta.symbols.filter((s) => s.binance_symbol && s.symbol !== main);
  if (!pick.startsWith("#")) return (own?.coins ?? []).filter((c) => known.some((s) => s.symbol === c)).slice(0, most);
  return known.filter((s) => inGroup(s, pick.slice(1))).map((s) => ({ s: s.symbol, v: tickers.get(s.binance_symbol!)?.volume ?? 0 })).sort((a, b) => b.v - a.v).slice(0, most).map((x) => x.s);
}
export const further = (pick: string, most: number): Further => ({ pick, most, markets: async (meta, main) => (pick ? choose(meta, pick, main, most, pick.startsWith("#") ? await loadTickers() : new Map()) : []) });
export const NO_FURTHER = further("", 10);

export function FurtherMarkets({ id, meta, value, onChange }: { id: string; meta: Meta; value: Further; onChange: (f: Further) => void }) {
  const lists = terminal().lists;
  return (
    <div className="param-row">
      <label title="All markets are tested together. When they move at the same time, that counts as one move.">Test it in further markets too
        <select id={`${id}-further`} value={value.pick} onChange={(e) => onChange(further(e.target.value, value.most))}>
          <option value="">No, only this one</option>
          <optgroup label="Your lists">{lists.map((l) => <option key={l.name} value={l.name}>{l.name}</option>)}</optgroup>
          {CLASSES.map((c) => <optgroup key={c.id} label={c.name}><option value={`#${c.id}`}>{`Most traded: ${c.name.toLowerCase()}`}</option>{SECTORS.filter((s) => s.cls === c.id && meta.symbols.some((x) => inGroup(x, s.id))).map((s) => <option key={s.id} value={`#${s.id}`}>{groupName(s.id)}</option>)}</optgroup>)}
        </select></label>
      {value.pick && <label>How many at most<select id={`${id}-most`} value={value.most} onChange={(e) => onChange(further(value.pick, Number(e.target.value)))}>{SIZES.map((n) => <option key={n} value={n}>{n}</option>)}</select></label>}
    </div>
  );
}

/** Loads the candles of every market once, so that the test itself has them; shows how far it is. False: stopped. */
export async function loadMarkets(markets: string[], selection: DataSelection, show: (text: string, share: number) => void, cancelled: () => boolean): Promise<boolean> {
  for (const [k, symbol] of markets.entries()) {
    show(`Candles and payments of ${symbol}: market ${k + 1} of ${markets.length}`, k / markets.length);
    // Binance allows only so much a minute (F-117): a long list waits here for a moment.
    const points = 10 * Math.ceil((selection.days * 86_400) / (INTERVAL_S[selection.interval] ?? 3600) / 1500);
    if (budget.used() + points > BULK_LIMIT) show(`Waiting a moment for Binance's limit, then ${symbol}: market ${k + 1} of ${markets.length}`, k / markets.length);
    await budget.room(points).catch(() => null);
    await api.studyLoad({ ...selection, symbol }).catch(() => null); // a market that fails is named by the test itself
    if (cancelled()) return false;
  }
  return true;
}
