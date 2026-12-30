// Multi-chart layouts for the Chart tab (Phase 14, D-097; free arrangement D-130): starting layouts and the saved workspace.
import type { Look } from "./look";
import { cleanTape } from "./tapeSettings";
import { cleanStyle, DEFAULT_STYLE, type ChartStyle } from "./style";
import type { DataSelection } from "../api";
import type { HeatmapMode } from "../components/HeatmapPanel";
import { BAR_MODES } from "../live/tape";
import { footprintModel } from "./footprintSettings";
import { heatModel } from "./heatSettings";
import { cleanIndicatorStyle } from "./indicatorSettings";
import { cleanParams, DEF, DEFAULT_INDICATORS, type IndicatorConfig } from "./indicators";
import { cleanTiles, tilesOf, type SplitNode, type Tile } from "./tiles";
import { cleanFloats, type Float } from "./windows";

export interface LayoutPreset { id: string; label: string; cells: number; tree: SplitNode }

const c = (cell: number): SplitNode => ({ cell });

export const LAYOUT_PRESETS: LayoutPreset[] = [
  { id: "1", label: "One chart", cells: 1, tree: c(0) },
  { id: "2v", label: "Two side by side", cells: 2, tree: { dir: "row", children: [c(0), c(1)] } },
  { id: "2h", label: "Two stacked", cells: 2, tree: { dir: "col", children: [c(0), c(1)] } },
  { id: "3l", label: "One large, two stacked", cells: 3, tree: { dir: "row", children: [c(0), { dir: "col", children: [c(1), c(2)] }] } },
  { id: "3v", label: "Three side by side", cells: 3, tree: { dir: "row", children: [c(0), c(1), c(2)] } },
  { id: "4", label: "Two by two", cells: 4, tree: { dir: "col", children: [{ dir: "row", children: [c(0), c(1)] }, { dir: "row", children: [c(2), c(3)] }] } },
  { id: "6", label: "Three by two", cells: 6, tree: { dir: "col", children: [{ dir: "row", children: [c(0), c(1), c(2)] }, { dir: "row", children: [c(3), c(4), c(5)] }] } },
];

/** Most charts in the Chart tab and most panels in the Terminal. */
export const MAX_CHARTS = 8, MAX_PANELS = 12;
/** The layout's name after charts were added, closed or moved. */
export const CUSTOM = "custom";

/** Everything one chart remembers. */
export interface CellSettings {
  selection: DataSelection;
  chartType: ChartType;
  gamma: boolean;
  /** "book": the Orderbook profile is on (D-131). */
  heatmap: HeatmapMode;
  indicators: IndicatorConfig[];
  /** Pane heights as stretch factors, by "price" and indicator id. */
  paneSizes: Record<string, number>;
  /** Live order-book heatmap view (D-098) */
  live: LiveSettings;
  /** The newest candle follows every trade (D-099) */
  ticking: boolean;
  /** Orderbook chart: bars, ladder, trade list (D-099) */
  screen: ScreenSettings;
  /** The trade list's boxes (D-180). */
  tape?: Look;
  /** Another market drawn over the price chart, both as percent (brief item 40). */
  compare?: string;
  /** Candle style, price scale, crosshair and grid (D-107) */
  style: ChartStyle;
  /** Footprint: price step of one row (0 = automatic) and its two panes (D-131) */
  footprint: FootprintSettings;
}

export interface FootprintSettings { rowSize: number; delta: boolean; cumdelta: boolean; look?: Look }
export const DEFAULT_FOOTPRINT: FootprintSettings = { rowSize: 0, delta: true, cumdelta: true };

