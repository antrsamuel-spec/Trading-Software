/**
 * CVD: cumulative volume delta in a window of its own, perpetual and spot, from the exchange's own candles, which say
 * how much of each was bought by the side that took the price.
 */
import { createChart, CrosshairMode, LineSeries, type IChartApi, type ISeriesApi, type Time, type UTCTimestamp } from "lightweight-charts";
import { useEffect, useRef, useState } from "react";

import { joined, running, type Reset } from "../chart/cvd";
import { takerRows } from "../chart/takerDelta";
import { formatFull, formatTick } from "../format";
import { meteredFetch } from "../live/budget";
import { KLINES_URL } from "../live/candleFeed";
import { chartLayout, crosshairColors, palette, useThemeVersion } from "../theme";
import { WindowTools } from "../components/WindowTools";
import { timeframe } from "./command";
import { LiveState, type ScreenProps } from "./parts";
import { spotPair } from "./SpotScreen";
import { replaceArg } from "./store";

const STEPS = ["1m", "5m", "15m", "1h", "4h", "1d"];
const SPOT_URL = (s: string, i: string, limit: number) => `https://data-api.binance.vision/api/v3/klines?symbol=${s.toUpperCase()}&interval=${i}&limit=${limit}`;
/** Candles asked for at first, and on every look after that. */
const FIRST = 1000, NEXT = 5;

interface Data { key: string; perp: Map<number, number>; spot: Map<number, number> | null }

/** Spot delta in the contract's own units (1000PEPE is a thousand coins), or null without a spot market. */
async function askSpot(contract: string, step: string, limit: number): Promise<Map<number, number> | null> {
  const pair = await spotPair(contract);
  if (!pair) return null;
  return new Map([...await ask(SPOT_URL(pair.name, step, limit))].map(([t, d]) => [t, d / pair.factor]));
}

async function ask(url: string): Promise<Map<number, number>> {
  const r = await meteredFetch(url);
  if (!r.ok) throw new Error(`Binance answered with an error (${r.status}).`);
  return takerRows((await r.json()) as unknown[][]);
}

const amount = (v: number | undefined) => (v === undefined ? "…" : `${v >= 0 ? "+" : ""}${v.toLocaleString("en-US", { maximumFractionDigits: Math.abs(v) < 100 ? 2 : 0 })}`);

