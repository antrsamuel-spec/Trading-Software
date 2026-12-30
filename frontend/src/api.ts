// Typed client for the engine's API. Shapes mirror src/tradinglab/api/*.py.
import { engineFetch, type EngineResponse } from "./engine/client";
import type { EventsResponse, Idea, ScanResponse } from "./lab";

export type Session = "rth" | "eth" | "closed" | "continuous" | "day";

export interface Freshness {
  status: "fresh" | "stale" | "no_data";
  data_as_of: string | null;
  checked_at: string;
  market_reference: string;
  market_open: boolean;
  staleness_minutes: number | null;
  threshold_minutes: number;
  message: string;
}

export interface Bar {
  time: number;
  open: number;
  high: number;
  low: number;
  close: number;
  volume: number;
  session: Session;
  provisional: boolean;
  trade_date?: string;   // daily bars: the trading day they cover
}

export interface RollRecord {
  from_contract: string;
  to_contract: string;
  roll_date: string;
  switch_at_utc: string;
  reference_bar_utc: string;
  old_close: number;
  new_close: number;
  adjustment_points: number;
}

export interface ObservedRoll {
  provider_symbol: string;
  first_bar_utc: string;
  from_contract: string;
  to_contract: string;
  approx_gap_points: number;
  evidence: string;
}

export interface Quality {
  expected: number;
  present: number;
  missing: number;
  unexpected: number;
  present_pct: number;
  largest_gap_start: string | null;
  largest_gap_bars: number;
  calendar_covers_range: boolean;
}

export interface CacheStats {
  days_total: number;
  days_from_cache: number;
  days_fetched: number;
  provider_calls: number;
}

export interface BarsResponse {
  symbol: string;
  interval: string;
  source: string;
  continuity: string;
  back_adjusted: boolean;
  rolls: RollRecord[];
  observed_rolls: ObservedRoll[];
  bars: Bar[];
  freshness: Freshness;
  quality: Quality;
  cache: CacheStats;
  warnings: string[];
}

export interface SymbolInfo {
  symbol: string;
  name: string;
  exchange: string;
  tick_size: number;
  tick_value: number;
  point_value: number;
  sources: string[];
  default_source: string;
  quantity_step: number;
  commission_model: "per_contract" | "percent";
  commission_rate_per_side: number;
  has_trade_data: boolean;
  footprint_row_size: number | null;
  has_options_data?: boolean;
  has_positioning_data?: boolean;
  always_open: boolean;
  base_asset?: string;        // crypto: the coin, e.g. "SOL" (D-093)
  tags: string[];             // crypto: Binance's categories, e.g. ["Layer-1"] (D-093)
  binance_symbol?: string | null; // crypto: Binance's name, e.g. "BTCUSDT" (live heatmap, D-098)
  expires?: string | null;        // a dated future: the day it ends, "2026-12-25" (D-196)
  underlying?: string | null;     // Binance: what it follows: COIN, INDEX, EQUITY, HK_EQUITY, COMMODITY, FX ... (D-145)
  home_market?: string | null;    // the exchange whose opening hours matter for it, a key of Meta.home_markets
  listed?: string | null;         // first day of trading, e.g. "2026-01-28"
}

export interface FootprintLevel {
  price: number;
  bid: number;
  ask: number;
  unknown: number;
  delta: number;
  total: number;
}

export interface FootprintBar {
  time: number;
  open: number;
  high: number;
  low: number;
  close: number;
  volume: number;
  bid: number;
  ask: number;
  unknown: number;
  delta: number;
  cumulative_delta: number;
  /** Epoch seconds from which the running total counts without a hole. */
  cumulative_from?: number;
  poc: number;
  trades: number;
  complete: boolean;
  exact: boolean;
  levels: FootprintLevel[];
}

