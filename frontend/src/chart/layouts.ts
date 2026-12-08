// Multi-chart layouts for the Chart tab (Phase 14, D-097): presets, split sizes, saved workspace.
import { cleanStyle, DEFAULT_STYLE, type ChartStyle } from "./style";
import type { DataSelection } from "../api";
import type { HeatmapMode } from "../components/HeatmapPanel";
import { BAR_MODES } from "../live/tape";
import { cleanParams, DEF, DEFAULT_INDICATORS, type IndicatorConfig } from "./indicators";

/** A layout is a tree of splits; leaves are chart cells (0, 1, 2 ...). "row" = side by side, "col" = stacked. */
export type SplitNode = { cell: number } | { dir: "row" | "col"; children: SplitNode[] };

export interface LayoutPreset { id: string; label: string; cells: number; tree: SplitNode }

const c = (cell: number): SplitNode => ({ cell });

export const LAYOUT_PRESETS: LayoutPreset[] = [
  { id: "1", label: "One chart", cells: 1, tree: c(0) },
  { id: "2v", label: "Two side by side", cells: 2, tree: { dir: "row", children: [c(0), c(1)] } },
  { id: "2h", label: "Two stacked", cells: 2, tree: { dir: "col", children: [c(0), c(1)] } },
  { id: "3l", label: "One large, two stacked", cells: 3, tree: { dir: "row", children: [c(0), { dir: "col", children: [c(1), c(2)] }] } },
  { id: "3v", label: "Three side by side", cells: 3, tree: { dir: "row", children: [c(0), c(1), c(2)] } },
  { id: "4", label: "Two by two", cells: 4, tree: { dir: "col", children: [{ dir: "row", children: [c(0), c(1)] }, { dir: "row", children: [c(2), c(3)] }] } },
];

export const MAX_CELLS = 4;
/** Smallest share a chart can be dragged down to (of its split). */
export const MIN_SHARE = 0.12;

/** Everything one chart remembers. */
export interface CellSettings {
  selection: DataSelection;
  chartType: ChartType;
  gamma: boolean;
  heatmap: HeatmapMode;
  indicators: IndicatorConfig[];
  /** Pane heights as stretch factors, by "price" and indicator id. */
  paneSizes: Record<string, number>;
  /** Live order-book heatmap view (D-098) */
  live: LiveSettings;
  /** The newest candle follows every trade (D-099) */
  ticking: boolean;
  /** Live screen: bars, ladder, trade list (D-099) */
  screen: ScreenSettings;
  /** Candle style, price scale, crosshair and grid (D-107) */
  style: ChartStyle;
}

export interface ScreenSettings {
  /** Id from BAR_MODES */
  bars: string;
  /** Ladder row in ticks; 0 = automatic */
  rowTicks: number;
  /** Smallest trade listed, in dollars */
  minUsd: number;
}

export const ROW_TICKS = [0, 1, 2, 5, 10, 20, 50, 100, 500] as const;
export const MIN_USD = [0, 1000, 10000, 50000, 100000, 500000] as const;
export const DEFAULT_SCREEN: ScreenSettings = { bars: "5s", rowTicks: 0, minUsd: 0 };

export function cleanScreen(raw: unknown): ScreenSettings {
  const r = (raw ?? {}) as Partial<ScreenSettings>;
  return {
    bars: BAR_MODES.some((m) => m.id === r.bars) ? r.bars! : DEFAULT_SCREEN.bars,
    rowTicks: (ROW_TICKS as readonly number[]).includes(r.rowTicks as number) ? r.rowTicks! : 0,
    minUsd: (MIN_USD as readonly number[]).includes(r.minUsd as number) ? r.minUsd! : 0,
  };
}

/** Candles, footprint candles, the live order-book heatmap (D-098) or the live screen (D-099). */
export type ChartType = "candles" | "footprint" | "liveheat" | "livescreen";

export interface LiveSettings {
  /** Brightness of thin liquidity, 0.25 to 4 */
  contrast: number;
  /** Price rows grouped by this many base rows */
  group: number;
  trades: boolean;
}

export const LIVE_GROUPS = [1, 2, 5, 10, 25] as const;
export const DEFAULT_LIVE: LiveSettings = { contrast: 1, group: 1, trades: true };

export function cleanLive(raw: unknown): LiveSettings {
  const r = (raw ?? {}) as Partial<LiveSettings>;
  return {
    contrast: typeof r.contrast === "number" && Number.isFinite(r.contrast) ? Math.min(4, Math.max(0.25, r.contrast)) : DEFAULT_LIVE.contrast,
    group: (LIVE_GROUPS as readonly number[]).includes(r.group as number) ? (r.group as number) : DEFAULT_LIVE.group,
    trades: typeof r.trades === "boolean" ? r.trades : DEFAULT_LIVE.trades,
  };
}

