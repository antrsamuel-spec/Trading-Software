/**
 * Appearance (D-084, D-087): colour palette, presets, layout templates.
 * Preset labels never use other companies' names (D-091, F-062); ids stay for saved settings.
 *
 * `palette` holds the colours in use. It is a mutable object: applyAppearance() changes it,
 * writes the matching CSS variables on <html>, and bumps a version number. Canvas charts read
 * `palette` when they draw and re-apply their options when the version changes (useThemeVersion);
 * everything else uses the CSS variables. Never hard-code a colour in a component.
 */
import { createContext, useContext } from "react";

export const TOKENS = [
  { key: "bg", label: "Background", group: "Surfaces" },
  { key: "surface", label: "Panels and charts", group: "Surfaces" },
  { key: "raised", label: "Inputs and hovered rows", group: "Surfaces" },
  { key: "border", label: "Borders", group: "Surfaces" },
  { key: "borderStrong", label: "Strong borders", group: "Surfaces" },
  { key: "grid", label: "Chart grid lines", group: "Surfaces" },
  { key: "text", label: "Text", group: "Text" },
  { key: "muted", label: "Secondary text", group: "Text" },
  { key: "faint", label: "Faint text", group: "Text" },
  { key: "accent", label: "Accent (highlights, buttons)", group: "Accents" },
  { key: "orange", label: "Second accent (second series)", group: "Accents" },
  { key: "up", label: "Gains / buyers", group: "Market colours" },
  { key: "down", label: "Losses / sellers", group: "Market colours" },
  { key: "neutral", label: "Neutral (no clear side)", group: "Market colours" },
] as const;

export type TokenKey = (typeof TOKENS)[number]["key"];
export type Palette = Record<TokenKey, string>;

export interface ThemePreset { id: string; label: string; colors: Palette }

const binance: Palette = {
  bg: "#07080a", surface: "#0c0d10", raised: "#121318", border: "#1b1d23", borderStrong: "#2a2d35", grid: "#121419",
  text: "#e8e4da", muted: "#7f838c", faint: "#4a4e57", accent: "#f0b90b", orange: "#f7931a",
  up: "#0ecb81", down: "#f6465d", neutral: "#8a8d94",
};

/** The default since D-132. */
const obsidian: Palette = { ...binance, bg: "#0b0a10", surface: "#111018", raised: "#191723", border: "#221f2e",
  borderStrong: "#34304a", grid: "#16141f", text: "#e4e0f0", muted: "#8b86a0", faint: "#55506a", accent: "#9b7cf6", orange: "#d97cf6" };

export const PRESETS: ThemePreset[] = [
  { id: "obsidian", label: "Obsidian Purple", colors: obsidian },
  { id: "binance", label: "Gold Dark", colors: binance },
  { id: "midnight", label: "Midnight Blue", colors: { ...binance, bg: "#060a12", surface: "#0a1020", raised: "#111a2e", border: "#18233a",
    borderStrong: "#263552", grid: "#0f1828", text: "#dfe7f5", muted: "#7c8aa5", faint: "#4a5770", accent: "#4f8cff", orange: "#22d3ee" } },
  { id: "terminal", label: "Terminal Green", colors: { ...binance, bg: "#030604", surface: "#070c08", raised: "#0d150f", border: "#142017",
    borderStrong: "#1f3324", grid: "#0b120c", text: "#d4f5dc", muted: "#6f9a79", faint: "#3e5a45", accent: "#39ff88", orange: "#c6ff3a",
    up: "#39ff88", down: "#ff4d6d" } },
  { id: "graphite", label: "Graphite", colors: { ...binance, bg: "#0e0e0f", surface: "#141416", raised: "#1b1b1e", border: "#242428",
    borderStrong: "#34343a", grid: "#19191c", text: "#ececec", muted: "#8e8e93", faint: "#5a5a60", accent: "#e5e5e5", orange: "#a1a1aa" } },
  { id: "paper", label: "Paper (light)", colors: { bg: "#f6f5f1", surface: "#ffffff", raised: "#efede7", border: "#e2dfd6", borderStrong: "#cdc9bd",
    grid: "#f0eee8", text: "#1d1c19", muted: "#6b6860", faint: "#a29e94", accent: "#855a00", orange: "#b83c0c",
    up: "#066a44", down: "#bd1e31", neutral: "#8a877e" } },
];

export interface LayoutTemplate { id: string; label: string; description: string }

