import { useCallback, useEffect, useMemo, useRef, useState } from "react";

import { CANDLE_DEMOS, type DemoResult } from "../academy/demos";
import type { DemoRequest } from "../academy/guide";
import { LearnLink } from "../academy/LearnLink";
import { DataCredit } from "../legal/Notices";
import { ApiError, api, type BarsResponse, type DataSelection, type ExecutionSettings, type Freshness, type GammaResponse, type Meta } from "../api";
import { formatIso, type Zone } from "../format";
import { DataSelector, defaultSymbol, normalizeDays, sourceFor } from "./DataSelector";
import { FootprintPanel } from "./FootprintPanel";
import { GammaPanel, gammaLines } from "./GammaPanel";
import { HEATMAP_MODES, HeatmapStatus, useHeatmap, type HeatmapMode } from "./HeatmapPanel";
import { FreshnessBadge } from "./FreshnessBadge";
import { useThemeVersion } from "../theme";
import { PriceChart } from "./PriceChart";

const FRESHNESS_POLL_MS = 30_000;
const BARS_POLL_MS = 60_000;

interface Props {
  meta: Meta;
  zone: Zone;
  visible: boolean;
  /** Academy demonstration (D-090): sets market, timeframe and chart type, then annotates. */
  demo?: DemoRequest | null;
  execution?: ExecutionSettings;
  onDemo?: (key: string, result: DemoResult | "loading") => void;
  /** First market shown (public visitors start on a market they may see, D-091). */
  initialSymbol?: string;
}

