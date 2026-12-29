/** The market monitor (D-124): MAP, the whole market as a picture, and SECT, the market by sector. */
import { useEffect, useMemo, useRef, useState } from "react";

import type { Meta } from "../api";
import { rateText } from "../calendar/events";
import { compactUsd } from "../chart/liveHeatmap";
import { allMarkets } from "../live/allMarkets";
import { palette, rgba } from "../theme";
import { coinName } from "../tickers";
import { LiveState, pct, priceText, side, useFeed, type ScreenProps } from "./parts";
import { CLASSES, className, classOf } from "../assets";
import { WindowTools } from "../components/WindowTools";
import { ClassButtons } from "./GroupPicker";
import { bySector, groupNamed, inGroup, sectorName, sectorOf, SECTORS, summary, type Market } from "./sectors";
import { pickSymbol, setPage } from "./store";
import { treemap, type Box } from "./treemap";

export const allLive = (fn: () => void) => allMarkets().subscribe(fn);
/** Every market with a live price. */
export const marketsOf = (meta: Meta): Market[] =>
  meta.symbols.flatMap((s) => { const r = s.binance_symbol ? allMarkets().rows.get(s.binance_symbol) : undefined; return r ? [{ s, r }] : []; });

/** The colour is at its strongest from these values on. */
const FULL = { change: 0.08, funding: 0.0005 };
const MAP_SIZES = [40, 80, 150];
const RELAYOUT_MS = 20_000, TITLE_PX = 15;

interface Tile { m: Market; box: Box }
interface Plan { key: string; at: number; groups: { id: string; box: Box }[]; tiles: Tile[] }
const titled = (b: Box) => b.h > 44 && b.w > 50;

/** MAP: one tile per market. Size is the traded volume, colour the change or the funding. */
export function MarketMap({ i, page, meta, visible }: ScreenProps) {
  const words = page.arg.toUpperCase().split(/\s+/), by = words.includes("FUND") ? "funding" : "change", group = words.filter((w) => w !== "FUND").map(groupNamed).find((x) => x) ?? "";
  const go = (g: string, funding: boolean) => setPage(i, { arg: `${g}${funding ? " FUND" : ""}`.trim() });
  const [count, setCount] = useState(80);
  const box = useRef<HTMLDivElement>(null), plan = useRef<Plan | null>(null);
  const [size, setSize] = useState({ w: 0, h: 0 });
  useFeed(visible ? allLive : null, `map${visible}`, 500);
  useEffect(() => {
    const el = box.current;
    if (!el) return;
    const ro = new ResizeObserver(() => setSize({ w: el.clientWidth, h: el.clientHeight }));
    ro.observe(el);
    return () => ro.disconnect();
  }, []);
  const all = marketsOf(meta).filter((m) => inGroup(m.s, group)), key = `${size.w}x${size.h}:${count}:${group}`, now = Date.now();
  // Colours are live; the places change only now and then, so that a tile can be followed with the eye.
  if (all.length && size.w > 40 && (plan.current?.key !== key || now - plan.current.at > RELAYOUT_MS)) {
    const list = all.filter((x) => x.r.volume > 0).sort((a, b) => b.r.volume - a.r.volume).slice(0, count);
    const groups = SECTORS.map((x) => ({ id: x.id, list: list.filter((m) => sectorOf(m.s) === x.id) })).filter((g) => g.list.length);
    const boxes = treemap(groups.map((g) => g.list.reduce((a, m) => a + m.r.volume, 0)), { x: 0, y: 0, w: size.w, h: size.h });
    plan.current = { key, at: now, groups: groups.map((g, n) => ({ id: g.id, box: boxes[n]! })), tiles: groups.flatMap((g, n) => {
      const b = boxes[n]!, title = titled(b) ? TITLE_PX : 0;
      const inside = treemap(g.list.map((m) => m.r.volume), { x: b.x, y: b.y + title, w: b.w, h: b.h - title });
      return g.list.map((m, k) => ({ m, box: inside[k]! }));
    }) };
  }
  const p = plan.current, rows = allMarkets().rows;
  return (
    <div className="term-screen">
      <WindowTools info={<>
        <LiveState live={!allMarkets().silent()} what="all markets" />
      </>}>
        <div className="timeframes" role="group" aria-label="Colour">
          <button type="button" aria-pressed={by === "change"} onClick={() => go(group, false)}>Change, 24 h</button>
          <button type="button" aria-pressed={by === "funding"} onClick={() => go(group, true)}>Funding</button>
        </div>
        <ClassButtons value={group} onPick={(g) => go(g, by === "funding")} />
        <label>Markets <select value={count} aria-label="How many markets" onChange={(e) => setCount(Number(e.target.value))}>{MAP_SIZES.map((n) => <option key={n} value={n}>{n} most traded</option>)}</select></label>
        <span className="muted map-key"><i style={{ background: rgba(palette.down, 0.7) }} /> {by === "change" ? "−8 %" : "−0.05 %"} <i style={{ background: rgba(palette.neutral, 0.15) }} /> 0 <i style={{ background: rgba(palette.up, 0.7) }} /> {by === "change" ? "+8 %" : "+0.05 %"}</span>
      </WindowTools>
      <div className="market-map" ref={box}>
        {p?.tiles.map(({ m: { s }, box: b }) => {
          const r = rows.get(s.binance_symbol!), v = r?.[by] ?? null, strength = v === null ? 0 : Math.min(1, Math.abs(v) / FULL[by]);
          const font = Math.min(22, b.w / (Math.max(s.symbol.length, 5) * 0.66 + 1), b.h / 2.4);
          return (
            <button type="button" key={s.symbol} data-market={s.symbol} className={page.symbol === s.symbol ? "on" : ""} onClick={() => pickSymbol(i, s.symbol)}
              title={r ? `${coinName(s)} (${s.symbol})\n${priceText(r.price, s)}, ${pct(r.change)} in 24 hours\nTraded ${compactUsd(r.volume)}\nFunding ${r.funding !== null ? rateText(r.funding) : "none"}` : s.symbol}
              style={{ left: b.x, top: b.y, width: Math.max(0, b.w - 1), height: Math.max(0, b.h - 1), fontSize: font,
                background: v === null || v === 0 ? rgba(palette.neutral, 0.15) : rgba(v > 0 ? palette.up : palette.down, 0.12 + 0.58 * strength) }}>
              {font >= 7 && <><b>{s.symbol}</b>{b.h > font * 2.3 && <span>{v === null ? "–" : by === "change" ? pct(v, 1) : rateText(v)}</span>}</>}
            </button>
          );
        })}
        {p?.groups.map((g) => titled(g.box) && (
          <button type="button" key={g.id} className="map-sector" data-sector={g.id} style={{ left: g.box.x, top: g.box.y, width: g.box.w - 1, height: TITLE_PX }}
            title={`List the markets of "${sectorName(g.id)}"`} onClick={() => setPage(i, { fn: "MOST", arg: `VOL ${g.id}` })}>{sectorName(g.id)}</button>
        ))}
        {!p && <p className="muted term-note">Loading the markets…</p>}
      </div>
    </div>
  );
}