export interface FootprintResponse {
  symbol: string;
  interval: string;
  mode: "live" | "past day";
  window: { start: string; end: string };
  row_size: number;
  quantity_step: number;
  source: string;
  bars: FootprintBar[];
  trades: number;
  freshness: Freshness;
  cache: { hours_from_cache: number; hours_from_daily_files: number; hours_from_live: number };
  warnings: string[];
  notes: string[];
  history?: { total_hours: number; missing_hours: number; ready_hours: number; loading: boolean;
              eta_minutes: number; error: string | null };
  /** Live mode: where the browser's trade stream takes over (D-109); null for a past day. */
  live_join?: { covered_until_ms: number; last_trade_id: number | null } | null;
}

export interface FootprintQuery { symbol: string; interval: string; row_size: number; minutes: number }

export interface SourceInfo {
  name: string;
  available: boolean;
  problem: string | null;
  back_adjusted: boolean;
}

export interface LegalInfo {
  operator: { name: string; address: string; email: string; country: string; content_responsible: string };
  governing_law: string;
  commercial: boolean;
  public_sources: string[];
  versions: { terms: string; privacy: string; updated: string };
  complete: boolean;
  missing: string[];
}

export interface AccessInfo {
  remote: boolean;
  owner: boolean;
  reason: string;
  read_only: boolean;
  public_sources: string[];
  owner_only_sources: string[];
  code_configured: boolean;
}

export interface Meta {
  symbols: SymbolInfo[];
  intervals: string[];
  sources: SourceInfo[];
  default_source: string;
  max_staleness_minutes: number;
  lookback_options: Record<string, number[]>;
  default_lookback_days: Record<string, number>;
  home_markets?: Record<string, import("./homeHours").HomeMarket>;
  /** Share splits known when this version was made (D-146); later ones are recognised in the candles. */
  splits?: import("./live/splits").Split[];
  splits_checked_until?: number;
}

export interface ParamInfo {
  name: string;
  kind: "int" | "float";
  default: number;
  minimum: number;
  maximum: number;
  description: string;
}

export interface StrategyInfo {
  name: string;
  label: string;
  description: string;
  parameters: ParamInfo[];
  needs_orderflow?: boolean;
  builder?: boolean;
  needs_alt?: boolean;
  version?: string;      // builder strategies: changes with their content (D-134)
  risk?: RiskSettings;   // builder strategies: their own risk settings
}

export interface ExecutionSettings {
  commission_per_contract_per_side: number;
  commission_rate_per_side: number | null;
  slippage_ticks: number;
  initial_capital: number;
  close_at_end: boolean;
}

export interface RiskSettings {
  stop_mode: "strategy" | "none" | "points" | "atr" | "percent";
  stop_value: number;
  atr_period: number;
  target_mode: "none" | "r_multiple" | "points";
  target_value: number;
  sizing_mode: "fixed" | "risk_percent";
  risk_percent: number;
  max_bars_in_trade: number;
  daily_loss_limit: number;
}

export interface StrategiesResponse {
  strategies: StrategyInfo[];
  execution_defaults: ExecutionSettings;
  commission_is_placeholder: boolean;
  risk_defaults: RiskSettings;
}

export interface SplitGroup { group: string; trades: number; win_rate: number; net_pnl: number; expectancy: number }
export interface Metrics {
  expectancy?: number | null; average_r?: number | null; trades_with_risk?: number; sortino?: number | null; calmar?: number | null;
  longest_losing_streak?: number; longest_underwater_days?: number; average_mae?: number | null; average_mfe?: number | null;
  net_pnl: number;
  return_pct: number;
  trades: number;
  wins: number;
  losses: number;
  win_rate: number | null;
  average_win: number | null;
  average_loss: number | null;
  profit_factor: number | null;
  max_drawdown: number;
  max_drawdown_pct: number;
  sharpe: number | null;
  time_in_market_pct: number;
  total_commission: number;
  total_slippage: number;
  bars: number;
  trading_days: number;
  /** Payments of a perpetual contract while a position was held, dividends included: received (+) or paid (−). */
  total_funding?: number;
}

export interface TradeRow {
  direction: "long" | "short";
  quantity: number;
  entry_time: string;
  entry_price: number;
  exit_time: string;
  exit_price: number;
  bars_held: number;
  gross_pnl: number;
  commission: number;
  net_pnl: number;
  exit_reason: string;
  entry_tag: string;
  funding?: number;
}

export interface Point {
  time: number;
  value: number | null;
}

