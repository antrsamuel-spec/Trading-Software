/**
 * Chart setups (D-108): a timeframe, a chart style and a set of indicators saved under a name and applied to a
 * chart in one click. Three come with the app; the user's own are stored in this browser. The market is not part
 * of a setup. The built-in ones are starting points for looking at a chart, not recommendations.
 */
import { DEF, type IndicatorConfig, type IndicatorKind } from "./indicators";
import { cleanStyle, type ChartStyle } from "./style";

export const SETUPS_KEY = "chart.setups.v1";

export interface Setup { id: string; name: string; interval: string | null; style: ChartStyle; indicators: IndicatorConfig[]; builtIn?: boolean }

const ind = (kind: IndicatorKind, n: number, params: Record<string, number> = {}): IndicatorConfig =>
  ({ id: `${kind}${n}`, kind, params: { ...Object.fromEntries(DEF[kind].params.map((p) => [p.key, p.value])), ...params } });

export const BUILT_IN_SETUPS: Setup[] = [
  { id: "clean", name: "Clean", interval: null, builtIn: true, style: cleanStyle({ grid: false }), indicators: [] },
  { id: "scalping", name: "Scalping", interval: "1m", builtIn: true, style: cleanStyle({ magnet: true }),
    indicators: [ind("vwap", 1), ind("ema", 1, { length: 9 }), ind("volume", 1)] },
  { id: "swing", name: "Swing", interval: "4h", builtIn: true, style: cleanStyle({ scale: "log" }),
    indicators: [ind("ema", 1, { length: 20 }), ind("ema", 2, { length: 50 }), ind("volume", 1), ind("rsi", 1)] },
];

export function cleanSetups(raw: unknown): Setup[] {
  if (!Array.isArray(raw)) return [];
  return raw.filter((s): s is Setup => !!s && typeof s.id === "string" && typeof s.name === "string" && Array.isArray(s.indicators))
    .map((s) => ({
      id: s.id, name: s.name.slice(0, 40), interval: typeof s.interval === "string" ? s.interval : null, style: cleanStyle(s.style),
      indicators: s.indicators.filter((i) => !!i && typeof i.id === "string" && !!DEF[i.kind as IndicatorKind])
        .map((i) => ({ id: i.id, kind: i.kind, params: Object.fromEntries(DEF[i.kind].params.map((p) => {
          const v = Number(i.params?.[p.key]);
          return [p.key, Number.isFinite(v) ? Math.min(p.max, Math.max(p.min, v)) : p.value];
        })) })),
    })).slice(0, 30);
}

export function loadSetups(): Setup[] {
  try { return cleanSetups(JSON.parse(localStorage.getItem(SETUPS_KEY) ?? "[]")); } catch { return []; }
}

export function saveSetups(list: Setup[]): void {
  try { localStorage.setItem(SETUPS_KEY, JSON.stringify(list.filter((s) => !s.builtIn))); } catch { /* not remembered */ }
}

export const allSetups = (): Setup[] => [...BUILT_IN_SETUPS, ...loadSetups()];