/** Rising markets as a share of a bar. */
const Breadth = ({ up, count }: { up: number; count: number }) => <span className="breadth" title={`${up} of ${count} are higher than 24 hours ago`}><i style={{ width: `${(up / count) * 100}%` }} /></span>;

type By = "weighted" | "median" | "share" | "volume";
/** SECT: how each part of the market is doing. */
export function Sectors({ i, page, meta, visible }: ScreenProps) {
  const group = groupNamed(page.arg.trim()) ?? "";
  const [by, setBy] = useState<By>("weighted");
  useFeed(visible ? allLive : null, `sect${visible}`, 1000);
  const markets = marketsOf(meta).filter((m) => inGroup(m.s, group)), beat = Math.floor(Date.now() / 3000);
  const shown = CLASSES.filter((c) => markets.some((m) => classOf(m.s) === c.id));
  const whole = shown.length > 1 ? summary("ALL", "All markets", markets) : null;
  const rows = useMemo(() => bySector(markets).sort((a, b) => (by === "share" ? b.up / b.count - a.up / a.count : b[by] - a[by])),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [by, beat, markets.length, group]);
  const head = (id: By, label: string, title: string) => (
    <th title={title} aria-sort={by === id ? "descending" : undefined}><button type="button" className="th-sort" onClick={() => setBy(id)}>{label}{by === id ? " ▾" : ""}</button></th>
  );
  const coin = ({ s, r }: Market) => <button type="button" className="link" title={coinName(s)} onClick={(e) => { e.stopPropagation(); pickSymbol(i, s.symbol); }}>{s.symbol} <span className={side(r.change)}>{pct(r.change, 1)}</span></button>;
  return (
    <div className="term-screen">
      <WindowTools info={<>
        <LiveState live={!allMarkets().silent()} what="all markets" />
        <span className="muted">Changes over 24 hours. Click a sector for its markets.</span>
      </>}><ClassButtons value={group} onPick={(g) => setPage(i, { arg: g })} /></WindowTools>
      <div className="term-scroll">
        <table className="term-table sect">
          <thead><tr><th>Sector</th>{head("weighted", "Change", "Average, weighted by traded volume: large markets count more")}{head("median", "Middle one", "Half of the markets did better, half worse")}
            {head("share", "Rising", "How many markets are higher than 24 hours ago")}{head("volume", "Volume", "Traded in 24 hours, in dollars")}<th>Best</th><th>Worst</th></tr></thead>
          <tbody>{[...(whole ? [whole] : []), ...shown.flatMap((c) => [summary(c.id, className(c.id), markets.filter((m) => classOf(m.s) === c.id))!, ...rows.filter((x) => SECTORS.find((s) => s.id === x.id)!.cls === c.id)])].map((x) => (
            <tr key={x.id} data-sector={x.id} className={x.id === "ALL" || CLASSES.some((c) => c.id === x.id) ? "whole" : ""} onClick={() => setPage(i, { fn: "MOST", arg: x.id === "ALL" ? "VOL" : `VOL ${x.id}` })}>
              <th scope="row">{x.name}</th><td className={side(x.weighted)}>{pct(x.weighted)}</td><td className={side(x.median)}>{pct(x.median)}</td>
              <td>{x.up}/{x.count} <Breadth up={x.up} count={x.count} /></td><td data-v={x.volume}>{compactUsd(x.volume)}</td><td>{coin(x.best)}</td><td>{coin(x.worst)}</td>
            </tr>
          ))}</tbody>
        </table>
        {!rows.length && <p className="muted term-note">Loading the markets…</p>}
        <p className="muted term-note">Sectors of the coins follow the exchange's own categories; a coin with several is counted once, in the one that describes it best. The other sectors are the app's own.</p>
      </div>
    </div>
  );
}