export function CvdScreen({ i, page, zone, visible, symbol }: ScreenProps) {
  const market = symbol?.binance_symbol ?? null;
  const words = page.arg.split(/\s+/).filter(Boolean);
  const step = words.map((w) => timeframe(w, STEPS)).find(Boolean) ?? "5m";
  // A day holds one candle of a day: nothing to add up within it.
  const reset: Reset = step === "1d" || words.some((w) => w.toUpperCase() === "ALL") ? "all" : "day";
  const set = (nextStep: string, nextReset: Reset) => replaceArg(i, `${nextStep.toUpperCase()}${nextReset === "all" ? " ALL" : ""}`);
  const key = `${market} ${step}`;

  const [data, setData] = useState<Data | null>(null), [live, setLive] = useState(false), [why, setWhy] = useState("");
  useEffect(() => {
    if (!market || !visible) return;
    let gone = false, held: Data | null = null;
    const look = async () => {
      const limit = held ? NEXT : FIRST;
      const [perp, spot] = await Promise.allSettled([ask(KLINES_URL(market, step, limit)), askSpot(market, step, limit)]);
      if (gone) return;
      if (perp.status !== "fulfilled") {
        setLive(false);
        // A fetch that never got an answer says nothing useful by itself.
        setWhy(perp.reason instanceof TypeError ? "Binance could not be reached." : String((perp.reason as Error).message));
        return;
      }
      const newPerp: Map<number, number> | null = held ? joined(held.perp, perp.value) : perp.value;
      if (!newPerp) { held = null; void look(); return; }
      // Not every market trades on spot: then there is one line.
      const got = spot.status === "fulfilled" ? spot.value : null;
      const newSpot: Map<number, number> | null = !held ? got : held.spot && got ? joined(held.spot, got) ?? held.spot : held.spot;
      held = { key, perp: newPerp, spot: newSpot };
      setData(held);
      setLive(true);
      setWhy("");
    };
    void look();
    const timer = window.setInterval(() => void look(), 5000);
    return () => { gone = true; window.clearInterval(timer); setLive(false); };
  }, [market, step, key, visible]);

  const shown = data?.key === key ? data : null;
  const perp = shown ? running(shown.perp, reset) : [], spot = shown?.spot ? running(shown.spot, reset) : [];

  const box = useRef<HTMLDivElement>(null), zoneRef = useRef(zone);
  zoneRef.current = zone;
  const chart = useRef<{ chart: IChartApi; perp: ISeriesApi<"Line">; spot: ISeriesApi<"Line">; key: string } | null>(null);
  const theme = useThemeVersion();
  useEffect(() => {
    if (!box.current) return;
    const c = createChart(box.current, {
      autoSize: true, ...chartLayout(), crosshair: { mode: CrosshairMode.Normal, ...crosshairColors() },
      timeScale: { borderColor: palette.border, timeVisible: true, secondsVisible: false, tickMarkFormatter: (t: Time, type: number) => formatTick(t as number, type, zoneRef.current) },
      localization: { timeFormatter: (t: Time) => formatFull(t as number, zoneRef.current) },
    });
    const line = () => c.addSeries(LineSeries, { lineWidth: 2, priceLineVisible: false, priceFormat: { type: "volume" } });
    chart.current = { chart: c, perp: line(), spot: line(), key: "" };
    return () => { chart.current = null; c.remove(); };
  }, [market]);
  useEffect(() => {
    const h = chart.current;
    if (!h) return;
    h.chart.applyOptions({ ...chartLayout(), crosshair: crosshairColors(), timeScale: { borderColor: palette.border } });
    h.perp.applyOptions({ color: palette.orange });
    h.spot.applyOptions({ color: palette.accent });
  }, [theme, zone, market]);
  useEffect(() => {
    const h = chart.current;
    if (!h) return;
    const points = (list: typeof perp) => list.map((p) => ({ time: p.time as UTCTimestamp, value: p.value }));
    h.perp.setData(points(perp));
    h.spot.setData(points(spot));
    // Another market or timeframe starts at its newest candle; a fresh look leaves the view where it was put.
    const view = `${key} ${reset}`;
    if (perp.length && h.key !== view) { h.key = view; h.chart.timeScale().fitContent(); }
  });

  if (!market) return <p className="muted term-note">{page.symbol} has no Binance market, so there is no record of who bought and who sold.</p>;
  const unit = page.symbol;
  return (
    <div className="term-body cvd">
      <WindowTools info={<>
        <span className="cvd-key" data-line="perp"><i />Perpetual <b className="mono">{amount(perp[perp.length - 1]?.value)}</b> {unit}</span>
        {shown && <span className="cvd-key" data-line="spot"><i />Spot {shown.spot ? <><b className="mono">{amount(spot[spot.length - 1]?.value)}</b> {unit}</> : <span className="muted">no spot market</span>}</span>}
        <LiveState live={live} what="trades as the exchange counts them, every 5 seconds" />
        {!live && why && <span className="warn">{why}</span>}
      </>}>
        <div className="timeframes" role="group" aria-label="Timeframe">{STEPS.map((s) => <button key={s} type="button" data-step={s} aria-pressed={s === step} onClick={() => set(s, reset)}>{s}</button>)}</div>
        <div className="timeframes" role="group" aria-label="Where the total starts">
          <button type="button" data-reset="day" aria-pressed={reset === "day"} disabled={step === "1d"} title="The total starts again at midnight UTC" onClick={() => set(step, "day")}>Each day</button>
          <button type="button" data-reset="all" aria-pressed={reset === "all"} title="One total over every candle loaded" onClick={() => set(step, "all")}>All loaded</button>
        </div>
      </WindowTools>
      <div ref={box} className="cvd-chart" />
      <p className="muted term-note">Bought minus sold, added up, in {unit}. Buying means the buyer took the price. Not trading advice.</p>
    </div>
  );
}
