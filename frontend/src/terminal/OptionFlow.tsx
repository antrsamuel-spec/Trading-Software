/** FLOW: who buys and sells options, for how much, and what the firms on the other side must do about it (D-144). */
import { useMemo } from "react";

import { LinesChart } from "../components/LinesChart";
import { formatClock, formatTick } from "../format";
import { expiryLabel, hasOptions } from "../options/chain";
import { DAY_MS, drift, leanOf, MINUTE, pressure, since, type Lean, type OptionTrade } from "../options/flow";
import { writeLegs } from "../options/legs";
import { COMPARE_COLORS, palette, useThemeVersion } from "../theme";
import { WindowTools } from "../components/WindowTools";
import { big, span as spanText, useTrades } from "./exposureParts";
import { FN } from "./functions";
import { Choice, compact, Foot, NoOptions, strikeText, vol } from "./optionParts";
import { LiveState, side, type ScreenProps } from "./parts";
import { runIn, setPage } from "./store";

const LEAN: Record<Lean, string> = { rising: "Lean to a rise", falling: "Lean to a fall", none: "No clear lean" };
const WINDOWS: [number, string][] = [[5, "5 minutes"], [15, "15 minutes"], [30, "30 minutes"], [60, "1 hour"], [240, "4 hours"], [1440, "24 hours"]];
const PERIODS: [string, string][] = [["1H", "1 hour"], ["4H", "4 hours"], ["", "24 hours"]], KINDS: [string, string][] = [["", "All options"], ["NEXT", "Next expiry"], ["BLOCKS", "Agreed privately"]];

/** A dial from 0 to 100. */
export function Gauge({ id, value, text, sub }: { id: string; value: number | null; text: string; sub: string }) {
  const at = (v: number, r: number) => { const a = Math.PI * (1 - v / 100); return `${(110 + r * Math.cos(a)).toFixed(1)} ${(112 - r * Math.sin(a)).toFixed(1)}`; }, arc = (a: number, b: number) => `M ${at(a, 92)} A 92 92 0 0 1 ${at(b, 92)}`;
  return (
    <figure className="gauge" id={id}>
      <svg viewBox="0 0 220 128" role="img" aria-label={`${text}. ${value === null ? "No value" : `${value.toFixed(0)} of 100`}`}>
        <path className="gauge-down" d={arc(0, 39.2)} /><path className="gauge-calm" d={arc(40.8, 59.2)} /><path className="gauge-up" d={arc(60.8, 100)} />
        {[0, 50, 100].map((v) => <text key={v} x={110 + 74 * Math.cos(Math.PI * (1 - v / 100))} y={112 - 74 * Math.sin(Math.PI * (1 - v / 100)) + (v === 50 ? 8 : 0)} textAnchor="middle">{v}</text>)}
        {value !== null && <g className="gauge-hand" style={{ transform: `rotate(${(value - 50) * 1.8}deg)` }}><path d="M 110 28 L 106.5 108 L 113.5 108 Z" /></g>}
        <circle cx="110" cy="112" r="6" />
      </svg>
      <figcaption><b>{text}</b><span>{sub}</span></figcaption>
    </figure>
  );
}

