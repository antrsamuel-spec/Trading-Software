import { createSeriesMarkers, LineSeries, LineStyle, type IChartApi, type ISeriesApi, type ISeriesMarkersPluginApi, type Time, type UTCTimestamp } from "lightweight-charts";
import { useEffect, useRef } from "react";

import { keepFitted } from "../chart/keepFitted";
import { zoneChart } from "../chart/zoneTime";
import { formatDay, formatFull, formatTick, valueFormat, type Zone } from "../format";
import { chartLayout, crosshairColors, palette, useThemeVersion } from "../theme";

export interface Line { /** Empty: drawn, but not in the legend. */ name: string; color: string; points: { time: number; value: number }[] }
interface Props {
  id: string;
  title: string;
  lines: Line[];
  zone: Zone;
  precision?: number;
  /** Draws a dashed line at this value. */
  level?: number;
  /** One value per day, month or quarter (stamped noon UTC): shows dates without a time of day, the same in every zone. */
  dates?: boolean;
  /** Things that happened, marked on the first line: above it with `up`, else below. */
  marks?: { time: number; text: string; up?: boolean }[];
}

/** Several lines on one scale, with their names in the title. Moves of the newest value do not change the zoom. */
export function LinesChart({ id, title, lines, zone, precision = 2, level, dates = false, marks }: Props) {
  const container = useRef<HTMLDivElement>(null), chart = useRef<IChartApi | null>(null), fitted = useRef<ReturnType<typeof keepFitted> | null>(null);
  const turn = useRef<(zone: Zone) => void>(() => {});
  const series = useRef<{ api: ISeriesApi<"Line">; name: string; first: number; length: number }[]>([]);
  const themeVersion = useThemeVersion(), pins = useRef<ISeriesMarkersPluginApi<Time> | null>(null);

  useEffect(() => {
    if (!container.current) return;
    ({ chart: chart.current, turn: turn.current } = zoneChart(container.current, dates ? "UTC" : zone, { autoSize: true, timeScale: { timeVisible: true } }));
    fitted.current = keepFitted(chart.current, container.current);
    return () => { fitted.current?.stop(); chart.current?.remove(); chart.current = null; series.current = []; pins.current = null; };
    // eslint-disable-next-line react-hooks/exhaustive-deps -- another zone turns the chart below
  }, []);

  useEffect(() => {
    chart.current?.applyOptions({ ...chartLayout(), crosshair: crosshairColors(), timeScale: { borderColor: palette.border, ...(dates ? { timeVisible: false, minBarSpacing: 0.02 } : {}) } });
  }, [themeVersion, dates]);

  useEffect(() => {
    turn.current(dates ? "UTC" : zone);
    // Where a month finds no room between two years, the library puts a single day: "2021  Jul 2  2022". Over many years that says nothing.
    const long = () => { const seen = chart.current?.timeScale().getVisibleRange(); return !!seen && (seen.to as number) - (seen.from as number) > 3 * 366 * 86_400; };
    chart.current?.applyOptions({
      localization: { timeFormatter: (time: Time) => (dates ? formatDay(time as number) : formatFull(time as number, zone)) },
      timeScale: { tickMarkFormatter: (time: Time, type: number) => (!dates ? formatTick(time as number, type, zone) : type >= 2 && long() ? "" : formatTick(time as number, Math.min(type, 2), "UTC")) },
    });
  }, [zone, dates]);

  useEffect(() => {
    const c = chart.current;
    if (!c) return;
    while (series.current.length > lines.length) c.removeSeries(series.current.pop()!.api);
    let fit = false;
    lines.forEach((l, i) => {
      let s = series.current[i];
      if (!s) {
        s = { api: c.addSeries(LineSeries, { lineWidth: 2, priceLineVisible: false }), name: l.name, first: -1, length: -1 };
        series.current[i] = s;
        if (i === 0 && level !== undefined) s.api.createPriceLine({ price: level, color: palette.muted, lineWidth: 1, lineStyle: LineStyle.Dashed, axisLabelVisible: false, title: "" });
      }
      s.api.applyOptions({ color: l.color, priceFormat: valueFormat(precision) });
      const first = l.points[0]?.time ?? -1, last = l.points[l.points.length - 1];
      if (s.name === l.name && s.first === first && s.length === l.points.length && last) { s.api.update({ time: last.time as UTCTimestamp, value: last.value }); return; }
      s.api.setData(l.points.map((p) => ({ time: p.time as UTCTimestamp, value: p.value })));
      if (s.first !== first) fit = true;
      s.name = l.name; s.first = first; s.length = l.points.length;
    });
    if (fit) fitted.current?.fit();
  }, [lines, precision, level, themeVersion]);

  useEffect(() => {
    const first = series.current[0];
    if (!first || (!marks && !pins.current)) return;
    pins.current ??= createSeriesMarkers(first.api, []);
    pins.current.setMarkers((marks ?? []).map((m) => ({ time: m.time as UTCTimestamp, position: m.up ? "aboveBar" as const : "belowBar" as const, shape: m.up ? "arrowUp" as const : "arrowDown" as const, color: palette.muted, text: m.text })));
  }, [marks, lines, themeVersion]);

  return (
    <figure className="series-chart">
      <figcaption>{title}{lines.length > 1 && <span className="line-names">{lines.filter((l) => l.name).map((l) => <span key={l.name}><i style={{ background: l.color }} />{l.name}</span>)}</span>}</figcaption>
      <div id={id} className="series-canvas" ref={container} />
    </figure>
  );
}
