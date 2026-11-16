import { useCallback, useEffect, useMemo, useRef, useState } from "react";

import { ApiError, api, type BarsResponse, type DataSelection, type Freshness, type GammaResponse, type Meta } from "../api";
import { formatIso, type Zone } from "../format";
import { DataSelector } from "./DataSelector";
import { FootprintPanel } from "./FootprintPanel";
import { GammaPanel, gammaLines } from "./GammaPanel";
import { FreshnessBadge } from "./FreshnessBadge";
import { useThemeVersion } from "../theme";
import { PriceChart } from "./PriceChart";

const FRESHNESS_POLL_MS = 30_000;
const BARS_POLL_MS = 60_000;

interface Props {
  meta: Meta;
  zone: Zone;
  visible: boolean;
}

export function ChartTab({ meta, zone, visible }: Props) {
  // "footprint" swaps the candle chart for footprint candles in the same style.
  const [chartType, setChartType] = useState<"candles" | "footprint">("candles");
  const [selection, setSelection] = useState<DataSelection>({
    symbol: "ES",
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
  const requestId = useRef(0);
  const signature = useRef<string | null>(null);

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
      const asOf = payload?.freshness.data_as_of;
      if (!asOf) return;
      try {
        setFreshness(await api.freshness(selection.symbol, asOf));
        setUnreachable(false);
      } catch {
        setUnreachable(true);
      }
    }, FRESHNESS_POLL_MS);
    return () => window.clearInterval(timer);
  }, [payload, selection.symbol]);

  const levels = useMemo(
    () => (showGamma && gamma && gamma.symbol === selection.symbol ? gammaLines(gamma) : []),
    [showGamma, gamma, selection.symbol, themeVersion],
  );
  const stale = freshness?.status === "stale";
  const quality = payload?.quality;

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
        <DataSelector meta={meta} value={selection} onChange={setSelection} idPrefix="" timeframeButtons
          exclude={chartType === "footprint" ? ["1d"] : []}
          symbolAndIntervalOnly={chartType === "footprint"} />
        {chartType === "candles" && (
          <label title="Estimated options gamma levels (BTC and ETH, from Deribit)">
            <input id="gamma-toggle" type="checkbox" checked={showGamma} onChange={(e) => setShowGamma(e.target.checked)} />
            Gamma levels (estimate)
          </label>
        )}
        {chartType === "candles" && <FreshnessBadge freshness={freshness} unreachable={unreachable} zone={zone} />}
      </div>
      {chartType === "footprint" && (
        <FootprintPanel meta={meta} symbol={selection.symbol} interval={selection.interval} zone={zone} visible={visible} />
      )}
      {chartType === "candles" && (<>
      {(error || stale) && (
        <div id="banner" className="banner" role="alert">
          {stale ? freshness?.message : error}
        </div>
      )}
      <PriceChart
        payload={payload}
        symbol={meta.symbols.find((s) => s.symbol === selection.symbol)}
        zone={zone}
        keepView={keepView}
        levels={levels}
      />
      {showGamma && <GammaPanel symbol={selection.symbol} zone={zone} visible={visible} onData={setGamma} />}
      <div className="footer">
        <span className="legend"><i className="swatch rth" />RTH 08:30–15:00 CT</span>
        <span className="legend"><i className="swatch eth" />Overnight (ETH)</span>
        <span className="legend"><i className="swatch provisional" />Provisional bar (from completed 5m bars)</span>
        <span id="continuity">{payload?.continuity ?? ""}</span>
        <span id="quality-info" className="muted">
          {quality &&
            `Data check: ${quality.present_pct}% of expected bars present (${quality.missing} missing` +
              (quality.largest_gap_bars > 1 && quality.largest_gap_start
                ? `, longest gap ${quality.largest_gap_bars} bars from ${formatIso(quality.largest_gap_start, zone)}`
                : "") +
              ")" +
              (quality.calendar_covers_range ? "" : "; holidays before 2026 count as gaps")}
        </span>
        <span id="cache-info" className="muted">
          {payload &&
            `Cache: ${payload.cache.days_from_cache}/${payload.cache.days_total} days local, ${payload.cache.provider_calls} provider call(s)`}
        </span>
      </div>
      </>)}
    </div>
  );
}
