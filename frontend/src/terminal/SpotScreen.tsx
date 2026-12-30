/**
 * SPOT: the spot market next to the perpetual contract (D-152). Two requests: the newest candles of each. The measures
 * of the same names are worked out by the engine for tests (builder/indicators.py).
 */
import { useMemo } from "react";

import { LinesChart } from "../components/LinesChart";
import { percent } from "../format";
import { openCondition } from "../lab";
import { candles } from "../live/oneMarket";
import { COMPARE_COLORS, palette } from "../theme";
import { WindowTools } from "../components/WindowTools";
import { useLoad, type ScreenProps } from "./parts";
import { setPage } from "./store";

const SPANS = [["1H", "Hourly, 41 days", "1h", 24, "day"], ["1D", "Daily, 1,000 days", "1d", 7, "week"]] as const;
/** The spot name of a contract: a thousand-times contract (1000PEPE) trades as the coin itself. */
export const spotName = (contract: string): [string, number] => {
  const m = /^(1000000|1000|1M)(.+?USDT)$/.exec(contract);
  return m ? [m[2]!, m[1] === "1000" ? 1000 : 1_000_000] : [contract, 1];
};
export interface SpotRow { time: number; premium: number; share: number; buy: number }

/** Contract and spot candles of the same start, averaged over `window`: sizes in dollars, so no conversion is needed. */
export function compareSpot(perp: { time: number; close: number; volume?: number }[], spot: { time: number; close: number; volume: number; buy: number }[], window_: number): SpotRow[] {
  const theirs = new Map(spot.map((c) => [c.time, c])), both = perp.flatMap((p) => { const s = theirs.get(p.time); return s && s.close > 0 ? [{ p, s }] : []; });
  let spotSum = 0, perpSum = 0, buySum = 0;
  return both.flatMap(({ p, s }, k) => {
    spotSum += s.volume; perpSum += p.volume ?? 0; buySum += s.buy;
    if (k >= window_) { const old = both[k - window_]!; spotSum -= old.s.volume; perpSum -= old.p.volume ?? 0; buySum -= old.s.buy; }
    if (k < window_ - 1 || spotSum + perpSum <= 0 || spotSum <= 0) return [];
    return [{ time: p.time, premium: (p.close / s.close - 1) * 100, share: (100 * spotSum) / (spotSum + perpSum), buy: (100 * buySum) / spotSum }];
  });
}

/** Every spot market there is, asked once. Binance's answer for an unknown symbol cannot be read by a web page (F-119). */
let listed: Promise<Set<string>> | null = null;
const spotMarkets = () => (listed ??= fetch("https://data-api.binance.vision/api/v3/ticker/price").then(async (r) => {
  if (!r.ok) throw new Error(`Binance's spot data answered with an error (${r.status}).`);
  return new Set((await r.json() as { symbol: string }[]).map((m) => m.symbol));
}).catch((e: unknown) => { listed = null; throw e; }));

/** The spot market of a contract, and how many coins one of the contract stands for; null when there is none. */
export async function spotPair(contract: string): Promise<{ name: string; factor: number } | null> {
  const [name, factor] = spotName(contract);
  return (await spotMarkets()).has(name) ? { name, factor } : null;
}

async function spotCandles(contract: string, interval: string) {
  const [name, factor] = spotName(contract);
  if (!(await spotMarkets()).has(name)) return null;       // no spot market
  const r = await fetch(`https://data-api.binance.vision/api/v3/klines?symbol=${name}&interval=${interval}&limit=1000`);
  if (!r.ok) throw new Error(`Binance's spot data answered with an error (${r.status}).`);
  return (await r.json() as (string | number)[][]).map((c) => ({ time: Number(c[0]) / 1000, close: Number(c[4]) * factor, volume: Number(c[7]), buy: Number(c[10]) }));
}

const average = (v: number[]) => (v.length ? v.reduce((a, x) => a + x, 0) / v.length : 0);
const signedPct = (v: number, digits = 3) => `${v < 0 && Number(Math.abs(v).toFixed(digits)) !== 0 ? "−" : "+"}${Math.abs(v).toFixed(digits)}%`;