export interface DataWindow {
  start: string;
  end: string;
  bars: number;
}

export interface BacktestResponse {
  benchmark?: { time: number; value: number | null }[];
  benchmark_metrics?: { net_pnl: number; return_pct: number; max_drawdown: number; max_drawdown_pct: number; funding: number };
  splits?: Record<string, SplitGroup[]>;
  fingerprint: string;
  strategy: string;
  params: Record<string, number>;
  symbol: string;
  interval: string;
  source: string;
  config: ExecutionSettings;
  metrics: Metrics;
  trades: TradeRow[];
  equity: Point[];
  drawdown: Point[];
  drawdown_pct: Point[];
  assumptions: string[];
  data_window: DataWindow;
  freshness: Freshness;
  warnings: string[];
  risk: RiskSettings | null;
  skipped_entries: number;
  lookahead_check?: { passed: boolean; cuts: number[]; problems: string[]; note?: string };
}

export interface DataSelection {
  symbol: string;
  interval: string;
  source: string;
  days: number;
}

export interface BacktestRequest extends DataSelection {
  start?: string;
  end?: string;
  strategy: string;
  params: Record<string, number>;
  commission?: number;
  commission_rate?: number; // fraction of the fill's value, for percent-model instruments
  slippage_ticks?: number;
  initial_capital?: number;
  risk?: RiskSettings | null;
}

export type RankBy = "net_pnl" | "sharpe" | "profit_factor";

export interface OptimizeRequest extends BacktestRequest {
  mode: "split" | "walk_forward";
  grid: Record<string, number[]>;
  train_fraction: number;
  folds: number;
  rank_by: RankBy;
}

export interface SweepRow {
  params: Record<string, number>;
  in_sample: Metrics;
  out_of_sample: Metrics;
}

export interface SweepResponse {
  mode: "split";
  strategy: string;
  warning: string;
  rank_by: RankBy;
  train_window: DataWindow;
  test_window: DataWindow;
  rows: SweepRow[];
  warnings: string[];
}

export interface FoldResult {
  number: number;
  train: { start: string; end: string };
  test: { start: string; end: string };
  chosen: Record<string, number>;
  in_sample: Metrics;
  out_of_sample: Metrics;
}

export interface WalkForwardResponse {
  mode: "walk_forward";
  strategy: string;
  warning: string;
  rank_by: RankBy;
  folds: FoldResult[];
  combined_out_of_sample: { net_pnl: number; trades: number; win_rate: number | null; in_sample_net_pnl: number };
  warnings: string[];
}

export type OptimizeResponse = SweepResponse | WalkForwardResponse;

export class ApiError extends Error {}

/** Pull a readable message out of any error body the backend can produce. */
export function errorMessage(body: unknown, status: number): string {
  if (body && typeof body === "object") {
    const record = body as { message?: unknown; detail?: unknown };
    if (typeof record.message === "string") return record.message;
    if (Array.isArray(record.detail)) {
      return record.detail
        .map((d: { loc?: unknown[]; msg?: string }) => `${(d.loc ?? []).slice(1).join(".")}: ${d.msg ?? ""}`)
        .join("; ");
    }
    if (typeof record.detail === "string") return record.detail;
  }
  return `Request failed (HTTP ${status})`;
}

async function request<T>(url: string, init?: RequestInit): Promise<T> {
  let response: EngineResponse;
  try {
    // The engine runs in this browser (D-092): the same /api requests, answered by a Web Worker.
    response = await engineFetch(url, init);
  } catch (error) {
    throw new ApiError(`The research engine is not available: ${(error as Error).message}`);
  }
  let body: unknown = null;
  try {
    body = await response.json();
  } catch {
    /* non-JSON body; handled below */
  }
  if (!response.ok) throw new ApiError(errorMessage(body, response.status));
  return body as T;
}

const post = (body: unknown): RequestInit => ({
  method: "POST",
  headers: { "Content-Type": "application/json" },
  body: JSON.stringify(body),
});

export interface GammaStrike {
  strike: number; call_gex: number; put_gex: number; net_gex: number; call_oi: number; put_oi: number;
}