export const LAYOUTS: LayoutTemplate[] = [
  { id: "frame", label: "Frame", description: "A thin rail and thin bars around the edge: the whole middle is yours (default)." },
  { id: "ribbon", label: "Ribbon", description: "Slim icon bar on the left with small labels." },
  { id: "sidebar", label: "Wide sidebar", description: "Left sidebar with names and a one-line description of each section." },
  { id: "tabs", label: "Top tabs", description: "Sections as tabs along the top; the full width goes to the content." },
  { id: "compact", label: "Compact", description: "Icons only and tighter spacing: more on screen at once." },
  { id: "focus", label: "Focus", description: "Minimal: icons only, no page hints or footer, maximum space for charts." },
];

/** `sky`: the moving background behind price charts (D-140), "none" for the plain colour. `name`: how the start page greets you (D-141). */
export interface Appearance { layout: string; preset: string; overrides: Partial<Palette>; sky?: string; name?: string; size?: number; order?: string[]; uiFont?: string; numberFont?: string; hide?: string[]; rows?: string }
/** How large the frame around the content is drawn, percent. Charts keep their own text size (their "Background and text" box). */
export const UI_SIZE = { min: 70, max: 130, step: 5, /** as far as a typed size goes */ least: 50, most: 200 };
const uiSize = (v: unknown): number => (typeof v === "number" && Number.isFinite(v) ? Math.min(UI_SIZE.most, Math.max(UI_SIZE.least, v)) : 100);

export const DEFAULT_APPEARANCE: Appearance = { layout: "frame", preset: "obsidian", overrides: {}, sky: "none", size: 100 };
/** The chart backgrounds (drawn by chart/sky.ts). */
export const SKY_IDS = ["none", "night", "aurora", "constellations", "deep"] as const;
let sky = "none";
/** The chosen chart background. Charts redraw when the theme version changes. */
export const chartSky = (): string => sky;
const STORAGE_KEY = "appearance.v1";
export const NAME_LENGTH = 40;
/** The start page's question, with the visitor's name if they gave one (D-141). */
export function greeting(name = ""): string {
  const n = name.replace(/\s+/g, " ").trim().slice(0, NAME_LENGTH);
  return n ? `Where do you want to go, ${n}?` : "Where do you want to go?";
}

/** The colours currently in use (mutated by applyAppearance). */
export const palette: Palette = { ...obsidian };

/** Colours offered for drawings (D-122). Fixed, not theme colours: a drawing keeps the colour that was picked for it. */
export const DRAW_COLORS = ["#f6465d", "#f7931a", "#f0b90b", "#0ecb81", "#22d3ee", "#4f8cff", "#9b7cf6", "#e879c6", "#8a8d94", "#ffffff", "#1d1c19"];

/** Lines of compared markets, in this order (D-125). Fixed, and checked to stay apart for colour-blind readers on dark and light. */
export const COMPARE_COLORS = ["#c98a00", "#338ced", "#e76624", "#00a888", "#9887ef", "#e24d8b"];

/** Colours of linked terminal panels (D-123). Fixed: a group keeps its colour in every theme. */
export const GROUP_COLORS = { a: "#9b7cf6", b: "#4f8cff", c: "#0ecb81", d: "#f0b90b" } as const;

/** Pieces of the top bar that can be left out (customisation C5). Alerts still ring with the bell hidden. */
export const TOPBAR_PARTS = [
  { id: "prices", label: "Live prices" }, { id: "health", label: "Data health" },
  { id: "bell", label: "Alerts bell" }, { id: "event", label: "Next event countdown" }, { id: "zone", label: "Time zone" },
];
const hidden = (v: unknown): string[] => TOPBAR_PARTS.map((p) => p.id).filter((id) => Array.isArray(v) && v.includes(id));

export const ROW_HEIGHTS = [{ id: "tight", label: "Tight (more rows)" }, { id: "normal", label: "Normal" }, { id: "airy", label: "Airy" }];
const rowHeight = (v: unknown): string => ROW_HEIGHTS.find((r) => r.id === v)?.id ?? "normal";

/** Fonts to choose from: the two bundled ones first, then ones the computer already has (nothing is downloaded). */
export const UI_FONTS = [
  { id: "grotesk", label: "Space Grotesk (default)", css: '"Space Grotesk Variable", "Segoe UI", system-ui, sans-serif' },
  { id: "system", label: "Your computer's own", css: 'system-ui, "Segoe UI", Roboto, sans-serif' },
  { id: "humanist", label: "Verdana (wide, easy to read)", css: 'Verdana, "DejaVu Sans", sans-serif' },
  { id: "serif", label: "Georgia (with serifs)", css: 'Georgia, "Times New Roman", serif' },
  { id: "mono", label: "JetBrains Mono (all one width)", css: '"JetBrains Mono Variable", ui-monospace, Consolas, monospace' },
];
export const NUMBER_FONTS = [
  { id: "jetbrains", label: "JetBrains Mono (default)", css: '"JetBrains Mono Variable", ui-monospace, "Cascadia Mono", Consolas, monospace' },
  { id: "consolas", label: "Consolas", css: 'Consolas, "Cascadia Mono", ui-monospace, monospace' },
  { id: "courier", label: "Courier (typewriter)", css: '"Courier New", Courier, monospace' },
  { id: "grotesk", label: "Space Grotesk", css: '"Space Grotesk Variable", "Segoe UI", system-ui, sans-serif' },
  { id: "system", label: "Your computer's own", css: 'system-ui, "Segoe UI", Roboto, sans-serif' },
];
const fontOf = (list: typeof UI_FONTS, id: unknown) => list.find((f) => f.id === id) ?? list[0]!;

