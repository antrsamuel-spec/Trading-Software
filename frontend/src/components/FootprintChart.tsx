import {
  createChart,
  createSeriesMarkers,
  CrosshairMode,
  HistogramSeries,
  LineSeries,
  type IChartApi,
  type ISeriesApi,
  type ISeriesMarkersPluginApi,
  type Time,
  type UTCTimestamp,
} from "lightweight-charts";
import { useEffect, useRef, useState } from "react";

import type { Annotations } from "../academy/demos";
import type { FootprintBar, FootprintResponse, SymbolInfo } from "../api";
import { AnnotationLayer } from "../chart/annotate";
import { FootprintSeries, type FootprintPoint } from "../chart/footprintSeries";
import { compact } from "../footprintGrid";
import { formatFull, formatTick, pricePrecision, type Zone } from "../format";
import { chartLayout, crosshairColors, palette, rgba, useThemeVersion } from "../theme";
import { usePid } from "../ids";

interface Props {
  data: FootprintResponse | null;
  symbol: SymbolInfo | undefined;
  zone: Zone;
  /** Academy demonstration (D-090). */
  annotations?: Annotations | null;
  annotationKey?: string | null;
  /** Changes when the user loads new data: only then does the chart jump to the newest bars (live updates keep the view). */
  viewKey?: number;
}

interface Hover {
  time: number;
  rowPrice: number | null;
}