export interface GammaResponse {
  estimate: true;
  label: "ESTIMATE";
  symbol: string;
  source: string;
  spot: number;
  total_gex: number;
  zero_gamma: number | null;
  call_wall: number | null;
  put_wall: number | null;
  by_strike: GammaStrike[];
  profile: { price: number; total_gex: number }[];
  options_used: number;
  expiries: string[];
  max_days: number;
  as_of: string;
  freshness: Freshness;
  assumptions: string[];
  recording?: { active: boolean; snapshots: number; first: string | null; last: string | null };
}

/** One short download step of the engine (D-135): `wait` is how many seconds to rest before the next one. */
export interface LoadStep { stage: "candles" | "funding" | "spot" | "hours"; done: number; total: number; wait: number; ready: boolean }
export interface RankingRequest { score: "return" | "funding" | "volatility"; lookback: number; skip: number; hold: number; universe: number; picks: number; reverse: boolean;
  side: "long_short" | "long" | "short"; weighting: "equal" | "inverse_vol"; days: number; capital: number; cost: number }
export interface RankingResponse {
  fingerprint: string; warnings: string[]; window: { start: string; end: string }; coins_loaded: number;
  metrics: { net_pnl: number; return_pct: number; max_drawdown_pct: number; sharpe: number | null; t: number | null; days: number; rebalancings: number; turnover_pct: number;
    beta: number | null; market_return_pct: number | null };
  halves: (number | null)[]; parts: { long: number; short: number; funding: number; costs: number };
  years: { year: number; days: number; long: number; short: number; funding: number; costs: number; net: number; sharpe: number | null }[];
  best_coins: { coin: string; pnl: number }[]; worst_coins: { coin: string; pnl: number }[]; delisted: string[];
  rebalancings: { day: string; long: string[]; short: string[]; traded: number; coins: number }[]; equity: Point[]; drawdown: Point[]; market: Point[];
}

export interface TwoLegRequest { symbol: string; mode: "always" | "signal"; lookback: number; enter: number; leave: number; leverage: number; refill: number; maintenance: number; days: number;
  capital: number; spot_cost: number; perp_cost: number }
export interface TwoLegResponse {
  fingerprint: string; symbol: string; rules: { maintenance: number; leverage: number }; warnings: string[]; window: { start: string; end: string };
  metrics: { net_pnl: number; return_pct: number; yearly_pct: number; max_drawdown_pct: number; sharpe: number | null; t: number | null; days: number; held_pct: number; liquidations: number;
    openings: number; refills: number; nearest_liquidation_pct: number | null; funding_yearly_pct: number };
  parts: { price: number; funding: number; costs: number; liquidation: number };
  years: { year: number; days: number; price: number; funding: number; costs: number; liquidation: number; net: number }[];
  events: { time: string; what: string; amount: number; price?: number }[]; equity: Point[]; drawdown: Point[]; margin: Point[];
}

/** A coin whose history is kept on this computer (D-137). */
export interface KeptCoin { symbol: string; complete: boolean; to_load_days: number;
  oi: { from: string | null; to: string | null; values: number; gaps: number; gap_hours: number; gap_list: { from: string; hours: number }[]; changed: number };
  funding: { from: string | null; to: string | null; values: number; changed: number } }

export interface Percentiles { p5: number; p25: number; p50: number; p75: number; p95: number }

export interface RobustnessRequest extends BacktestRequest {
  runs: number;
  seed: number;
  trials: number;
  trial_sharpes?: number[] | null;
}

export interface RobustnessResponse {
  trades: number;
  days: number;
  seed: number;
  reshuffle: { runs: number; max_drawdown: Percentiles; actual_max_drawdown: number; worse_than_actual_pct: number } | null;
  bootstrap: { runs: number; net_pnl: Percentiles; loss_probability_pct: number;
               histogram: { from: number; to: number; count: number }[] } | null;
  sharpe_interval: { runs: number; low_90: number; median: number; high_90: number; below_zero_pct: number } | null;
  sharpe_tests: { sharpe_annual: number; days: number; skew: number; kurtosis: number; psr: number; trials: number;
                  luck_benchmark_annual: number; dsr: number; variance_source: string } | null;
  stress: { label: string; commission_multiplier: number; slippage_multiplier: number; net_pnl: number;
            sharpe: number | null; max_drawdown: number; trades: number; total_costs: number }[];
  actual: { net_pnl: number; max_drawdown: number; sharpe: number | null };
  warnings: string[];
  data_warnings: string[];
  strategy: string;
  params: Record<string, number>;
  fingerprint: string;
  data_window: { start: string; end: string; bars: number };
}

