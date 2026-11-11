// A complete backtest setup: what the Backtest tab hands to the Optimize tab.
import type { DataSelection, Meta, RiskSettings, StrategiesResponse, StrategyInfo } from "./api";
import { normalizeDays } from "./components/DataSelector";

export interface Costs {
  commission: string;      // dollars per contract per side (CME)
  ratePercent: string;     // percent of value per side (crypto)
  slippage: string;        // ticks
  capital: string;         // dollars
}

export interface Setup {
  strategy: string;
  params: Record<string, number>;
  selection: DataSelection;
  risk: RiskSettings | null;
  costs: Costs;
}

/** Whole past days an order-flow backtest can use (each day is a large download). */
export const ORDERFLOW_DAYS = [1, 2, 3, 5, 7, 10, 14];

/** Order-flow strategies need trade data: BTC/ETH from Binance, whole past days. */
export function orderflowSelection(meta: Meta, selection: DataSelection): DataSelection {
  const withTrades = meta.symbols.filter((s) => s.has_trade_data);
  const spec = withTrades.find((s) => s.symbol === selection.symbol) ?? withTrades[0];
  if (!spec) return selection;
  return {
    ...selection,
    symbol: spec.symbol,
    source: spec.default_source,
    days: ORDERFLOW_DAYS.includes(selection.days) ? selection.days : 3,
  };
}

/** A setup sent to the Robustness tab, with how many settings were tried to find it. */
export interface RobustnessSeed {
  setup: Setup;
  trials: number;
  trialSharpes: number[] | null; // in-sample Sharpe of every setting tried, when it came from the optimizer
  origin: string;
}

/** A builder strategy's own risk settings, or null when it has none (A-01). */
/** Positioning data exists for BTC and ETH only: move the selection there if needed. */
export function positioningSelection(meta: Meta, selection: DataSelection): DataSelection {
  const ok = meta.symbols.filter((s) => s.has_positioning_data);
  if (ok.some((s) => s.symbol === selection.symbol) || !ok.length) return selection;
  const spec = ok[0]!;
  return { ...selection, symbol: spec.symbol, source: spec.default_source,
           days: normalizeDays(meta, selection.interval, selection.days) };
}

export function ownRisk(strategy: StrategyInfo, defaults: RiskSettings): RiskSettings | null {
  if (!strategy.risk) return null;
  return JSON.stringify(strategy.risk) === JSON.stringify(defaults) ? null : strategy.risk;
}

export function standardCosts(meta: Meta, strategies: StrategiesResponse): Costs {
  const d = strategies.execution_defaults;
  const crypto = meta.symbols.find((s) => s.commission_model === "percent");
  return {
    commission: String(d.commission_per_contract_per_side),
    ratePercent: String((crypto?.commission_rate_per_side ?? 0.0005) * 100),
    slippage: String(d.slippage_ticks),
    capital: String(d.initial_capital),
  };
}

/** Turn the cost text boxes into request fields for the chosen instrument. */
export function costFields(meta: Meta, symbol: string, costs: Costs) {
  const percent = meta.symbols.find((s) => s.symbol === symbol)?.commission_model === "percent";
  const number = (text: string, label: string) => {
    const value = Number(text);
    if (text.trim() === "" || !Number.isFinite(value) || value < 0) throw new Error(`${label}: enter a number of 0 or more`);
    return value;
  };
  return {
    ...(percent
      ? { commission_rate: number(costs.ratePercent, "Commission %") / 100 }
      : { commission: number(costs.commission, "Commission") }),
    slippage_ticks: number(costs.slippage, "Slippage"),
    initial_capital: number(costs.capital, "Starting capital"),
  };
}

/** Values around the current setting, inside the parameter's allowed range. */
export function gridAround(strategy: StrategyInfo, params: Record<string, number>, maxVaried = Infinity): Record<string, string> {
  const out: Record<string, string> = {};
  let varied = 0;
  for (const p of strategy.parameters) {
    const current = params[p.name] ?? p.default;
    if (p.name === "quantity" || varied >= maxVaried) {
      out[p.name] = String(current);
      continue;
    }
    const raw = [current * 0.75, current, current * 1.25].map((v) => (p.kind === "int" ? Math.round(v) : Math.round(v * 100) / 100));
    const values = [...new Set(raw.map((v) => Math.min(p.maximum, Math.max(p.minimum, v))))];
    out[p.name] = values.join(", ");
    if (values.length > 1) varied += 1;
  }
  return out;
}
