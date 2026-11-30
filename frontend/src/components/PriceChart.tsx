import {
  CandlestickSeries,
  createChart,
  createSeriesMarkers,
  CrosshairMode,
  HistogramSeries,
  type CandlestickData,
  type HistogramData,
  type IChartApi,
  type ISeriesApi,
  type IPriceLine,
  type ISeriesMarkersPluginApi,
  type Time,
  type UTCTimestamp,
} from "lightweight-charts";
import { useEffect, useRef, useState } from "react";

import type { Annotations } from "../academy/demos";
import type { Bar, BarsResponse, SymbolInfo } from "../api";
import { AnnotationLayer } from "../chart/annotate";
import { HeatmapLayer, type HeatCell } from "../chart/heatmapLayer";
import type { BookSample } from "../api";
import { formatGex } from "./GammaPanel";
import { rollMarkers } from "../chart/markers";
import { SessionShade } from "../chart/sessionShade";
import { formatFull, formatTick, pricePrecision, type Zone } from "../format";
import { chartLayout, crosshairColors, palette, rgba, useThemeVersion } from "../theme";

const provisionalColor = () => rgba(palette.neutral, 0.45);
const INITIAL_VISIBLE_BARS = 300;

interface Props {
  payload: BarsResponse | null;
  symbol: SymbolInfo | undefined;
  zone: Zone;
  keepView: boolean;
  levels?: { price: number; title: string; color: string }[];
  /** Academy demonstration drawn on top (D-090); `annotationKey` changes once per demonstration. */
  annotations?: Annotations | null;
  annotationKey?: string | null;
  /** Liquidity heatmap behind the candles (D-096); empty when off. */
  heatmap?: { cells: HeatCell[]; sample: BookSample | null } | null;
}

interface Handles {
  chart: IChartApi;
  candles: ISeriesApi<"Candlestick">;
  volume: ISeriesApi<"Histogram">;
  shade: SessionShade;
  markers: ISeriesMarkersPluginApi<Time>;
  layer: AnnotationLayer;
  heat: HeatmapLayer;
}

function candle(bar: Bar): CandlestickData<UTCTimestamp> {
  const point: CandlestickData<UTCTimestamp> = {
    time: bar.time as UTCTimestamp,
    open: bar.open,
    high: bar.high,
    low: bar.low,
    close: bar.close,
  };
  return bar.provisional ? { ...point, color: provisionalColor(), wickColor: provisionalColor() } : point;
}

function volumeBar(bar: Bar): HistogramData<UTCTimestamp> {
  const color = bar.provisional ? provisionalColor() : bar.close >= bar.open ? rgba(palette.up, 0.45) : rgba(palette.down, 0.45);
  return { time: bar.time as UTCTimestamp, value: bar.volume, color };
}

const SESSION_NAMES: Record<string, string> = { rth: "RTH", eth: "Overnight", closed: "Closed", continuous: "24/7", day: "Trading day" };