export interface BuilderSaved {
  slug: string;
  strategy?: string;
  definition: unknown;
  tunables: { name: string; kind: string; value: number; description: string }[];
  summary: Record<string, string[]>;
}

export interface PortfolioLegSaved {
  symbol: string; interval: string; source: string; days: number | null; strategy: string;
  params: Record<string, number>; risk: RiskSettings | null; label: string | null;
}

export interface PortfolioResponse {
  name: string;
  capital: number;
  weighting: string;
  weights: number[];
  days: number;
  periods_per_year: number;
  metrics: { net_pnl: number; return_pct: number; max_drawdown: number; max_drawdown_pct: number; sharpe: number | null };
  contributions: number[];
  diversification: { sum_of_leg_drawdowns: number; portfolio_drawdown: number; drawdown_reduction_pct: number | null };
  correlation: (number | null)[][] | null;
  equity: Point[];
  drawdown: Point[];
  legs: { label: string; strategy: string; symbol: string; interval: string; weight: number; contribution: number;
          metrics: { net_pnl: number; trades: number; sharpe: number | null; max_drawdown: number };
          fingerprint: string; warnings: string[] }[];
  robustness?: {
    sharpe_interval: { low_90: number; high_90: number } | null;
    sharpe_tests: { psr: number; dsr: number; trials: number } | null;
    stress: { label: string; net_pnl: number; max_drawdown: number; sharpe: number | null }[];
  };
  warnings: string[];
}

export interface SignalBucket { bucket: number; count: number; mean_bps: number | null; median_bps: number | null; hit_rate: number | null; t_stat: number | null }
export interface SignalPart { ic: number | null; n: number; n_independent: number; t_stat: number | null; buckets: SignalBucket[]; spread_bps: number | null }
export interface SignalVerdict { level: "promising" | "too_small" | "unstable" | "noise"; text: string; direction: string | null;
  significant: boolean; out_of_sample_same_sign: boolean; beats_costs: boolean }
export interface SignalHorizon {
  horizon: number;
  in_sample: SignalPart; out_of_sample: SignalPart; all: SignalPart;
  stability: { periods: number; period: string; mean_ic: number | null; same_sign_pct: number | null; cumulative: { period: string; ic: number }[] };
  by_hour: { hour: number; ic: number | null; n: number }[];
  verdict: SignalVerdict;
}
export interface SignalResponse {
  symbol: string; interval: string; feature: unknown; feature_label: string;
  bars: number; in_sample_bars: number; out_of_sample_bars: number;
  window: { start: string; end: string; split: string | null };
  edges: number[]; buckets: number; feature_coverage_pct: number; round_trip_cost_bps: number;
  trials: number; required_t: number; horizons: SignalHorizon[]; best_horizon: number; summary: SignalVerdict; warnings: string[];
}

const put = (body: unknown): RequestInit => ({ ...post(body), method: "PUT" });

/** Liquidity heatmap (D-096). `book`: recorded order book; `bands`: Binance's daily depth archive. */
export type HeatmapSource = "book" | "bands";

export interface BookSample {
  symbol: string;
  as_of: string;
  row_size: number;
  levels: number;
  best_bid: number | null;
  best_ask: number | null;
  bids: [number, number][];   // [row low price, quantity]
  asks: [number, number][];
}

interface HeatmapBase {
  symbol: string;
  interval: string;
  window: { start: string; end: string };
  unit: "USD";
  warnings: string[];
  notes: string[];
}

