/** The run's candles with its trades marked; the chosen trade has its entry, stop and target drawn and is in view (item 14). */
import { CandlestickSeries, createSeriesMarkers, type IChartApi, type IPriceLine, type ISeriesApi, type SeriesMarker, type Time, type UTCTimestamp } from "lightweight-charts";
import { useEffect, useRef, useState } from "react";

import { api, type BacktestResponse, type Meta } from "../api";
import { secondsOf } from "../chart/intervals";
import { tradeLevels, tradeMarkers } from "../chart/trades";
import { zoneChart } from "../chart/zoneTime";
import type { Zone } from "../format";
import { chartLayout, crosshairColors, palette, useThemeVersion } from "../theme";

export function TradeChart({ result, meta, zone, chosen }: { result: BacktestResponse; meta: Meta; zone: Zone; chosen: number }) {
  const box = useRef<HTMLDivElement>(null), handles = useRef<{ chart: IChartApi; candles: ISeriesApi<"Candlestick">; lines: IPriceLine[] } | null>(null);
  const [bars, setBars] = useState<number[] | null>(null), [problem, setProblem] = useState("");
  const themeVersion = useThemeVersion();
  const spec = meta.symbols.find((s) => s.symbol === result.symbol);

  useEffect(() => {
    if (!box.current) return;
    const { chart } = zoneChart(box.current, zone, { autoSize: true, timeScale: { timeVisible: true } });
    chart.applyOptions({ ...chartLayout(), crosshair: crosshairColors() });
    const candles = chart.addSeries(CandlestickSeries, { upColor: palette.up, downColor: palette.down, borderVisible: false, wickUpColor: palette.up, wickDownColor: palette.down });
    handles.current = { chart, candles, lines: [] };
    let gone = false;
    const end = Math.floor(Date.parse(result.data_window.end) / 1000) + (secondsOf(result.interval) ?? 60);
    const days = Math.min(2200, Math.ceil((end - Date.parse(result.data_window.start) / 1000) / 86_400) + 1);
    setBars(null); setProblem("");
    api.olderBars({ symbol: result.symbol, interval: result.interval, source: result.source, days }, days, end).then((data) => {
      if (gone) return;
      candles.setData(data.bars.map((b) => ({ time: b.time as UTCTimestamp, open: b.open, high: b.high, low: b.low, close: b.close })));
      createSeriesMarkers(candles, tradeMarkers(result.trades, palette.up, palette.down) as SeriesMarker<Time>[]);
      setBars(data.bars.map((b) => b.time));
    }).catch((e) => { if (!gone) setProblem(e instanceof Error ? e.message : String(e)); });
    return () => { gone = true; handles.current = null; chart.remove(); };
    // eslint-disable-next-line react-hooks/exhaustive-deps -- a new run makes a new chart
  }, [result.fingerprint, zone, themeVersion]);

  useEffect(() => {
    const h = handles.current, t = result.trades[chosen];
    if (!h || !bars || !t) return;
    for (const line of h.lines) h.candles.removePriceLine(line);
    const levels = tradeLevels(t, result.risk, spec?.point_value ?? 0);
    h.lines = ([[levels.entry, "entry", palette.muted], [levels.stop, "stop", palette.down], [levels.target, "target", palette.up]] as const)
      .filter(([price]) => price !== null)
      .map(([price, title, color]) => h.candles.createPriceLine({ price: price!, color, title, lineWidth: 1, lineStyle: 2, axisLabelVisible: true }));
    const at = (iso: string) => Math.max(0, bars.findIndex((x) => x >= Date.parse(iso) / 1000));
    const from = at(t.entry_time), to = Math.max(from, at(t.exit_time)), pad = Math.max(30, to - from);
    h.chart.timeScale().setVisibleLogicalRange({ from: from - pad, to: to + pad });
  }, [chosen, bars, result, spec]);

  return (
    <figure className="series-chart" id="bt-trade-chart" data-loaded={bars ? bars.length : 0}>
      <figcaption>Trade {chosen + 1} on the chart · arrows are entries, dots are exits (green a winner, red a loser){problem ? ` · ${problem}` : bars ? "" : " · loading…"}</figcaption>
      <div className="series-canvas trade-canvas" ref={box} />
    </figure>
  );
}