export function ChartTab({ meta, zone, visible, demo = null, execution, onDemo, initialSymbol }: Props) {
  // "footprint" swaps the candle chart for footprint candles in the same style.
  const [chartType, setChartType] = useState<"candles" | "footprint">("candles");
  const [selection, setSelection] = useState<DataSelection>({
    symbol: initialSymbol ?? defaultSymbol(meta),
    interval: "5m",
    source: meta.default_source,
    days: meta.default_lookback_days["5m"] ?? 20,
  });
  const [payload, setPayload] = useState<BarsResponse | null>(null);
  const [keepView, setKeepView] = useState(false);
  const [freshness, setFreshness] = useState<Freshness | null>(null);
  const [unreachable, setUnreachable] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [showGamma, setShowGamma] = useState(false);
  const themeVersion = useThemeVersion();
  const [gamma, setGamma] = useState<GammaResponse | null>(null);
  const [heatMode, setHeatMode] = useState<HeatmapMode>("off");
  const requestId = useRef(0);
  const signature = useRef<string | null>(null);
  // Bars of another market or timeframe are never shown under the current selection's name, not even
  // while the new ones load (F-066): a slow load used to leave BTC's prices under "ETH 5m".
  const shown = payload && payload.symbol === selection.symbol && payload.interval === selection.interval ? payload : null;

  const load = useCallback(
    async (refresh: boolean) => {
      const id = ++requestId.current;
      try {
        const data = await api.bars(selection);
        if (id !== requestId.current) return; // a newer selection superseded this one
        const last = data.bars[data.bars.length - 1];
        const sig = last ? `${data.bars.length}:${last.time}:${last.close}:${last.volume}` : "empty";
        if (!refresh || sig !== signature.current) {
          setKeepView(refresh);
          setPayload(data);
        }
        signature.current = sig;
        setFreshness(data.freshness);
        setUnreachable(false);
        setError(data.warnings.length ? data.warnings.join(" ") : null);
      } catch (e) {
        if (id !== requestId.current) return;
        const message = e instanceof ApiError ? e.message : String(e);
        setError(message);
        if (!refresh) {
          // Never leave another selection's candles under this selection's name.
          signature.current = null;
          setPayload(null);
          setFreshness({
            status: "no_data", data_as_of: null, checked_at: "", market_reference: "", market_open: false,
            staleness_minutes: null, threshold_minutes: meta.max_staleness_minutes, message,
          });
        }
      }
    },
    [selection, meta.max_staleness_minutes],
  );

  useEffect(() => {
    if (chartType !== "candles") return;
    void load(false);
    const timer = window.setInterval(() => void load(true), BARS_POLL_MS);
    return () => window.clearInterval(timer);
  }, [load, chartType]);

  // Re-ask the server how old the data on screen is, without refetching it.
  useEffect(() => {
    const timer = window.setInterval(async () => {
      const asOf = shown?.freshness.data_as_of;
      if (!asOf) return;
      try {
        setFreshness(await api.freshness(selection.symbol, asOf));
        setUnreachable(false);
      } catch {
        setUnreachable(true);
      }
    }, FRESHNESS_POLL_MS);
    return () => window.clearInterval(timer);
  }, [shown, selection.symbol]);

  const levels = useMemo(
    () => (showGamma && gamma && gamma.symbol === selection.symbol ? gammaLines(gamma) : []),
    [showGamma, gamma, selection.symbol, themeVersion],
  );
  // A new demonstration switches the chart to what it needs (the user can change it afterwards).
  useEffect(() => {
    if (!demo) return;
    const s = demo.stop;
    setChartType(s.type);
    if (s.type === "candles") setShowGamma(s.gamma);
    setSelection((previous) => ({
      symbol: s.symbol,
      interval: s.interval,
      source: sourceFor(meta, s.symbol, previous.source),
      days: normalizeDays(meta, s.interval, s.days ?? meta.default_lookback_days[s.interval] ?? previous.days),
    }));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [demo?.key]);

  const demoResult = useMemo(() => {
    const fn = demo && demo.stop.type === "candles" ? CANDLE_DEMOS[demo.stop.demo] : undefined;
    if (!fn || !payload || payload.symbol !== selection.symbol || payload.interval !== selection.interval) return null;
    return fn({ bars: payload.bars, symbol: meta.symbols.find((x) => x.symbol === payload.symbol), interval: payload.interval, zone,
      rolls: payload.rolls, observed: payload.observed_rolls, execution });
  }, [demo, payload, selection.symbol, selection.interval, meta.symbols, zone, execution]);
  useEffect(() => {
    if (demo && demo.stop.type === "candles") onDemo?.(demo.key, demoResult ?? "loading");
  }, [demo, demoResult, onDemo]);

  const heat = useHeatmap(selection.symbol, selection.interval, chartType === "candles" ? heatMode : "off",
    shown?.bars ?? null, visible);
  const heatProps = useMemo(() => ({ cells: heat.cells, sample: heat.sample }), [heat.cells, heat.sample]);

  const stale = freshness?.status === "stale";
  const quality = shown?.quality;

  return (
    <div className="chart-tab">
      <div className="toolbar">
        <label title="Footprint candles need every individual trade (BTC and ETH)">
          Chart
          <select id="chart-type" value={chartType} onChange={(e) => {
            const next = e.target.value as "candles" | "footprint";
            setChartType(next);
            // Footprints need intraday bars: a daily selection moves to 4h.
            if (next === "footprint" && selection.interval === "1d") setSelection({ ...selection, interval: "4h" });
          }}>
            <option value="candles">Candles</option>
            <option value="footprint">Footprint</option>
          </select>
        </label>
        <LearnLink lesson="chart-tour" />
        <DataSelector meta={meta} value={selection} onChange={setSelection} idPrefix="" timeframeButtons
          exclude={chartType === "footprint" ? ["1d"] : []}
          symbolAndIntervalOnly={chartType === "footprint"} />
        {chartType === "candles" && (
          <label title="Estimated options gamma levels (BTC and ETH, from Deribit)">
            <input id="gamma-toggle" type="checkbox" checked={showGamma} onChange={(e) => setShowGamma(e.target.checked)} />
            Gamma levels (estimate)
          </label>
        )}
        {chartType === "candles" && showGamma && <LearnLink lesson="gamma" />}
        {chartType === "candles" && (
          <label title="Liquidity heatmap: where resting orders sat in Binance's order book (crypto)">
            Heatmap
            <select id="heatmap-mode" value={heatMode} onChange={(e) => setHeatMode(e.target.value as HeatmapMode)}>
              {HEATMAP_MODES.map((m) => <option key={m.value} value={m.value} title={m.title}>{m.label}</option>)}
            </select>
          </label>
        )}
        {chartType === "candles" && heatMode !== "off" && <LearnLink lesson="heatmap" />}
        {chartType === "candles" && <FreshnessBadge freshness={shown || freshness?.status === "no_data" ? freshness : null} unreachable={unreachable} zone={zone} />}
        {chartType === "candles" && <LearnLink lesson="freshness" />}
      </div>
      {chartType === "footprint" && (
        <FootprintPanel meta={meta} symbol={selection.symbol} interval={selection.interval} zone={zone} visible={visible}
          demo={demo} onDemo={onDemo} />
      )}
      {chartType === "candles" && (<>
      {(error || stale) && (
        <div id="banner" className="banner" role="alert">
          {stale ? freshness?.message : error}
        </div>
      )}
      <PriceChart
        payload={shown}
        symbol={meta.symbols.find((s) => s.symbol === selection.symbol)}
        zone={zone}
        keepView={keepView}
        levels={levels}
        annotations={demoResult?.annotations ?? null}
        annotationKey={demo ? `${demo.key}:${selection.symbol}:${selection.interval}` : null}
        heatmap={heatProps}
      />
      <HeatmapStatus mode={heatMode} state={heat} zone={zone} />
      {showGamma && <GammaPanel symbol={selection.symbol} zone={zone} visible={visible} onData={setGamma} />}
      <div className="footer">
        {!meta.symbols.find((x) => x.symbol === selection.symbol)?.always_open && (<>
          <span className="legend"><i className="swatch rth" />RTH 08:30–15:00 CT</span>
          <span className="legend"><i className="swatch eth" />Overnight (ETH)</span>
        </>)}
        <span className="legend"><i className="swatch provisional" />Provisional bar (from completed 5m bars)</span>
        <span id="continuity">{shown?.continuity ?? ""}</span>
        <span id="quality-info" className="muted">
          {quality &&
            `Data check: ${quality.present_pct}% of expected bars present (${quality.missing} missing` +
              (quality.largest_gap_bars > 1 && quality.largest_gap_start
                ? `, longest gap ${quality.largest_gap_bars} bars from ${formatIso(quality.largest_gap_start, zone)}`
                : "") +
              ")" +
              (quality.calendar_covers_range ? "" : "; holidays before 2026 count as gaps")}
        </span>
        {shown && <DataCredit source={shown.source} id="data-credit" />}
        <span id="cache-info" className="muted">
          {shown &&
            `Cache: ${shown.cache.days_from_cache}/${shown.cache.days_total} days local, ${shown.cache.provider_calls} provider call(s)`}
        </span>
      </div>
      </>)}
    </div>
  );
}