export interface BookHeatmap extends HeatmapBase {
  source: "book";
  row_size: number;
  /** Columnar: bar open time, row index (row covers [k*row_size, (k+1)*row_size)), USD (negative = bids). */
  cells: { t: number[]; k: number[]; v: number[] };
  bar_minutes: Record<string, number>;
  recorded: { first: number | null; last: number | null; minutes: number; retention_days: number };
}

export interface BandsHeatmap extends HeatmapBase {
  source: "bands";
  /** Columnar: bar open time, band from lo to hi percent of the price (negative = below), USD. */
  cells: { t: number[]; lo: number[]; hi: number[]; v: number[] };
  pending_days: number;
  days_shown: number;
}

export type HeatmapResponse = BookHeatmap | BandsHeatmap;

/** CFTC positions (D-151): net position of each group in percent of all open contracts; `published` in seconds. */
export interface CotMarket { name: string; title: string; kind: "financial" | "commodity" }
export interface CotRow { report: string; published: number; oi: number | null; spec: number | null; inst: number | null; dealer: number | null; small: number | null; spec_chg: number | null; spec_z: number | null }
export interface CotReports extends CotMarket { rows: CotRow[] }

export interface LiquidityRow { at: number; soma: number; tga: number; rrp: number; net: number }
export interface FearRow { at: number; fear: number }
export interface AttentionRow { at: number; views: number }