/** The fonts in use. Mutable like `palette`, so canvas charts draw with the chosen one. */
export const fonts = { ui: UI_FONTS[0]!.css, mono: NUMBER_FONTS[0]!.css };

/** "#0ecb81" -> "14, 203, 129" */
export function rgb(hex: string): string {
  const h = hex.replace("#", "");
  return [0, 2, 4].map((i) => parseInt(h.slice(i, i + 2), 16)).join(", ");
}

export function rgba(hex: string, alpha: number): string {
  return `rgba(${rgb(hex)}, ${Number(alpha.toFixed(3))})`;
}

/** Relative luminance (0 dark .. 1 light), for picking readable text on a colour. */
export function luminance(hex: string): number {
  const [r, g, b] = rgb(hex).split(", ").map((v) => {
    const c = Number(v) / 255;
    return c <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4;
  }) as [number, number, number];
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
}

/** Mix two colours (t = 0: a, t = 1: b). */
export function mix(a: string, b: string, t: number): string {
  const pa = rgb(a).split(", ").map(Number), pb = rgb(b).split(", ").map(Number);
  return "#" + pa.map((v, i) => Math.round(v + (pb[i]! - v) * t).toString(16).padStart(2, "0")).join("");
}

/**
 * Colour ramp of the live order-book heatmap (D-098), from little to much resting liquidity: the chart
 * background, then blue, cyan, yellow, orange, red and finally white (dark themes) or deep red (light themes).
 * A ramp with this many steps keeps both a thin book and a wall readable.
 */
export function heatRamp(p: Palette = palette): string[] {
  return luminance(p.surface) > 0.5
    ? [p.surface, "#cfe0f7", "#6aa3e6", "#21a6b5", "#d9b92a", "#ec8a1d", "#d4302a", "#5c0b0b"]
    : [p.surface, "#0d2a63", "#1765c9", "#16b8cf", "#e8dc45", "#f2992b", "#e5432f", "#fff3dc"];
}

export function resolvePalette(a: Appearance): Palette {
  const preset = PRESETS.find((p) => p.id === a.preset) ?? PRESETS[0]!;
  return { ...preset.colors, ...a.overrides };
}

/** Near black or white, whichever reads better on this colour. */
function inkOn(colour: string): string {
  const l = luminance(colour), black = (l + 0.05) / (luminance("#0b0b0b") + 0.05), white = 1.05 / (l + 0.05);
  return black > white ? "#0b0b0b" : "#ffffff";
}

/** CSS variables for a palette, including the derived tints the stylesheet uses. */
export function cssVariables(p: Palette): Record<string, string> {
  const light = luminance(p.bg) > 0.5;
  return {
    "--bg": p.bg, "--surface": p.surface, "--raised": p.raised, "--border": p.border, "--border-strong": p.borderStrong,
    "--grid": p.grid, "--text": p.text, "--muted": p.muted, "--faint": p.faint,
    "--accent": p.accent, "--accent-hover": mix(p.accent, light ? "#000000" : "#ffffff", 0.18),
    "--accent-soft": rgba(p.accent, light ? 0.14 : 0.10), "--accent-line": rgba(p.accent, 0.45),
    "--on-accent": inkOn(p.accent),
    "--orange": p.orange, "--up": p.up, "--down": p.down, "--neutral": p.neutral,
    "--up-soft": rgba(p.up, 0.10), "--down-soft": rgba(p.down, 0.10),
    "--up-line": rgba(p.up, 0.35), "--down-line": rgba(p.down, 0.40),
    "--warn-soft": rgba(p.accent, light ? 0.10 : 0.07), "--eth-shade": rgba(p.accent, light ? 0.07 : 0.035),
    "--heat-ramp": `linear-gradient(90deg, ${heatRamp(p).join(", ")})`,
    "--shadow": light ? "rgba(0, 0, 0, 0.15)" : "rgba(0, 0, 0, 0.6)",
  };
}

let version = 0;
const listeners = new Set<(v: number) => void>();

export function themeVersion(): number {
  return version;
}

export function onThemeChange(fn: (v: number) => void): () => void {
  listeners.add(fn);
  return () => listeners.delete(fn);
}