export interface Workspace {
  layout: string;
  /** Split shares by path ("" = the root split, "1" = its second child ...); missing = equal shares. */
  sizes: Record<string, number[]>;
  cells: CellSettings[];
  /** Changing the market in one chart changes it in all of them. */
  link: boolean;
  /** A chart shown alone (the others keep their settings), or null. */
  maximized: number | null;
}

export const STORAGE_KEY = "chart.workspace.v1";

export function presetById(id: string): LayoutPreset {
  return LAYOUT_PRESETS.find((p) => p.id === id) ?? LAYOUT_PRESETS[0]!;
}

/** Equal shares, or the stored ones if they fit (right count, every share at least MIN_SHARE, summing to 1). */
export function sharesFor(stored: number[] | undefined, count: number): number[] {
  if (stored && stored.length === count && stored.every((s) => Number.isFinite(s) && s >= MIN_SHARE - 1e-9)) {
    const total = stored.reduce((a, b) => a + b, 0);
    if (Math.abs(total - 1) < 0.01) return stored;
  }
  return Array.from({ length: count }, () => 1 / count);
}

/** Move the divider between child `i` and `i + 1` by `delta` (a share of the whole split), keeping both above MIN_SHARE. */
export function dragShares(shares: readonly number[], i: number, delta: number): number[] {
  const out = [...shares];
  const pair = out[i]! + out[i + 1]!;
  const left = Math.min(pair - MIN_SHARE, Math.max(MIN_SHARE, out[i]! + delta));
  out[i] = left;
  out[i + 1] = pair - left;
  return out;
}

/** Cell settings from storage, with anything unknown or out of range replaced (old versions, hand edits). */
export function cleanCell(raw: unknown, fallback: CellSettings): CellSettings {
  const r = (raw ?? {}) as Partial<CellSettings>;
  const s = (r.selection ?? {}) as Partial<DataSelection>;
  const indicators = Array.isArray(r.indicators)
    ? r.indicators.filter((i): i is IndicatorConfig => !!i && typeof i.id === "string" && !!DEF[i.kind as keyof typeof DEF])
      .map((i) => ({ id: i.id, kind: i.kind, params: cleanParams(i.kind, i.params ?? {}) }))
    : fallback.indicators;
  return {
    selection: {
      symbol: typeof s.symbol === "string" ? s.symbol : fallback.selection.symbol,
      interval: typeof s.interval === "string" ? s.interval : fallback.selection.interval,
      source: typeof s.source === "string" ? s.source : fallback.selection.source,
      days: typeof s.days === "number" ? s.days : fallback.selection.days,
    },
    chartType: r.chartType === "footprint" || r.chartType === "liveheat" || r.chartType === "livescreen" ? r.chartType : "candles",
    gamma: r.gamma === true,
    heatmap: r.heatmap === "book" ? "book" : "off",
    indicators,
    paneSizes: r.paneSizes && typeof r.paneSizes === "object" ? Object.fromEntries(Object.entries(r.paneSizes)
      .filter(([, v]) => typeof v === "number" && v > 0 && v < 100)) : {},
    live: cleanLive(r.live),
    ticking: r.ticking !== false,
    screen: cleanScreen(r.screen),
    style: cleanStyle(r.style),
  };
}

export function defaultCell(selection: DataSelection): CellSettings {
  return { selection, chartType: "candles", gamma: false, heatmap: "off", indicators: DEFAULT_INDICATORS.map((i) => ({ ...i })), paneSizes: {},
    live: { ...DEFAULT_LIVE }, ticking: true, screen: { ...DEFAULT_SCREEN }, style: { ...DEFAULT_STYLE } };
}

/** A saved workspace, or the default one (a single chart). */
export function cleanWorkspace(raw: unknown, defaults: CellSettings[]): Workspace {
  const r = (raw ?? {}) as Partial<Workspace>;
  const cells = defaults.map((d, i) => cleanCell(Array.isArray(r.cells) ? r.cells[i] : undefined, d));
  const layout = presetById(typeof r.layout === "string" ? r.layout : "1");
  const sizes: Record<string, number[]> = {};
  if (r.sizes && typeof r.sizes === "object") {
    for (const [k, v] of Object.entries(r.sizes)) if (Array.isArray(v) && v.every((x) => typeof x === "number")) sizes[k] = v;
  }
  const maximized = typeof r.maximized === "number" && r.maximized >= 0 && r.maximized < layout.cells ? r.maximized : null;
  return { layout: layout.id, sizes, cells, link: r.link === true, maximized };
}

export function loadWorkspace(defaults: CellSettings[]): Workspace {
  try {
    const text = window.localStorage.getItem(STORAGE_KEY);
    return cleanWorkspace(text ? JSON.parse(text) : null, defaults);
  } catch {
    return cleanWorkspace(null, defaults);
  }
}

export function saveWorkspace(w: Workspace): void {
  try {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(w));
  } catch {
    // private window or storage blocked: the layout simply is not remembered
  }
}
