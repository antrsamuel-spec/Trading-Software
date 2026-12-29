import { AreaSeries, LineSeries, type IChartApi, type ISeriesApi, type Time, type UTCTimestamp } from "lightweight-charts";
import { useEffect, useRef } from "react";

import type { Point } from "../api";
import { keepFitted } from "../chart/keepFitted";
import { zoneChart } from "../chart/zoneTime";
import { formatFull, formatTick, valueFormat, type Zone } from "../format";
import { chartLayout, crosshairColors, palette, rgba, useThemeVersion } from "../theme";

interface Props {
  id: string;
  title: string;
  points: Point[];
  color: string;
  zone: Zone;
  invert?: boolean; // drawdown: area hangs down from zero
  precision?: number; // decimals on the price scale
  compare?: Point[] | undefined; // a second, plain line (buy and hold)
}

/** Small time-series chart for equity and drawdown curves. */
export function SeriesChart({ id, title, points, color, zone, invert = false, precision = 2, compare }: Props) {
  const container = useRef<HTMLDivElement>(null);
  const chartRef = useRef<IChartApi | null>(null), turn = useRef<(zone: Zone) => void>(() => {});
  const fitted = useRef<ReturnType<typeof keepFitted> | null>(null);
  const seriesRef = useRef<ISeriesApi<"Area"> | null>(null);
  const themeVersion = useThemeVersion();
  const otherRef = useRef<ISeriesApi<"Line"> | null>(null);

  useEffect(() => {
    if (!container.current) return;
    const made = zoneChart(container.current, zone, { autoSize: true, timeScale: { timeVisible: true, minBarSpacing: 0.001 } }), chart = made.chart;   // every point of a long test fits
    turn.current = made.turn;
    seriesRef.current = chart.addSeries(AreaSeries, { lineWidth: 2, priceLineVisible: false });
    otherRef.current = chart.addSeries(LineSeries, { lineWidth: 1, priceLineVisible: false, lastValueVisible: false });
    chartRef.current = chart;
    fitted.current = keepFitted(chart, container.current);
    return () => {
      fitted.current?.stop();
      chartRef.current = null;
      seriesRef.current = null;
      otherRef.current = null;
      chart.remove();
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps -- another zone turns the chart below
  }, []);

  // Colours: on first render, when the colour prop changes, and when the theme changes (D-087).
  useEffect(() => {
    chartRef.current?.applyOptions({ ...chartLayout(), crosshair: crosshairColors(), timeScale: { borderColor: palette.border } });
    seriesRef.current?.applyOptions({
      lineColor: color,
      topColor: invert ? "rgba(0,0,0,0)" : rgba(color, 0.22),
      bottomColor: invert ? rgba(color, 0.22) : "rgba(0,0,0,0)",
      invertFilledArea: invert,
      priceFormat: valueFormat(precision),
    });
    otherRef.current?.applyOptions({ color: palette.muted, priceFormat: valueFormat(precision) });
  }, [color, invert, precision, themeVersion]);

  useEffect(() => {
    turn.current(zone);
    chartRef.current?.applyOptions({
      localization: { timeFormatter: (time: Time) => formatFull(time as number, zone) },
      timeScale: { tickMarkFormatter: (time: Time, type: number) => formatTick(time as number, type, zone) },
    });
  }, [zone]);

  useEffect(() => {
    const data = points
      .filter((p): p is { time: number; value: number } => p.value !== null)
      .map((p) => ({ time: p.time as UTCTimestamp, value: p.value }));
    seriesRef.current?.setData(data);
    otherRef.current?.setData((compare ?? []).filter((p): p is { time: number; value: number } => p.value !== null).map((p) => ({ time: p.time as UTCTimestamp, value: p.value })));
    fitted.current?.fit();
  }, [points, compare]);

  return (
    <figure className="series-chart">
      <figcaption>{title}</figcaption>
      <div id={id} className="series-canvas" ref={container} />
    </figure>
  );
}