/** Footprint candles in the same chart style as the candle chart, with delta panes below. */
export function FootprintChart({ data, symbol, zone, annotations = null, annotationKey = null, viewKey = 0 }: Props) {
  const pid = usePid();
  const container = useRef<HTMLDivElement>(null);
  const chartRef = useRef<IChartApi | null>(null);
  const series = useRef<{ fp: ISeriesApi<"Custom">; delta: ISeriesApi<"Histogram">; cum: ISeriesApi<"Line">;
    layer: AnnotationLayer; markers: ISeriesMarkersPluginApi<Time> } | null>(null);
  const zoneRef = useRef(zone);
  const barsByTime = useRef(new Map<number, FootprintBar>());
  // Read by the crosshair handler, which is created once: a plain value would stay
  // stuck at the first render's row size (no data yet) and never match a row.
  const rowSizeRef = useRef(0);
  const [hover, setHover] = useState<Hover | null>(null);
  const shownView = useRef<number | null>(null);
  const themeVersion = useThemeVersion();
  zoneRef.current = zone;
  rowSizeRef.current = data?.row_size ?? 0;

  useEffect(() => {
    if (!container.current) return;
    const chart = createChart(container.current, {
      autoSize: true,
      ...chartLayout(),
      crosshair: { mode: CrosshairMode.Normal, ...crosshairColors() },
      timeScale: {
        borderColor: palette.border, timeVisible: true, secondsVisible: false, barSpacing: 90, minBarSpacing: 8,
        tickMarkFormatter: (time: Time, type: number) => formatTick(time as number, type, zoneRef.current),
      },
      localization: { timeFormatter: (time: Time) => formatFull(time as number, zoneRef.current) },
    });
    const fp = chart.addCustomSeries(new FootprintSeries(), { color: palette.accent, priceLineColor: palette.accent }, 0);
    const delta = chart.addSeries(HistogramSeries, { priceLineVisible: false, lastValueVisible: false, title: "Delta" }, 1);
    const cum = chart.addSeries(LineSeries, { color: palette.orange, lineWidth: 2, priceLineVisible: false, title: "Cum. delta" }, 2);
    chart.panes()[0]?.setStretchFactor(5);
    chart.panes()[1]?.setStretchFactor(1);
    chart.panes()[2]?.setStretchFactor(1);
    chart.subscribeCrosshairMove((param) => {
      const bar = param.time !== undefined ? barsByTime.current.get(param.time as number) : undefined;
      if (!bar || !param.point) {
        setHover(null);
        return;
      }
      const price = fp.coordinateToPrice(param.point.y);
      const row = price === null ? null
        : bar.levels.find((l) => price >= l.price && price < l.price + rowSizeRef.current)?.price ?? null;
      setHover({ time: bar.time, rowPrice: row });
    });
    chartRef.current = chart;
    // Highlights draw above the cells here: the cells are opaque enough to hide anything below.
    series.current = { fp, delta, cum, layer: new AnnotationLayer(chart, fp, "top"), markers: createSeriesMarkers(fp, []) };
    return () => {
      series.current = null;
      chartRef.current = null;
      chart.remove();
    };
    // The chart is created once; data is pushed in by the effect below.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => {
    chartRef.current?.applyOptions({
      localization: { timeFormatter: (time: Time) => formatFull(time as number, zone) },
      timeScale: { tickMarkFormatter: (time: Time, type: number) => formatTick(time as number, type, zone) },
    });
  }, [zone]);

  useEffect(() => {
    const s = series.current;
    if (!s) return;
    const bars = data?.bars ?? [];
    const maxTotal = Math.max(0, ...bars.flatMap((b) => b.levels.map((l) => l.total)));
    const points: FootprintPoint[] = bars.map((bar) => ({
      time: bar.time as UTCTimestamp, bar, rowSize: data!.row_size, maxTotal,
    }));
    s.fp.setData(points);
    if (symbol) {
      s.fp.applyOptions({ priceFormat: { type: "price", minMove: symbol.tick_size, precision: pricePrecision(symbol.tick_size) } });
    }
    s.delta.setData(bars.map((b) => ({ time: b.time as UTCTimestamp, value: b.delta, color: b.delta >= 0 ? rgba(palette.up, 0.7) : rgba(palette.down, 0.7) })));
    s.cum.setData(bars.map((b) => ({ time: b.time as UTCTimestamp, value: b.cumulative_delta })));
    barsByTime.current = new Map(bars.map((b) => [b.time, b]));
    // Jump to the newest bars on a new load only; a live update keeps the user's zoom and scroll (D-109).
    if (bars.length && shownView.current !== viewKey) {
      shownView.current = viewKey;
      chartRef.current?.timeScale().setVisibleLogicalRange({ from: Math.max(0, bars.length - 12), to: bars.length });
      setHover(null);
    }
  }, [data, symbol, viewKey]);

  // Theme changed (D-087): re-apply colours; the footprint cells read the palette when drawn.
  useEffect(() => {
    const s = series.current;
    if (!s || !chartRef.current) return;
    chartRef.current.applyOptions({ ...chartLayout(), crosshair: crosshairColors(), timeScale: { borderColor: palette.border } });
    s.fp.applyOptions({ color: palette.accent, priceLineColor: palette.accent });
    s.cum.applyOptions({ color: palette.orange });
    const bars = data?.bars ?? [];
    s.delta.setData(bars.map((b) => ({ time: b.time as UTCTimestamp, value: b.delta, color: b.delta >= 0 ? rgba(palette.up, 0.7) : rgba(palette.down, 0.7) })));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [themeVersion]);

  useEffect(() => {
    const s = series.current;
    if (!s) return;
    const times = (data?.bars ?? []).map((b) => b.time);
    s.markers.setMarkers(s.layer.apply(annotations, times));
    if (!annotations) s.layer.resetFocus();
    s.layer.focus(annotations, times, annotationKey);
  }, [data, annotations, annotationKey, themeVersion]);

  const bar = (hover ? data?.bars.find((b) => b.time === hover.time) : undefined) ?? data?.bars[data.bars.length - 1] ?? null;
  const level = hover?.rowPrice != null ? bar?.levels.find((l) => l.price === hover.rowPrice) : undefined;
  const digits = symbol ? pricePrecision(symbol.tick_size) : 2;

  return (
    <div className="chart-wrap">
      <div id={pid("readout")} className="readout" aria-live="off">
        {bar && data && (
          <>
            <b>{data.symbol} {data.interval} footprint</b>
            <b>{formatFull(bar.time, zone)}</b>
            <b>O {bar.open.toFixed(digits)}</b>
            <b>H {bar.high.toFixed(digits)}</b>
            <b>L {bar.low.toFixed(digits)}</b>
            <b>C {bar.close.toFixed(digits)}</b>
            <b>V {compact(bar.volume)}</b>
            <b className={bar.delta >= 0 ? "up" : "down"}>Δ {compact(bar.delta)}</b>
            <b>Cum Δ {compact(bar.cumulative_delta)}</b>
            <b>POC {bar.poc.toFixed(digits)}</b>
            {level && <b>Row {level.price.toFixed(digits)}: bid {level.bid} × ask {level.ask}</b>}
            {!bar.exact && <b>≈ approximate (live)</b>}
            {!bar.complete && <b>forming</b>}
          </>
        )}
      </div>
      <div id={pid("chart")} className="chart" ref={container} />
    </div>
  );
}
