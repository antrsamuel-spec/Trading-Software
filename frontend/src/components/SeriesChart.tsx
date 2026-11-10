import { AreaSeries, createChart, type IChartApi, type ISeriesApi, type Time, type UTCTimestamp } from "lightweight-charts";
import { useEffect, useRef } from "react";

import type { Point } from "../api";
import { formatFull, formatTick, type Zone } from "../format";

interface Props {
  id: string;
  title: string;
  points: Point[];
  color: string;
  zone: Zone;
  invert?: boolean; // drawdown: area hangs down from zero
}

/** Small time-series chart for equity and drawdown curves. */
export function SeriesChart({ id, title, points, color, zone, invert = false }: Props) {
  const container = useRef<HTMLDivElement>(null);
  const chartRef = useRef<IChartApi | null>(null);
  const seriesRef = useRef<ISeriesApi<"Area"> | null>(null);

  useEffect(() => {
    if (!container.current) return;
    const chart = createChart(container.current, {
      autoSize: true,
      layout: { background: { color: "#0f1318" }, textColor: "#b6c0cc" },
      grid: { vertLines: { color: "#1a2029" }, horzLines: { color: "#1a2029" } },
      rightPriceScale: { borderColor: "#2a313b" },
      timeScale: { borderColor: "#2a313b", timeVisible: true },
    });
    seriesRef.current = chart.addSeries(AreaSeries, {
      lineColor: color,
      topColor: invert ? "rgba(0,0,0,0)" : `${color}55`,
      bottomColor: invert ? `${color}55` : "rgba(0,0,0,0)",
      invertFilledArea: invert,
      lineWidth: 2,
      priceLineVisible: false,
    });
    chartRef.current = chart;
    return () => {
      chartRef.current = null;
      seriesRef.current = null;
      chart.remove();
    };
  }, [color, invert]);

  useEffect(() => {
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
    chartRef.current?.timeScale().fitContent();
  }, [points]);

  return (
    <figure className="series-chart">
      <figcaption>{title}</figcaption>
      <div id={id} className="series-canvas" ref={container} />
    </figure>
  );
}
