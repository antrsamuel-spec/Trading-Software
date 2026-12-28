/** Parts shared by the screens about the firms that hedge options (D-144). Every number is an estimate: who holds an option is not public. */
import { useMemo, useSyncExternalStore } from "react";

import { candles } from "../live/oneMarket";
import type { Chain } from "../options/chain";
import { priceOf, type Levels, type Measure, type Open } from "../options/exposure";
import { indexHour } from "../options/feed";
import { DAY_MS, hedging, leanOf, MINUTE, pressure, priceAt, tradeFeed, type TradeFeed } from "../options/flow";
import { books, kept, noteFlow, recordError, subscribeKept, toggleKept } from "../options/record";
import { palette, rgba } from "../theme";
import { digits, num, signed, strikeText, useChain } from "./optionParts";
import { useFeed, useLoad } from "./parts";

export interface MeasureText { name: string; unit: string; /** What a number above and below zero means. */ plus: string; minus: string; about: string }
export const MEASURE: Record<Measure, MeasureText> = {
  gamma: { name: "Gamma", unit: "$ per 1 % move", plus: "calms the price", minus: "drives the price", about: "Worth of the coins that hedging firms trade when the price moves by 1 %. Above zero they sell into a rise and buy into a fall, which calms the price. Below zero they buy into a rise and sell into a fall, which drives it further." },
  gross: { name: "Size", unit: "$ per 1 % move", plus: "", minus: "", about: "Gamma of all open options without the guess about who holds what: how much is at stake." },
  delta: { name: "Delta", unit: "$", plus: "coins held", minus: "coins sold short", about: "Worth of the coins that firms hold (plus) or have sold short (minus) against their options." },
  vanna: { name: "Vanna", unit: "$ per point of volatility", plus: "firms buy", minus: "firms sell", about: "What firms buy (plus) or sell (minus) when the implied volatility rises by one point. When it falls, the other way round." },
  charm: { name: "Charm", unit: "$ per day", plus: "firms buy", minus: "firms sell", about: "What firms buy (plus) or sell (minus) per day only because time passes and options come closer to their end." },
  theta: { name: "Theta", unit: "$ per day", plus: "firms earn", minus: "firms pay", about: "What the options bring (plus) or cost (minus) the firms per day while nothing moves." },
};
export const MEASURE_CHOICES: [Measure, string][] = (Object.keys(MEASURE) as Measure[]).map((m) => [m, MEASURE[m].name]);
/** The measure among the words after a command; gamma without one. */
export const measureIn = (words: readonly string[]): Measure => MEASURE_CHOICES.find(([m, name]) => words.includes(m.toUpperCase()) || words.includes(name.toUpperCase()))?.[0] ?? "gamma";

/** Dollars for a table: 1.2M, 340K. */
export function big(v: number, plus = "+"): string {
  const a = Math.abs(v), sign = v > 0 ? plus : "−";
  return a < 0.5 ? "0" : `${sign}${a >= 1e9 ? `${(a / 1e9).toFixed(2)}B` : a >= 1e6 ? `${(a / 1e6).toFixed(a >= 1e8 ? 0 : 1)}M` : a >= 1e3 ? `${(a / 1e3).toFixed(0)}K` : a.toFixed(0)}`;
}
/** Background of a cell: green above zero, red below, stronger with size. The root keeps small values visible. */
export const tone = (v: number, peak: number): React.CSSProperties | undefined => (peak > 0 && Math.abs(v) / peak > 0.004 ? { background: rgba(v > 0 ? palette.up : palette.down, 0.05 + 0.6 * Math.sqrt(Math.min(1, Math.abs(v) / peak))) } : undefined);
export const away = (to: number, from: number): string => `${signed((to / from - 1) * 100, 1)} %`;
export const span = (ms: number): string => { const m = Math.max(0, Math.round(ms / MINUTE)), d = Math.floor(m / 1440), h = Math.floor(m / 60) % 24; return d ? `${d} d ${h} h` : h ? `${h} h ${m % 60} min` : `${m} min`; };

/** The live chain of one coin; what is computed from it changes every two seconds, so that a table can be read. */
export function useExposure(coin: string, on: boolean): { feed: ReturnType<typeof useChain>["feed"]; chain: Chain | null; now: number; price: number; stamp: number } {
  const { feed, chain } = useChain(coin, on), now = Date.now(), stamp = chain ? Math.floor(now / 2000) : 0;
  return { feed, chain, now, stamp, price: chain ? priceOf(chain) : 0 };
}
/** The option trades of the past `reach` ms, then live. */
export function useTrades(coin: string, on: boolean, reach = DAY_MS): TradeFeed {
  const feed = tradeFeed(coin);
  useFeed(on ? (fn) => feed.subscribe(fn, reach) : null, `option-trades:${coin}:${on}:${reach}`, 500);
  return feed;
}

export interface Before { time: number; price: number; /** What was open then; null when nobody wrote it down. */ options: Open[] | null }
/** The market about an hour ago: from the record if there is one, else only the price. */
export function useHourAgo(coin: string, binance: string | undefined, on: boolean): Before | null {
  return useLoad<Before | null>(on ? async () => {
    const now = Date.now(), aim = now - 60 * MINUTE, near = (await books(coin, now - 130 * MINUTE, now - 40 * MINUTE)).sort((a, b) => Math.abs(a.time - aim) - Math.abs(b.time - aim))[0];
    if (near) return near;
    const c = binance ? await candles(binance, "1m", 61) : [];
    // Only the change of the price is taken from this market: the futures of the options trade a little higher or lower.
    return c.length > 50 ? { time: c[0]!.time * 1000, price: c[0]!.open / c[c.length - 1]!.close, options: null } : null;
  } : null, `hour-ago:${coin}`, 5 * MINUTE).data;
}

