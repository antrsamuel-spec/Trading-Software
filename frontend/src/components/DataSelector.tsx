import type { DataSelection, Meta } from "../api";
import { TickerSearch } from "./TickerSearch";
import { ORDERFLOW_DAYS } from "../setup";

const SOURCE_LABELS: Record<string, string> = {
  yfinance: "Yahoo continuous (unadjusted)",
  "yfinance-contracts": "Yahoo contracts (back-adjusted)",
  databento: "Databento (back-adjusted)",
  binance: "Binance perpetual (free)",
};

/** "1d" is shown as "1D", as on most charting platforms. */
export function intervalLabel(interval: string): string {
  return interval === "1d" ? "1D" : interval;
}

export function sourceLabel(name: string): string {
  return SOURCE_LABELS[name] ?? name;
}

/** The market a tab starts on: BTC when available (crypto-only version, D-093), else the first one listed. */
export function defaultSymbol(meta: Meta): string {
  return meta.symbols.some((s) => s.symbol === "BTC") ? "BTC" : meta.symbols[0]?.symbol ?? "BTC";
}

/** Keep the lookback valid for the interval (Yahoo limits differ per interval). */
export function normalizeDays(meta: Meta, interval: string, days: number): number {
  const options = meta.lookback_options[interval] ?? [];
  return options.includes(days) ? days : (meta.default_lookback_days[interval] ?? options[0] ?? 5);
}

/** Each instrument has its own data sources; switching symbol picks a valid one. */
export function sourceFor(meta: Meta, symbol: string, current: string): string {
  const spec = meta.symbols.find((s) => s.symbol === symbol);
  if (!spec) return current;
  return spec.sources.includes(current) ? current : spec.default_source;
}

interface Props {
  meta: Meta;
  value: DataSelection;
  onChange: (next: DataSelection) => void;
  idPrefix: string;
  timeframeButtons?: boolean;
  symbolAndIntervalOnly?: boolean; // footprint mode has its own window controls
  orderflow?: boolean;              // order-flow strategies: coins with trade files, whole past days
  positioning?: boolean;            // positioning data: coins with Binance positioning data (Phase 9)
  exclude?: string[];               // intervals not offered here (footprints: no 1d)
  symbolOnly?: boolean;             // the live order-book heatmap has no timeframe (D-098)
}

export function DataSelector({ meta, value, onChange, idPrefix, timeframeButtons = false, symbolAndIntervalOnly = false, orderflow = false, positioning = false, exclude = [], symbolOnly = false }: Props) {
  const intervals = meta.intervals.filter((i) => !exclude.includes(i));
  const symbols = meta.symbols.filter((s) => (!orderflow || s.has_trade_data) && (!positioning || s.has_positioning_data));
  const dayOptions = orderflow ? ORDERFLOW_DAYS : (meta.lookback_options[value.interval] ?? []);
  const id = (name: string) => (idPrefix ? `${idPrefix}-${name}` : name);
  const setInterval_ = (interval: string) =>
    onChange({ ...value, interval, days: orderflow ? value.days : normalizeDays(meta, interval, value.days) });
  const allowed = meta.symbols.find((s) => s.symbol === value.symbol)?.sources ?? [];

  return (
    <>
      <label>
        Symbol
        <TickerSearch id={id("symbol")} symbols={symbols} value={value.symbol}
          onChange={(symbol) => onChange({ ...value, symbol, source: sourceFor(meta, symbol, value.source) })} />
      </label>
      {symbolOnly ? null : timeframeButtons ? (
        <div className="timeframes" id={id("timeframes")} role="group" aria-label="Timeframe">
          {intervals.map((interval) => (
            <button
              key={interval}
              type="button"
              aria-pressed={interval === value.interval}
              onClick={() => setInterval_(interval)}
            >
              {intervalLabel(interval)}
            </button>
          ))}
        </div>
      ) : (
        <label>
          Interval
          <select id={id("interval")} value={value.interval} onChange={(e) => setInterval_(e.target.value)}>
            {intervals.map((interval) => (
              <option key={interval} value={interval}>
                {intervalLabel(interval)}
              </option>
            ))}
          </select>
        </label>
      )}
      {!symbolAndIntervalOnly && !symbolOnly && (<>
      <label>
        {orderflow ? "Whole past days" : "Range"}
        <select
          id={id("range")}
          value={value.days}
          onChange={(e) => onChange({ ...value, days: Number(e.target.value) })}
        >
          {dayOptions.map((days) => (
            <option key={days} value={days}>
              {days === 1 ? "1 day" : `${days} days`}
            </option>
          ))}
        </select>
      </label>
      <label>
        Source
        <select id={id("source")} value={value.source} onChange={(e) => onChange({ ...value, source: e.target.value })}>
          {meta.sources
            .filter((s) => allowed.includes(s.name))
            .map((s) => (
              <option key={s.name} value={s.name} disabled={!s.available} title={s.problem ?? ""}>
                {s.available ? sourceLabel(s.name) : `${sourceLabel(s.name)}: not configured`}
              </option>
            ))}
        </select>
      </label>
      </>)}
    </>
  );
}