let applied = "";
/** Apply an appearance: palette, CSS variables, layout attribute; remember it in this browser. */
export function applyAppearance(a: Appearance, persist = true): void {
  if (persist) {
    try { localStorage.setItem(STORAGE_KEY, JSON.stringify({ ...a, v: 3 })); } catch { /* private window: not remembered */ }
  }
  // Typing a name changes no colour, so the charts are not redrawn for it.
  const look = JSON.stringify({ ...a, name: undefined, order: undefined });
  if (look === applied) return;
  applied = look;
  Object.assign(palette, resolvePalette(a));
  const root = document.documentElement;
  for (const [k, v] of Object.entries(cssVariables(palette))) root.style.setProperty(k, v);
  Object.assign(fonts, { ui: fontOf(UI_FONTS, a.uiFont).css, mono: fontOf(NUMBER_FONTS, a.numberFont).css });
  root.style.setProperty("--font-ui", fonts.ui);
  root.style.setProperty("--font-mono", fonts.mono);
  root.dataset.hide = hidden(a.hide).join(" ");
  root.dataset.rows = rowHeight(a.rows);
  root.dataset.layout = LAYOUTS.some((l) => l.id === a.layout) ? a.layout : "frame";
  root.style.setProperty("--ui-size", String(uiSize(a.size) / 100));
  sky = (SKY_IDS as readonly string[]).includes(a.sky ?? "") ? a.sky! : "none";
  root.style.colorScheme = luminance(palette.bg) > 0.5 ? "light" : "dark";
  version += 1;
  listeners.forEach((fn) => fn(version));
}

export function loadAppearance(): Appearance {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return DEFAULT_APPEARANCE;
    const parsed = JSON.parse(raw) as Partial<Appearance>;
    const overrides = Object.fromEntries(Object.entries(parsed.overrides ?? {})
      .filter(([k, v]) => TOKENS.some((t) => t.key === k) && typeof v === "string" && /^#[0-9a-f]{6}$/i.test(v)));
    // Before D-132 gold was the default and was stored as a choice; unchanged gold moves to the new default once.
    const saved = (parsed as { v?: number }).v ?? 1;
    const old = saved < 2 && (parsed.preset ?? "binance") === "binance" && !Object.keys(overrides).length;
    // Before the Frame layout, "ribbon" was the default and was stored as a choice: it moves once.
    const layout = !parsed.layout || (saved < 3 && parsed.layout === "ribbon") ? "frame" : parsed.layout;
    const chosenSky = (SKY_IDS as readonly string[]).includes(parsed.sky ?? "") ? parsed.sky! : "none";
    const order = Array.isArray(parsed.order) ? parsed.order.filter((x): x is string => typeof x === "string").slice(0, 40) : [];
    return { ...(order.length ? { order } : {}), ...(rowHeight(parsed.rows) !== "normal" ? { rows: parsed.rows } : {}), ...(hidden(parsed.hide).length ? { hide: hidden(parsed.hide) } : {}), layout, size: uiSize(parsed.size), ...(fontOf(UI_FONTS, parsed.uiFont).id !== UI_FONTS[0]!.id ? { uiFont: parsed.uiFont } : {}), ...(fontOf(NUMBER_FONTS, parsed.numberFont).id !== NUMBER_FONTS[0]!.id ? { numberFont: parsed.numberFont } : {}), preset: old ? "obsidian" : parsed.preset ?? "obsidian", overrides, sky: chosenSky,
      name: typeof parsed.name === "string" ? parsed.name.slice(0, NAME_LENGTH) : "" };
  } catch {
    return DEFAULT_APPEARANCE;
  }
}

/** Charts and other imperative drawings re-apply their colours when this number changes. */
export const ThemeVersionContext = createContext(0);
export function useThemeVersion(): number {
  return useContext(ThemeVersionContext);
}

/** Shared lightweight-charts options, read from the current palette. */
export function chartLayout() {
  return {
    layout: {
      background: { color: palette.surface },
      textColor: palette.muted,
      fontFamily: fonts.mono,
      fontSize: 12,
      // Panes (price, volume, indicators) are resized by dragging the line between them (D-097).
      panes: { separatorColor: palette.borderStrong, separatorHoverColor: rgba(palette.accent, 0.35), enableResize: true },
      attributionLogo: true,
    },
    grid: { vertLines: { color: palette.grid }, horzLines: { color: palette.grid } },
    rightPriceScale: { borderColor: palette.border },
  };
}

export function crosshairColors() {
  return {
    vertLine: { color: rgba(palette.accent, 0.35), labelBackgroundColor: palette.raised },
    horzLine: { color: rgba(palette.accent, 0.35), labelBackgroundColor: palette.raised },
  };
}