export function SpotScreen({ i, page, symbol, zone, visible }: ScreenProps) {
  const span = SPANS.find((s) => page.arg.toUpperCase().includes(s[0])) ?? SPANS[0], binance = symbol?.binance_symbol ?? null;
  const { data, error } = useLoad(binance && visible ? async () => {
    const [perp, spot] = await Promise.all([candles(binance, span[2], 1000), spotCandles(binance, span[2])]);
    return { rows: spot ? compareSpot(perp.slice(0, -1), spot, span[3]) : [] };   // the newest candle is still forming
  } : null, `spot:${binance}:${span[0]}`, 300_000);
  const rows = useMemo(() => data?.rows ?? [], [data]);
  if (!symbol || !binance) return <p className="muted term-note">This page needs a market that Binance trades.</p>;
  const last = rows[rows.length - 1], usual = average(rows.map((r) => r.share)), usualGap = average(rows.map((r) => r.premium));
  const line = (key: "premium" | "share" | "buy", name: string, color: string) => ({ name, color, points: rows.map((r) => ({ time: r.time, value: r[key] })) });
  const test = (op: "gt" | "lt") => openCondition({
    section: { mode: "all", rules: [{ left: { kind: "indicator", id: "spot_premium_z", output: "value", params: { period: 168 } }, op, right: { kind: "value", value: op === "gt" ? 2 : -2 } }] },
    hold: 12, selection: { symbol: symbol.symbol, interval: "1h", source: "binance", days: 365 },
  });
  return (
    <div className="term-screen">
      <WindowTools><div className="timeframes" role="group" aria-label="Candles">{SPANS.map((s) => <button key={s[0]} type="button" data-choice={s[0]} aria-pressed={s === span} onClick={() => setPage(i, { arg: s[0] === "1H" ? "" : s[0] })}>{s[1]}</button>)}</div></WindowTools>
      {error && <div className="banner" role="alert">{error}</div>}
      <div className="term-scroll">
        {!data && !error && <p className="muted term-note">Loading both markets…</p>}
        {data && !rows.length && <p className="muted term-note">{symbol.symbol} has no spot market on Binance. Shares, funds, metals and some coins trade only as contracts.</p>}
        {last && <>
          <p className="term-note" id={`spot-verdict-${i}`} data-share={last.share} data-premium={last.premium}>Over the last {span[4]}, <b>{percent(last.share, 0)}</b> of all trading in {symbol.symbol} was done on the spot market (usual here: {percent(usual, 0)}), and <b>{percent(last.buy, 1)}</b> of the spot trading was started by buyers. The contract is now <b>{signedPct(last.premium)}</b> against spot (usual: {signedPct(usualGap)}).</p>
          <LinesChart id={`spot-gap-${i}`} title="Contract above spot, percent" zone={zone} precision={3} level={0} dates={span[0] === "1D"} lines={[line("premium", "Gap", COMPARE_COLORS[0]!)]} />
          <LinesChart id={`spot-share-${i}`} title={`Spot's share of all trading, percent (over ${span[3]} candles)`} zone={zone} precision={1} dates={span[0] === "1D"} lines={[line("share", "Spot share", COMPARE_COLORS[1]!)]} />
          <LinesChart id={`spot-buy-${i}`} title={`Spot: share started by buyers, percent (over ${span[3]} candles)`} zone={zone} precision={1} level={50} dates={span[0] === "1D"} lines={[line("buy", "Buyers", palette.accent)]} />
          <div className="term-tools"><span className="muted">What did {symbol.symbol} do afterwards?</span>
            <button type="button" className="btn ghost" data-test="rich" onClick={() => test("gt")}>Test “contract unusually dear”</button>
            <button type="button" className="btn ghost" data-test="cheap" onClick={() => test("lt")}>Test “contract unusually cheap”</button></div>
          <p className="muted small term-note">Source: Binance, spot and perpetual contract, in dollars traded. Spot trading is buying the coin itself; the contract is a bet with borrowed money that funding payments keep near the spot price.</p>
        </>}
      </div>
    </div>
  );
}