export function OptionFlowScreen({ i, page, zone, visible }: ScreenProps) {
  const coin = page.symbol, ok = hasOptions(coin), feed = useTrades(coin, visible && ok), words = page.arg.trim().toUpperCase().split(/\s+/), period = PERIODS.find(([id]) => id && words.includes(id))?.[0] ?? "", kind = KINDS.find(([id]) => id && words.includes(id))?.[0] ?? "", theme = useThemeVersion();
  const now = Date.now(), beat = Math.floor(now / 5000);
  const data = useMemo(() => {
    const next = feed.trades.reduce((a, t) => (t.expiry > now && t.expiry < a ? t.expiry : a), Infinity), list = kind === "NEXT" ? feed.trades.filter((t) => t.expiry === next) : kind === "BLOCKS" ? feed.trades.filter((t) => t.block) : feed.trades;
    const minutes = period ? parseInt(period) * 60 : 1440, from = Math.max(now - minutes * MINUTE, feed.from === Infinity ? now : feed.from), step = minutes <= 60 ? MINUTE : minutes <= 240 ? 5 * MINUTE : 15 * MINUTE;
    return { list, next, points: from < now ? drift(list, from, now, step).filter((p) => p.price > 0) : [], price: from < now ? drift(feed.trades, from, now, step).filter((p) => p.price > 0) : [],
      windows: WINDOWS.map(([m, name]) => ({ name, known: feed.from <= now - m * MINUTE + MINUTE, p: pressure(list, now - m * MINUTE) })), largest: list.slice(since(list, from)).sort((a, b) => b.premium - a.premium).slice(0, 25) };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [feed.trades, feed.from, beat, period, kind, coin]);
  const lines = useMemo(() => {
    const of = (get: (p: (typeof data.points)[number]) => number) => data.points.map((p) => ({ time: p.time, value: get(p) / 1000 }));
    return { premium: [{ name: "Calls", color: COMPARE_COLORS[3]!, points: of((p) => p.calls) }, { name: "Puts", color: COMPARE_COLORS[2]!, points: of((p) => p.puts) }], hedge: [{ name: "Coins to buy", color: palette.accent, points: of((p) => p.hedge / 1000) }], price: [{ name: "Price", color: palette.muted, points: data.price.map((p) => ({ time: p.time, value: p.price })) }] };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [data, theme]);
  if (!ok) return <NoOptions i={i} coin={coin} />;
  const go = (p: string, k: string) => setPage(i, { arg: [p, k].filter(Boolean).join(" ") }), half = data.windows[2]!, lean = leanOf(half.p), have = feed.from === Infinity ? 0 : now - feed.from;
  const gains = (t: OptionTrade) => (t.call === t.buy ? "up" : "down"), money = (v: number) => (v ? big(v, "") : "–");
  return (
    <div className="term-screen">
      <WindowTools info={<>
        <LiveState live={!feed.silent()} what="option trades from Deribit" />
        {!feed.complete && !feed.error && <span className="muted">Loading the past day: {spanText(have)} so far</span>}
      </>}>
        <Choice label="Period of the charts" value={period} options={PERIODS} onPick={(v) => go(v, kind)} />
        <Choice label="Which options" value={kind} options={KINDS} onPick={(v) => go(period, v)} />
      </WindowTools>
      {feed.error && <div className="banner" role="alert">{feed.error}</div>}
      <div className="term-scroll">
        <div className="flow-top">
          <Gauge id={`flow-gauge-${i}`} value={half.known ? half.p.score : null} text={!half.known ? "Loading…" : half.p.score === null ? "No trades" : LEAN[lean]} sub={half.known && half.p.score !== null ? `${half.p.score.toFixed(0)} of 100 in the past 30 minutes` : "past 30 minutes"} />
          <table className="term-table" id={`flow-windows-${i}`}>
            <thead><tr><th>Past</th><th title="Share of all premium that gains when the price rises: calls bought and puts sold">0 to 100</th><th title="Gains when the price rises">Calls bought</th><th title="Gains when the price rises">Puts sold</th><th title="Gains when the price falls">Puts bought</th><th title="Gains when the price falls">Calls sold</th><th>Trades</th><th>Reading</th></tr></thead>
            <tbody>{data.windows.map(({ name, known, p }) => {
              const l = leanOf(p);
              return <tr key={name} data-window={name}><th scope="row">{name}</th>{known ? <><td><span className="score-bar"><i style={{ left: `${p.score ?? 50}%` }} /></span><span className="score-no">{p.score === null ? "–" : p.score.toFixed(0)}</span></td><td>{money(p.callsBought)}</td><td>{money(p.putsSold)}</td><td>{money(p.putsBought)}</td><td>{money(p.callsSold)}</td><td className="muted">{p.trades}</td><td className={l === "rising" ? "up" : l === "falling" ? "down" : "muted"}>{p.score === null ? "–" : LEAN[l]}</td></> : <td colSpan={7} className="muted">loading…</td>}</tr>;
            })}</tbody>
          </table>
        </div>
        {data.points.length > 1 && (
          <div className="flow-charts">
            <LinesChart id={`flow-premium-${i}`} title="Premium bought minus sold, thousand $" lines={lines.premium} zone={zone} precision={0} level={0} />
            <LinesChart id={`flow-hedge-${i}`} title="Coins the other side had to buy, million $, estimated" lines={lines.hedge} zone={zone} precision={2} level={0} />
            <LinesChart id={`flow-price-${i}`} title={`${coin} index`} lines={lines.price} zone={zone} precision={data.price[0] && data.price[0].price > 500 ? 0 : 4} />
          </div>
        )}
        <table className="term-table" id={`flow-largest-${i}`}>
          <thead><tr><th>Largest trades</th><th>Time</th><th>Side</th><th>Premium, $</th><th>Coins</th><th>Volatility</th><th title="From the price at that time">Strike from the price</th><th title="Agreed between two parties and then reported to the exchange">Private</th></tr></thead>
          <tbody>{data.largest.map((t) => (
            <tr key={t.id}><th scope="row"><button type="button" className="link" title="Open in the calculator" onClick={() => runIn(i, { symbol: null, fn: FN("OVME"), arg: writeLegs([{ kind: t.call ? "call" : "put", qty: t.buy ? 1 : -1, strike: t.strike, expiry: t.expiry }]) })}>{expiryLabel(t.expiry)} {strikeText(t.strike)} {t.call ? "call" : "put"}</button></th>
              <td className="muted">{now - t.time > DAY_MS / 2 ? `${formatTick(t.time / 1000, 2, zone)} ` : ""}{formatClock(t.time / 1000, zone)}</td><td className={gains(t)} title={`Gains when the price ${gains(t) === "up" ? "rises" : "falls"}`}>{t.buy ? "bought" : "sold"}</td><td><b>{big(t.premium, "")}</b></td><td>{compact(t.coins)}</td><td>{t.iv > 0 ? vol(t.iv) : "–"}</td><td className={side(t.strike - t.index)}>{((t.strike / t.index - 1) * 100).toFixed(1)} %</td><td className="muted">{t.block ? "yes" : ""}</td></tr>
          ))}</tbody>
        </table>
        {feed.complete && !data.largest.length && <p className="muted term-note">No such trades in this time.</p>}
        <Foot i={i}>Trades on Deribit only. The exchange reports who started each trade, so buying and selling are observed. The dial is the share of the premium that gains when the price rises: calls bought and puts sold. Above 60 the buyers lean to a rise, below 40 to a fall. That says what was paid for, not what will happen: many trades protect something else. What the other side must hedge is an estimate that assumes it hedges every trade at once. In the list, green trades gain when the price rises, red ones when it falls. Only trades of the past 24 hours can be loaded.</Foot>
      </div>
    </div>
  );
}