export const api = {
  meta: () => request<Meta>("/api/meta"),
  legal: () => request<LegalInfo>("/api/legal"),
  access: () => request<AccessInfo>("/api/access"),
  bars: (selection: DataSelection) =>
    request<BarsResponse>(
      `/api/bars?${new URLSearchParams({ ...stringify(selection), provisional: "true" })}`,
    ),
  /** The candles of the `days` before `end` (epoch seconds); an empty list: there are none. */
  olderBars: (selection: DataSelection, days: number, end: number) =>
    request<Pick<BarsResponse, "bars">>(`/api/bars?${new URLSearchParams({ ...stringify(selection), days: String(days), end: String(end) })}`),
  cache: () => request<{ bytes: number; limit_mb: number }>("/api/cache"),
  changeCache: (change: { limit_mb?: number; clear?: boolean }) => request<{ bytes: number; limit_mb: number }>("/api/cache", post(change)),
  freshness: (symbol: string, asOf: string) =>
    request<Freshness>(`/api/freshness?${new URLSearchParams({ symbol, as_of: asOf })}`),
  strategies: () => request<StrategiesResponse>("/api/strategies"),
  tradesCsv: async (fingerprint: string) => (await engineFetch(`/api/backtest/${fingerprint}/trades.csv`)).text(),
  signals: (body: Pick<BacktestRequest, "symbol" | "interval" | "source" | "strategy" | "params">) => request<{ signals: { time: number; side: "long" | "short" }[] }>("/api/signals", post(body)),
  backtest: (body: BacktestRequest) => request<BacktestResponse>("/api/backtest", post(body)),
  optimize: (body: OptimizeRequest) => request<OptimizeResponse>("/api/optimize", post(body)),
  builderCatalogue: () => request<import("./builder").Catalogue>("/api/builder/catalogue"),
  builderList: () => request<{ strategies: { slug: string; name: string }[]; folder: string | null }>("/api/builder/strategies"),
  builderLoad: (slug: string) => request<BuilderSaved>(`/api/builder/strategies/${encodeURIComponent(slug)}`),
  builderSave: (definition: unknown, slug: string | null) =>
    request<BuilderSaved>("/api/builder/strategies", put({ definition, slug })),
  stopFootprintHistory: (symbol: string) => request<{ stopped: string }>(`/api/footprint/history?symbol=${encodeURIComponent(symbol)}`, { method: "DELETE" }),
  builderDelete: (slug: string) => request<{ deleted: string }>(`/api/builder/strategies/${encodeURIComponent(slug)}`, { method: "DELETE" }),
  portfolio: (body: unknown) => request<PortfolioResponse>("/api/portfolio", post(body)),
  portfolioList: () => request<{ portfolios: { slug: string; name: string; legs: number }[] }>("/api/portfolios"),
  portfolioLoad: (slug: string) => request<{ slug: string; portfolio: { name: string; legs: PortfolioLegSaved[];
    weighting: "equal" | "custom" | "inverse_vol"; weights: number[] | null; capital: number } }>(`/api/portfolios/${encodeURIComponent(slug)}`),
  portfolioSave: (body: unknown, slug: string | null) =>
    request<{ slug: string }>(`/api/portfolios${slug ? `?slug=${encodeURIComponent(slug)}` : ""}`, put(body)),
  portfolioDelete: (slug: string) => request<{ deleted: string }>(`/api/portfolios/${encodeURIComponent(slug)}`, { method: "DELETE" }),
  rankingStep: (body: RankingRequest) => request<LoadStep>("/api/ranking/step", post(body)),
  ranking: (body: RankingRequest) => request<RankingResponse>("/api/ranking", post(body)),
  twoLegStep: (body: TwoLegRequest) => request<LoadStep>("/api/two-legs/step", post(body)),
  twoLegs: (body: TwoLegRequest) => request<TwoLegResponse>("/api/two-legs", post(body)),
  history: () => request<{ coins: KeptCoin[] }>("/api/history"),
  historyFollow: (symbol: string) => request<{ coins: KeptCoin[] }>("/api/history/follow", post({ symbol })),
  historyUnfollow: (symbol: string) => request<{ coins: KeptCoin[] }>("/api/history/unfollow", post({ symbol })),
  historyStep: (symbol: string) => request<{ status: "ok" | "idle" | "error"; coin: KeptCoin }>("/api/history/step", post({ symbol })),
  historyDaily: (symbol: string) => request<{ oi: Point[]; funding: Point[] }>(`/api/history/daily?${new URLSearchParams({ symbol })}`),
  historyCsv: async (symbol: string, kind: "oi" | "funding") => (await engineFetch(`/api/history/csv?${new URLSearchParams({ symbol, kind })}`)).text(),
  signal: (body: unknown) => request<SignalResponse>("/api/signal", post(body)),
  events: (body: unknown) => request<EventsResponse>("/api/events", post(body)),
  scan: (body: unknown) => request<ScanResponse>("/api/scan", post(body)),
  scanIdeas: () => request<{ groups: string[]; ideas: Idea[] }>("/api/scan/ideas"),
  cotMarkets: () => request<{ markets: CotMarket[] }>("/api/cot"),
  cot: (name: string) => request<CotReports>(`/api/cot/${encodeURIComponent(name)}`),
  liquidity: () => request<{ rows: LiquidityRow[] }>("/api/money/liquidity"),
  fearGreed: () => request<{ rows: FearRow[] }>("/api/money/fear"),
  attention: (name: string) => request<{ name: string; articles: string[]; rows: AttentionRow[] }>(`/api/money/attention/${encodeURIComponent(name)}`),
  attentionSubjects: () => request<{ names: string[] }>("/api/money/subjects"),
  /** Loads the candles and payments of one market into this browser, for a test over many. */
  studyLoad: (body: DataSelection) => request<{ symbol: string; bars: number }>("/api/study/load", post(body)),
  robustness: (body: RobustnessRequest) => request<RobustnessResponse>("/api/robustness", post(body)),
  gamma: (symbol: string, maxDays: number) =>
    request<GammaResponse>(`/api/gamma?${new URLSearchParams({ symbol, max_days: String(maxDays) })}`),
  heatmap: (q: { symbol: string; interval: string; source: HeatmapSource; start: string }) =>
    request<HeatmapResponse>(`/api/heatmap?${new URLSearchParams(q)}`),
  heatmapSample: (symbol: string) =>
    request<BookSample>(`/api/heatmap/sample?${new URLSearchParams({ symbol })}`, { method: "POST" }),
  footprint: (query: FootprintQuery) =>
    request<FootprintResponse>(
      `/api/footprint?${new URLSearchParams(Object.fromEntries(Object.entries(query).map(([k, v]) => [k, String(v)])))}`,
    ),
};

function stringify(selection: DataSelection): Record<string, string> {
  return {
    symbol: selection.symbol,
    interval: selection.interval,
    source: selection.source,
    days: String(selection.days),
  };
}