export function PriceChart({ payload, symbol, zone, keepView, levels, annotations = null, annotationKey = null, heatmap = null }: Props) {
  const lines = useRef<IPriceLine[]>([]);
  const container = useRef<HTMLDivElement>(null);
  const handles = useRef<Handles | null>(null);
  const zoneRef = useRef(zone);
  const barsByTime = useRef(new Map<number, Bar>());
  const [hovered, setHovered] = useState<Bar | null>(null);
  const [hoverCell, setHoverCell] = useState<HeatCell | null>(null);
  const themeVersion = useThemeVersion();

  zoneRef.current = zone;

  useEffect(() => {
    if (!container.current) return;
    const chart = createChart(container.current, {
      autoSize: true,
      ...chartLayout(),
      crosshair: { mode: CrosshairMode.Normal, ...crosshairColors() },
      timeScale: {
        borderColor: palette.border,
        timeVisible: true,
        secondsVisible: false,
        tickMarkFormatter: (time: Time, type: number) => formatTick(time as number, type, zoneRef.current),
      },
      localization: { timeFormatter: (time: Time) => formatFull(time as number, zoneRef.current) },
    });
    const candles = chart.addSeries(
      CandlestickSeries,
      { upColor: palette.up, downColor: palette.down, wickUpColor: palette.up, wickDownColor: palette.down, borderVisible: false },
      0,
    );
    const shade = new SessionShade();
    candles.attachPrimitive(shade);
    const heat = new HeatmapLayer();
    candles.attachPrimitive(heat);
    const markers = createSeriesMarkers(candles, []);
    const volume = chart.addSeries(
      HistogramSeries,
      { priceFormat: { type: "volume" }, lastValueVisible: false, priceLineVisible: false },
      1,
    );
    chart.panes()[0]?.setStretchFactor(4);
    chart.panes()[1]?.setStretchFactor(1);
    chart.subscribeCrosshairMove((param) => {
      const bar = param.time !== undefined ? barsByTime.current.get(param.time as number) : undefined;
      setHovered(bar ?? null);
      const price = param.point ? candles.coordinateToPrice(param.point.y) : null;
      setHoverCell(bar && price !== null ? heat.cellAt(bar.time, price) : null);
    });
    const layer = new AnnotationLayer(chart, candles);
    handles.current = { chart, candles, volume, shade, markers, layer, heat };
    return () => {
      handles.current = null;
      chart.remove();
    };
  }, []);

  // Re-render axis labels when the display zone changes.
  useEffect(() => {
    handles.current?.chart.applyOptions({
      localization: { timeFormatter: (time: Time) => formatFull(time as number, zone) },
      timeScale: { tickMarkFormatter: (time: Time, type: number) => formatTick(time as number, type, zone) },
    });
  }, [zone]);

  useEffect(() => {
    const h = handles.current;
    if (!h) return;
    const bars = payload?.bars ?? [];
    const view = keepView ? h.chart.timeScale().getVisibleLogicalRange() : null;
    if (symbol) {
      h.candles.applyOptions({
        priceFormat: { type: "price", minMove: symbol.tick_size, precision: pricePrecision(symbol.tick_size) },
      });
    }
    h.candles.setData(bars.map(candle));
    h.volume.setData(bars.map(volumeBar));
    h.shade.setBars(bars);
    barsByTime.current = new Map(bars.map((b) => [b.time, b]));
    if (bars.length) {
      if (view) h.chart.timeScale().setVisibleLogicalRange(view);
      else h.chart.timeScale().setVisibleLogicalRange({ from: bars.length - INITIAL_VISIBLE_BARS, to: bars.length + 5 });
    }
    setHovered(null);
  }, [payload, symbol, keepView]);

  // Theme changed (D-087): re-apply colours without moving the view.
  useEffect(() => {
    const h = handles.current;
    if (!h) return;
    h.chart.applyOptions({ ...chartLayout(), crosshair: crosshairColors(), timeScale: { borderColor: palette.border } });
    h.candles.applyOptions({ upColor: palette.up, downColor: palette.down, wickUpColor: palette.up, wickDownColor: palette.down });
    const bars = payload?.bars ?? [];
    if (bars.length) {
      const view = h.chart.timeScale().getVisibleLogicalRange();
      h.candles.setData(bars.map(candle));
      h.volume.setData(bars.map(volumeBar));
      if (view) h.chart.timeScale().setVisibleLogicalRange(view);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [themeVersion]);

  // Heatmap cells follow the bars they belong to; the current-book profile follows each snapshot.
  useEffect(() => {
    handles.current?.heat.setData(heatmap?.cells ?? [], (payload?.bars ?? []).map((b) => b.time));
  }, [heatmap?.cells, payload]);
  useEffect(() => {
    handles.current?.heat.setSample(heatmap?.sample ?? null);
  }, [heatmap?.sample]);
  useEffect(() => {
    handles.current?.heat.refresh();
  }, [themeVersion]);

  // Roll markers plus any Academy annotations; re-applied on new data and theme changes.
  useEffect(() => {
    const h = handles.current;
    if (!h) return;
    const times = (payload?.bars ?? []).map((b) => b.time);
    const extra = h.layer.apply(annotations, times);
    const rolls = payload ? rollMarkers(times, payload.rolls, payload.observed_rolls) : [];
    h.markers.setMarkers([...rolls, ...extra].sort((a, b) => (a.time as number) - (b.time as number)));
    if (!annotations) h.layer.resetFocus();
    h.layer.focus(annotations, times, annotationKey);
  }, [payload, annotations, annotationKey, themeVersion]);

  // Gamma levels are ESTIMATES: dashed lines, every title says so.
  useEffect(() => {
    const h = handles.current;
    if (!h) return;
    for (const line of lines.current) h.candles.removePriceLine(line);
    lines.current = (levels ?? []).map((l) =>
      h.candles.createPriceLine({ price: l.price, color: l.color, lineWidth: 1, lineStyle: 2, axisLabelVisible: true, title: l.title }),
    );
  }, [levels]);

  // Read the newest bar from the payload being rendered, never from a ref that an
  // effect updates later: otherwise the previous symbol's bar shows under the new
  // symbol's name until something else causes a re-render (F-018).
  const newest = payload?.bars[payload.bars.length - 1] ?? null;
  const bar = hovered && barsByTime.current.get(hovered.time) === hovered ? hovered : newest;
  const digits = symbol ? pricePrecision(symbol.tick_size) : 2;
  const direction = bar && bar.close >= bar.open ? "up" : "down";

  return (
    <div className="chart-wrap">
      <div id="readout" className="readout" aria-live="off">
        {bar && payload && (
          <>
            <b>
              {payload.symbol} {payload.interval}
            </b>
            <b>{bar.trade_date ? `Trade date ${bar.trade_date}` : formatFull(bar.time, zone)}</b>
            <b className={direction}>O {bar.open.toFixed(digits)}</b>
            <b className={direction}>H {bar.high.toFixed(digits)}</b>
            <b className={direction}>L {bar.low.toFixed(digits)}</b>
            <b className={direction}>C {bar.close.toFixed(digits)}</b>
            <b className={direction}>V {bar.volume.toLocaleString("en-US")}</b>
            <b>{SESSION_NAMES[bar.session] ?? ""}</b>
            {bar.provisional && <b>PROVISIONAL: still forming, built from completed 5m bars</b>}
            {hoverCell && hovered === bar && (
              <b id="heat-readout" className={hoverCell.side === "bid" ? "up" : "down"}>
                Heatmap: {formatGex(hoverCell.usd)} resting {hoverCell.side === "bid" ? "bids" : "asks"}{" "}
                {hoverCell.p0.toFixed(digits)}–{hoverCell.p1.toFixed(digits)} (average)
              </b>
            )}
          </>
        )}
      </div>
      <div id="chart" className="chart" ref={container} />
    </div>
  );
}