export function KeepButton({ coin }: { coin: string }) {
  const on = useSyncExternalStore(subscribeKept, kept).includes(coin);
  return <button type="button" className="btn ghost" id={`keep-${coin}`} aria-pressed={on} title={`Write down the open options of ${coin} every hour while the app is open, on every screen. The record stays in this browser.`} onClick={() => toggleKept(coin)}>{on ? "● Recording" : "Keep recording"}</button>;
}
export const RecordProblem = () => (recordError ? <p className="term-note down" role="alert">Not written down: {recordError}</p> : null);

/** What matters now, in one row. */
export function StateStrip({ i, coin, chain, levels, book, now, visible }: { i: number; coin: string; chain: Chain; levels: Levels; book: readonly Open[]; now: number; visible: boolean }) {
  const feed = useTrades(coin, visible, 60 * MINUTE), from = now - 30 * MINUTE, ready = feed.from <= from, d = digits(levels.price), long = levels.total >= 0;
  // The price 30 minutes ago comes from the exchange's index: the last trade before that can be hours old.
  const hour = useLoad(visible ? () => indexHour(coin) : null, `index-hour:${coin}`, MINUTE);
  const flow = useMemo(() => {
    if (!ready) return null;
    const p = pressure(feed.trades, from), before = priceAt(hour.data ?? [], from), h = before === null ? null : hedging(feed.trades, book, before, chain.index, from, now);
    if (h) noteFlow(coin, now, p.score, h.total);
    return { p, h, lean: leanOf(p) };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [coin, ready, feed.trades, book, hour.data]);
  // Shortly before a large expiry the state can change on both sides of the price, within a step or two.
  const zero = (v: number) => num(v, d > 1 ? d : 0), other = levels.other !== null && Math.abs(levels.other / levels.price - 1) <= 0.02 ? levels.other : null;
  const next = chain.expiries.find((e) => e.time > now), wall = (s: number | undefined) => (s === undefined ? "–" : strikeText(s)), off = (s: number | undefined) => (s === undefined ? "none" : away(s, levels.price)), h = flow?.h ?? null, most = h && ([["new trades", h.trades], ["the move of the price", h.move], ["the passing of time", h.time]] as const).reduce((a, b) => (Math.abs(b[1]) > Math.abs(a[1]) ? b : a)), wait = feed.error ?? hour.error ? "not loaded" : "loading…";
  const tile = (id: string, tone: string, name: string, value: string, sub: string, hint: string) => <div key={id} data-tile={id} className={tone} title={hint}><span>{name}</span><b>{value}</b><small>{sub}</small></div>;
  return (
    <div className="state-strip" id={`state-${i}`} role="group" aria-label="The state of the options now, estimated">
      {tile("state", long ? "up" : "down", "Hedging firms", long ? "Calm the price" : "Drive the price", `${big(levels.total)} $ per 1 % move`, "Long gamma: they sell into a rise and buy into a fall. Short gamma: the other way round.")}
      {tile("flip", "", "Zero gamma", levels.flip === null ? "none within 20 %" : zero(levels.flip), levels.flip === null ? "the state changes nowhere near" : other === null ? `${away(levels.flip, levels.price)} from the price` : `${away(levels.flip, levels.price)}, also ${zero(other)} (${away(other, levels.price)})`, "Where the state would change: the nearest price, and the one on the other side if it is within 2 %")}
      {tile("walls", "", "Walls", `P ${wall(levels.puts[0])} · C ${wall(levels.calls[0])}`, `puts ${off(levels.puts[0])}, calls ${off(levels.calls[0])}`, "The strikes with the most put gamma (P) and the most call gamma (C)")}
      {tile("lean", flow?.lean === "rising" ? "up" : flow?.lean === "falling" ? "down" : "", "Option buyers, 30 min", !flow ? wait : flow.p.score === null ? "no trades" : { rising: "Lean to a rise", falling: "Lean to a fall", none: "No clear lean" }[flow.lean], flow?.p.score == null ? "" : `${flow.p.score.toFixed(0)} of 100, ${flow.p.trades} trades`, "Share of the premium that gains when the price rises. FLOW shows the details.")}
      {tile("hedging", !h ? "" : h.total >= 0 ? "up" : "down", "Hedging, 30 min", !h ? wait : `${h.total >= 0 ? "Buying" : "Selling"} ${big(Math.abs(h.total), "")} $`, most ? `mostly for ${most[0]}` : "", `Coins that hedging firms had to buy or sell in the past 30 minutes${h ? `: for new trades ${big(h.trades)} $, for the move of the price ${big(h.move)} $, because time passed ${big(h.time)} $` : ""}`)}
      {next && tile("next", "", "Next expiry", span(next.time - now), `${next.label}, 08:00 UTC`, "When the next options end")}
    </div>
  );
}

/** What every screen of this family rests on. */
export const Assumptions = ({ coin }: { coin: string }) => <>Estimated from the open options of {coin} on Deribit; those on other exchanges and on funds are not counted. The usual assumption: firms own the calls and have sold the puts. Nobody outside knows who really holds what, and firms do not have to hedge at once. The price is Deribit's index, the average of the spot exchanges; each expiry's figures are worked out on its own futures price, which can lie above or below it. </>;
