/** Strategy builder: types and pure helpers shared by the Builder tab and its tests. */

export interface IndicatorParam {
  name: string;
  kind: "int" | "float" | "source" | "market";
  default: number | string;
  minimum: number;
  maximum: number;
  label: string;
}

export interface IndicatorInfo {
  id: string;
  label: string;
  category: string;
  scale: string;
  params: IndicatorParam[];
  outputs: string[];
  description: string;
  orderflow: boolean;
  other?: boolean;   // looks at another market (D-150)
  alt?: boolean;
}

export interface OperatorInfo {
  id: string;
  label: string;
  needs_right: boolean;
  needs_right2: boolean;
  needs_bars: boolean;
}

export type Operand =
  | { kind: "value"; value: number }
  | { kind: "indicator"; id: string; output?: string; params?: Record<string, number | string>; offset?: number; mult?: number };

export interface Rule {
  left: Operand;
  op: string;
  right?: Operand;
  right2?: Operand;
  bars?: number;
}

export interface Section {
  mode: "all" | "any";
  rules: Rule[];
}

export interface Definition {
  name: string;
  description: string;
  filters: Section;
  long_entry: Section;
  short_entry: Section;
  long_exit: Section;
  short_exit: Section;
  exits: { opposite_signal: boolean; trailing: { mode: string; value: number; atr_period: number } };
  risk: Record<string, string | number>;
  limits: { quantity: number; max_entries_per_day: number };
}

export interface Catalogue {
  indicators: IndicatorInfo[];
  choices: number;
  operators: OperatorInfo[];
  sections: { id: string; label: string }[];
  sources: string[];
  trail_modes: string[];
  risk_modes: { stop: string[]; target: string[]; sizing: string[] };
  empty: Definition;
}

export type SectionKey = "filters" | "long_entry" | "short_entry" | "long_exit" | "short_exit";

export interface ComboOption {
  value: string;      // "id|output"
  label: string;
  category: string;
  search: string;     // lower-case text matched by the filter
}

/** One option per indicator output: "Bollinger Bands · upper". */
export function comboOptions(indicators: IndicatorInfo[]): ComboOption[] {
  const out: ComboOption[] = [];
  for (const ind of indicators) {
    for (const output of ind.outputs) {
      const label = ind.outputs.length > 1 ? `${ind.label} · ${output.replace(/_/g, " ")}` : ind.label;
      out.push({ value: `${ind.id}|${output}`, label, category: ind.category,
                 search: `${label} ${ind.id} ${ind.category} ${ind.description}`.toLowerCase() });
    }
  }
  return out;
}

/** Every word typed must appear somewhere in the option ("bol up" finds Bollinger upper). */
export function filterOptions(options: ComboOption[], query: string): ComboOption[] {
  const words = query.toLowerCase().split(/\s+/).filter(Boolean);
  if (!words.length) return options;
  return options.filter((o) => words.every((w) => o.search.includes(w)));
}

export function indicatorOperand(ind: IndicatorInfo, output?: string): Operand {
  const params: Record<string, number | string> = {};
  for (const p of ind.params) params[p.name] = p.default;
  return { kind: "indicator", id: ind.id, output: output ?? ind.outputs[0], params, offset: 0, mult: 1 };
}

/** A sensible right-hand side for a left operand: oscillators compare with a number, prices with a moving average. */
export function suggestRight(left: Operand, catalogue: Catalogue): Operand {
  if (left.kind !== "indicator") return { kind: "value", value: 0 };
  const ind = catalogue.indicators.find((i) => i.id === left.id);
  if (!ind) return { kind: "value", value: 0 };
  if (ind.scale === "oscillator") return { kind: "value", value: 50 };
  if (ind.scale === "flag") return { kind: "value", value: 1 };
  if (ind.scale === "price") {
    const sma = catalogue.indicators.find((i) => i.id === "sma");
    if (sma) return indicatorOperand(sma);
  }
  return { kind: "value", value: 0 };
}