export function cleanFootprint(raw: unknown): FootprintSettings {
  const r = (raw ?? {}) as Partial<FootprintSettings>;
  const look = footprintModel.clean(r.look);
  return { rowSize: typeof r.rowSize === "number" && r.rowSize > 0 && Number.isFinite(r.rowSize) ? r.rowSize : 0, delta: r.delta !== false, cumdelta: r.cumdelta !== false,
    ...(Object.keys(look).length ? { look } : {}) };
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

/** Candles, footprint, heatmap (D-098) or orderbook (D-099). */
export type ChartType = "candles" | "footprint" | "liveheat" | "livescreen" | "tape";

export interface LiveSettings {
  /** Brightness of thin liquidity, 0.25 to 4 */
  contrast: number;
  /** Price rows grouped by this many base rows */
  group: number;
  trades: boolean;
  /** What the heatmap's boxes say (D-171) */
  look?: Look;
}

export const LIVE_GROUPS = [1, 2, 5, 10, 25] as const;
export const DEFAULT_LIVE: LiveSettings = { contrast: 1, group: 1, trades: true };

export function cleanLive(raw: unknown): LiveSettings {
  const r = (raw ?? {}) as Partial<LiveSettings>;
  const look = heatModel.clean(r.look);
  return {
    ...(Object.keys(look).length ? { look } : {}),
    contrast: typeof r.contrast === "number" && Number.isFinite(r.contrast) ? Math.min(20, Math.max(0.05, r.contrast)) : DEFAULT_LIVE.contrast,
    group: (LIVE_GROUPS as readonly number[]).includes(r.group as number) ? (r.group as number) : DEFAULT_LIVE.group,
    trades: typeof r.trades === "boolean" ? r.trades : DEFAULT_LIVE.trades,
  };
}

export interface Workspace {
  /** The starting layout chosen last, or "custom". */
  layout: string;
  /** Where each visible chart is (D-130). */
  tiles: Tile[];
  cells: CellSettings[];
  /** Windows that float over the tiled area, the last one on top (D-178). */
  floats: Float[];
  /** Changing the market in one chart changes it in all of them. */
  link: boolean;
  /** A chart shown alone (the others keep their settings), or null. */
  maximized: number | null;
}

export const STORAGE_KEY = "chart.workspace.v1";

export function presetById(id: string): LayoutPreset {
  return LAYOUT_PRESETS.find((p) => p.id === id) ?? LAYOUT_PRESETS[0]!;
}

/** Cell settings from storage, with anything unknown or out of range replaced (old versions, hand edits). */
export function cleanCell(raw: unknown, fallback: CellSettings): CellSettings {
  const r = (raw ?? {}) as Partial<CellSettings>;
  const s = (r.selection ?? {}) as Partial<DataSelection>;
  const indicators = Array.isArray(r.indicators)
    ? r.indicators.filter((i): i is IndicatorConfig => !!i && typeof i.id === "string" && !!DEF[i.kind as keyof typeof DEF])
      .map((i) => { const style = cleanIndicatorStyle(i.kind, i.style); return { id: i.id, kind: i.kind, params: cleanParams(i.kind, i.params ?? {}), ...(Object.keys(style).length ? { style } : {}) }; })
    : fallback.indicators;
  return {
    selection: {
      symbol: typeof s.symbol === "string" ? s.symbol : fallback.selection.symbol,
      interval: typeof s.interval === "string" ? s.interval : fallback.selection.interval,
      source: typeof s.source === "string" ? s.source : fallback.selection.source,
      days: typeof s.days === "number" ? s.days : fallback.selection.days,
    },
    chartType: r.chartType === "footprint" || r.chartType === "liveheat" || r.chartType === "livescreen" || r.chartType === "tape" ? r.chartType : "candles",
    gamma: r.gamma === true,
    heatmap: r.heatmap === "book" ? "book" : "off",
    indicators,
    paneSizes: r.paneSizes && typeof r.paneSizes === "object" ? Object.fromEntries(Object.entries(r.paneSizes)
      .filter(([, v]) => typeof v === "number" && v > 0 && v < 100)) : {},
    live: cleanLive(r.live),
    ticking: r.ticking !== false,
    screen: cleanScreen(r.screen),
    style: cleanStyle(r.style),
    footprint: cleanFootprint(r.footprint),
    ...(r.tape ? { tape: cleanTape(r.tape) } : {}),
    ...(typeof r.compare === "string" && r.compare ? { compare: r.compare.slice(0, 30) } : {}),
  };
}

export function defaultCell(selection: DataSelection): CellSettings {
  return { selection, chartType: "candles", gamma: false, heatmap: "off", indicators: DEFAULT_INDICATORS.map((i) => ({ ...i })), paneSizes: {},
    live: { ...DEFAULT_LIVE }, ticking: true, screen: { ...DEFAULT_SCREEN }, style: { ...DEFAULT_STYLE }, footprint: { ...DEFAULT_FOOTPRINT } };
}

/** The saved arrangement; before D-130 a layout's name and the shares of its splits were stored. */
export function savedTiles(raw: unknown, fallback: string, max: number): { layout: string; tiles: Tile[] } {
  const r = (raw && typeof raw === "object" ? raw : {}) as { layout?: unknown; tiles?: unknown; sizes?: unknown };
  // Every window closed is an arrangement too: the empty start screen (D-177).
  if (Array.isArray(r.tiles) && !r.tiles.length) return { layout: CUSTOM, tiles: [] };
  const preset = presetById(typeof r.layout === "string" && r.layout !== CUSTOM ? r.layout : fallback), own = cleanTiles(r.tiles, max);
  if (own) return { layout: r.layout === CUSTOM ? CUSTOM : preset.id, tiles: own };
  const sizes = Object.fromEntries(Object.entries(r.sizes && typeof r.sizes === "object" ? r.sizes : {})
    .filter((e): e is [string, number[]] => Array.isArray(e[1]) && e[1].every((x) => typeof x === "number" && Number.isFinite(x))));
  return { layout: preset.id, tiles: tilesOf(preset.tree, sizes) };
}

/** A saved workspace, or the default one (a single chart). */
export function cleanWorkspace(raw: unknown, defaults: CellSettings[]): Workspace {
  const r = (raw ?? {}) as Partial<Workspace>;
  const cells = defaults.map((d, i) => cleanCell(Array.isArray(r.cells) ? r.cells[i] : undefined, d));
  const { layout, tiles } = savedTiles(r, "1", MAX_CHARTS);
  // The first chart is always there: the Academy's demonstrations and tours play in it.
  const floats = cleanFloats(r.floats, new Set(tiles.map((t) => t.cell)), MAX_CHARTS), all = [...tiles, ...floats], link = r.link === true;
  const alone = typeof r.maximized === "number" && (all.length > 1 || floats.length > 0) && all.some((t) => t.cell === r.maximized) ? r.maximized : null;
  if (!all.length) return { layout: CUSTOM, tiles, floats, cells, link, maximized: null };
  if (all.some((t) => t.cell === 0)) return { layout, tiles, floats, cells, link, maximized: alone };
  return { layout: "1", tiles: tilesOf({ cell: 0 }), floats: [], cells, link, maximized: null };
}

export function loadWorkspace(defaults: CellSettings[]): Workspace {
  try {
    const text = window.localStorage.getItem(STORAGE_KEY);
    if (text) return cleanWorkspace(JSON.parse(text), defaults);
  } catch {
    // unreadable: start empty, as a new installation does
  }
  return { ...cleanWorkspace(null, defaults), layout: CUSTOM, tiles: [], floats: [] };
}

export function saveWorkspace(w: Workspace): void {
  try {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(w));
  } catch {
    // private window or storage blocked: the layout simply is not remembered
  }
}