export function newRule(catalogue: Catalogue): Rule {
  const close = catalogue.indicators.find((i) => i.id === "price_close")!;
  const left = indicatorOperand(close);
  return { left, op: "gt", right: suggestRight(left, catalogue) };
}

/** Keep a rule consistent when its operator changes (add or drop the right side, bounds, N bars). */
export function withOperator(rule: Rule, op: OperatorInfo, catalogue: Catalogue): Rule {
  const next: Rule = { left: rule.left, op: op.id };
  if (op.needs_right) next.right = rule.right ?? suggestRight(rule.left, catalogue);
  if (op.needs_right2) next.right2 = rule.right2 ?? { kind: "value", value: 100 };
  if (op.needs_bars) next.bars = rule.bars ?? 3;
  return next;
}

export function usesOrderflow(defn: Definition, catalogue: Catalogue): boolean {
  const flow = new Set(catalogue.indicators.filter((i) => i.orderflow).map((i) => i.id));
  const sections: SectionKey[] = ["filters", "long_entry", "short_entry", "long_exit", "short_exit"];
  return sections.some((s) => defn[s].rules.some((r) =>
    [r.left, r.right, r.right2].some((o) => o?.kind === "indicator" && flow.has(o.id))));
}

export function usesAlt(defn: Definition, catalogue: Catalogue): boolean {
  const alt = new Set(catalogue.indicators.filter((i) => i.alt).map((i) => i.id));
  const sections: SectionKey[] = ["filters", "long_entry", "short_entry", "long_exit", "short_exit"];
  return sections.some((s) => defn[s].rules.some((r) =>
    [r.left, r.right, r.right2].some((o) => o?.kind === "indicator" && alt.has(o.id))));
}

/** "Close after N bars" decides after N candles and fills at the next open, one candle later. Held for one candle only, a rule that is always true closes it. */
export function holdFor(d: Definition, catalogue: Catalogue, exits: ("long_exit" | "short_exit")[], hold: number): void {
  if (hold > 1) { d.risk = { ...d.risk, max_bars_in_trade: hold - 1 }; return; }
  const close = catalogue.indicators.find((i) => i.id === "price_close");
  if (close) for (const e of exits) d[e] = { mode: "any", rules: [{ left: { kind: "indicator", id: "price_close", output: "value", params: {}, offset: 0, mult: 1 }, op: "gt", right: { kind: "value", value: 0 } }] };
}

/**
 * A first strategy from a signal-lab result: enter in the direction the signal pointed when the feature
 * is in its most extreme in-sample bucket, hold for the tested horizon. A draft to review, not a finished strategy.
 */
export function signalToDefinition(catalogue: Catalogue, feature: Operand, label: string, edges: number[],
                                   ic: number, horizon: number): Definition {
  const defn: Definition = structuredClone(catalogue.empty);
  defn.name = `Signal - ${label}`.slice(0, 80);
  defn.description = `Draft from the signal lab: ${label}, ${horizon}-bar horizon, in-sample IC ${ic.toFixed(3)}. ` +
    "Enters when the feature is in its most extreme in-sample bucket, in the direction the lab measured; " +
    "exits after the tested horizon. Review before trusting; not advice.";
  const high = edges[edges.length - 1]!;
  const low = edges[0]!;
  const above = { left: feature, op: "gt", right: { kind: "value" as const, value: high } };
  const below = { left: feature, op: "lt", right: { kind: "value" as const, value: low } };
  defn.long_entry.rules = [ic >= 0 ? above : below];
  defn.short_entry.rules = [ic >= 0 ? below : above];
  defn.exits.opposite_signal = true;
  holdFor(defn, catalogue, ["long_exit", "short_exit"], horizon);
  return defn;
}

export function ruleCount(defn: Definition): number {
  return defn.filters.rules.length + defn.long_entry.rules.length + defn.short_entry.rules.length +
    defn.long_exit.rules.length + defn.short_exit.rules.length;
}
