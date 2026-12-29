/** What open options make hedging firms do (D-144): GEX strike by strike, GXM the expiries or the coins side by side. All of it is estimated. */
import { Fragment, useCallback, useMemo } from "react";

import { SurfaceChart, type Mark } from "../components/SurfaceChart";
import { expectedMove, hasOptions, OPTION_COINS, type Chain } from "../options/chain";
import { byStrike, HEDGE, levelsOf, maxPain, MEASURES, openOf, owned, strikesNear, type Measure, type Row } from "../options/exposure";
import { AHEAD, DAY } from "../options/record";
import { palette } from "../theme";
import { Assumptions, away, big, MEASURE, MEASURE_CHOICES, measureIn, StateStrip, tone, useExposure, useHourAgo } from "./exposureParts";
import { formatClock } from "../format";
import { WindowTools } from "../components/WindowTools";
import { FN } from "./functions";
import { Choice, compact, daysLeft, digits, Foot, NoOptions, num, strikeText, vol, Waiting } from "./optionParts";
import { LiveState, side, Tick, type ScreenProps } from "./parts";
import { runIn, setPage } from "./store";

const wordsOf = (arg: string): string[] => arg.trim().toUpperCase().split(/\s+/);
const SPANS: [string, string][] = [["NEXT", "Next"], ["7D", "7 days"], ["30D", "30 days"], ["", "90 days"], ["ALL", "All"]];
const untilOf = (id: string, chain: Chain, now: number): number => (id === "NEXT" ? chain.expiries.find((e) => e.time > now)?.time ?? now : id === "ALL" ? Infinity : now + parseInt(id || "90") * DAY);
const written = (m: Measure): string => (m === "gamma" ? "" : MEASURE[m].name.toUpperCase());

// ---- GEX -------------------------------------------------------------------------------------------

/** GEX: every strike with what firms hold and trade there. */
export function GammaLadder({ i, page, zone, visible, symbol }: ScreenProps) {
  const coin = page.symbol, ok = hasOptions(coin), { feed, chain, now, price, stamp } = useExposure(coin, visible && ok), before = useHourAgo(coin, symbol?.binance_symbol ?? undefined, visible && ok);
  const words = wordsOf(page.arg), m = measureIn(words), span = SPANS.find(([id]) => id && words.includes(id))?.[0] ?? "";
  const data = useMemo(() => {
    if (!chain) return null;
    const list = openOf(chain, untilOf(span, chain, now)), rows = byStrike(list, "gamma", price, now), strikes = strikesNear(rows, price, 0.35, 42), all = Object.fromEntries(MEASURES.map((k) => [k, new Map((k === "gamma" ? rows : byStrike(list, k, price, now)).map((r) => [r.strike, r]))])) as Record<Measure, Map<number, Row>>;
    const iv = new Map<number, { v: number; n: number }>();
    for (const o of list) { const x = iv.get(o.strike) ?? { v: 0, n: 0 }; x.v += o.iv * o.open; x.n += o.open; iv.set(o.strike, x); }
    // An hour ago: the open options of then if they were written down, else those of now at the price and the time of then.
    let was: Map<number, number> | null = null;
    if (before) {
      const until = untilOf(span, chain, now), at = before.options ? before.price : price * before.price, then = (before.options ?? list).filter((o) => o.expiry <= until), near = (o: { expiry: number }) => !before.options || o.expiry - before.time <= AHEAD;
      const old = new Map(byStrike(then.filter(near), m, at, before.time).map((r) => [r.strike, r.net]));
      was = new Map(byStrike(list.filter(near), m, price, now).map((r) => [r.strike, r.net - (old.get(r.strike) ?? 0)]));
    }
    return { list, strikes, all, iv, was, levels: levelsOf(list, price, now) };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [stamp, coin, m, span, before]);
  // Opens with the price in the middle, also in a low panel.
  const toPrice = useCallback((el: HTMLDivElement | null) => { const row = el?.querySelector<HTMLElement>(".level-line.now"); if (el && row) el.scrollTop = row.offsetTop - el.clientHeight / 2; }, [coin]);
  if (!ok) return <NoOptions i={i} coin={coin} />;
  if (!chain || !data) return <Waiting feed={feed} />;
  const { levels, strikes, all } = data, d = digits(price), go = (measure: Measure, id: string) => setPage(i, { arg: [written(measure), id].filter(Boolean).join(" ") }), others = MEASURES.filter((k) => k !== m && k !== "gross");
  const rows = strikes.map((s) => all[m].get(s)!).reverse(), peak = Math.max(1, ...rows.map((r) => Math.max(Math.abs(r.call), Math.abs(r.put), Math.abs(r.net)))), text = MEASURE[m];
  const tag = (s: number) => { const c = levels.calls.indexOf(s), p = levels.puts.indexOf(s); return <>{c >= 0 && <i className="strike-tag up" title={`Call gamma: number ${c + 1} of all strikes`}>C{c + 1}</i>}{p >= 0 && <i className="strike-tag down" title={`Put gamma: number ${p + 1} of all strikes`}>P{p + 1}</i>}</>; };
  const part = (v: number, faint: boolean) => { const w = Math.min(1, Math.abs(v) / peak) * (m === "gross" ? 100 : 50); return w > 0.2 && <i className={`${m === "gross" ? "one" : v > 0 ? "up" : "down"}${faint ? " faint" : ""}`} style={{ left: `${m === "gross" ? 0 : v > 0 ? 50 : 50 - w}%`, width: `${w}%` }} />; };
  const line = (kind: string, name: React.ReactNode) => <tr className={`level-line ${kind}`}><th scope="row" colSpan={7 + others.length}>{name}</th></tr>;
  let sawPrice = false, sawFlip = levels.flip === null;
  return (
    <div className="term-screen">
      <WindowTools info={<>
        <LiveState live={!feed.silent()} what="options from Deribit" />
      </>}>
        <Choice label="Options that end within" value={span} options={SPANS} onPick={(v) => go(m, v)} />
        <Choice label="What is shown" value={m} options={MEASURE_CHOICES} onPick={(v) => go(v as Measure, span)} />
      </WindowTools>
      {feed.error && <div className="banner" role="alert">{feed.error}</div>}
      <StateStrip i={i} coin={coin} chain={chain} levels={levels} book={data.list} now={now} visible={visible} />
      <div className="term-scroll" ref={toPrice}>
        {rows.length === 0 ? <p className="muted term-note">No open options of {coin} end in this time.</p> : (
          <table className="term-table ladder" id={`gex-${i}`}>
            <thead><tr><th>Strike</th><th className="mid" title={text.about}>{text.name}{text.plus && <span className="line-names"><span><i style={{ background: palette.down }} />{text.minus}</span><span><i style={{ background: palette.up }} />{text.plus}</span></span>}</th>
              <th title={text.about}>{text.unit}</th><th title={before?.options ? `Since ${formatClock(before.time / 1000, zone, false)}, from the record of the open options` : "Since an hour ago, from the change of price and time only: the options that were open then were not written down"}>1 hour{before && !before.options ? "*" : ""}</th>
              {others.map((k) => <th key={k} title={`${MEASURE[k].about} In ${MEASURE[k].unit}.`}>{MEASURE[k].name}</th>)}<th title="Coins behind open calls">Calls</th><th title="Coins behind open puts">Puts</th><th title="Average implied volatility of the open options at this strike">Volatility</th></tr></thead>
            <tbody>{rows.map((r) => {
              const flipHere = !sawFlip && r.strike < levels.flip!, priceHere = !sawPrice && r.strike < price, iv = data.iv.get(r.strike), change = data.was?.get(r.strike);
              if (flipHere) sawFlip = true;
              if (priceHere) sawPrice = true;
              const flip = flipHere && line("flip", <>Zero gamma {num(levels.flip!, d > 1 ? d : 0)} <small>estimated</small></>), now = priceHere && line("now", <>Deribit index <Tick value={price}>{num(price, d)}</Tick> <small>{Math.max(0, Math.round((Date.now() - chain.indexAt) / 1000))} s old</small></>);
              return (
                <Fragment key={r.strike}>
                  {levels.flip !== null && levels.flip > price ? <>{flip}{now}</> : <>{now}{flip}</>}
                  <tr data-strike={r.strike}>
                    <th scope="row">{strikeText(r.strike)}{tag(r.strike)}</th>
                    <td className="two-way" data-one={m === "gross" || undefined}><span>{m !== "gross" && part(r.call, true)}{m !== "gross" && part(r.put, true)}{part(r.net, false)}</span></td>
                    <td className={m === "gross" ? "" : side(r.net)}><b>{big(r.net, m === "gross" ? "" : "+")}</b></td><td className={change === undefined || Math.abs(change) < 0.5 ? "muted" : side(change)}>{change === undefined ? "–" : big(change)}</td>
                    {others.map((k) => <td key={k}>{big(all[k].get(r.strike)?.net ?? 0)}</td>)}
                    <td className="muted">{r.callOpen ? compact(r.callOpen) : "–"}</td><td className="muted">{r.putOpen ? compact(r.putOpen) : "–"}</td><td>{vol(iv ? iv.v / iv.n : null)}</td>
                  </tr>
                </Fragment>
              );
            })}</tbody>
          </table>
        )}
        <Foot i={i}><Assumptions coin={coin} />The solid bar is the sum, the pale ones behind it are calls and puts. C1 to C3 and P1 to P3 are the strikes with the most call and put gamma. {text.about}{before && !before.options ? " * Without a record of an hour ago, only the change from price and time." : ""}</Foot>
      </div>
    </div>
  );
}

// ---- GXM -------------------------------------------------------------------------------------------

const VIEWS: [string, string][] = [["", "Expiries"], ["3D", "In 3D"], ["COINS", "Coins"]];
const BIN = 0.02, BINS = Array.from({ length: 21 }, (_, k) => (10 - k) * BIN);

/** GXM: strikes against expiries, or the coins side by side. */
export function GammaMatrix(props: ScreenProps) {
  const { i, page, visible } = props, words = wordsOf(page.arg), view = VIEWS.find(([id]) => id && words.includes(id))?.[0] ?? "", m = measureIn(words), go = (measure: Measure, id: string) => setPage(i, { arg: [id, written(measure)].filter(Boolean).join(" ") });
  const tools = (live: boolean) => (
    <WindowTools info={<>
      <LiveState live={live} what="options from Deribit" />
    </>}>
      <Choice label="View" value={view} options={VIEWS} onPick={(v) => go(m, v)} />
      <Choice label="What is shown" value={m} options={MEASURE_CHOICES} onPick={(v) => go(v as Measure, view)} />
    </WindowTools>
  );
  return view === "COINS" ? <Coins i={i} m={m} visible={visible} tools={tools} /> : <Expiries i={i} coin={page.symbol} m={m} visible={visible} solid={view === "3D"} tools={tools} />;
}

function Expiries({ i, coin, m, visible, solid, tools }: { i: number; coin: string; m: Measure; visible: boolean; solid: boolean; tools: (live: boolean) => React.ReactNode }) {
  const ok = hasOptions(coin), { feed, chain, now, price, stamp } = useExposure(coin, visible && ok);
  const data = useMemo(() => {
    if (!chain) return null;
    const list = openOf(chain), expiries = chain.expiries.filter((e) => e.time > now && list.some((o) => o.expiry === e.time)).slice(0, 9);
    const strikes = strikesNear(byStrike(list.filter((o) => o.expiry <= (expiries[expiries.length - 1]?.time ?? 0)), "gamma", price, now), price, 0.3, 36);
    const column = (own: typeof list, name: string, e: (typeof expiries)[number] | null) => {
      const rows = byStrike(own, m, price, now), l = levelsOf(own, price, now), net = new Map(rows.map((r) => [r.strike, r.net])), biggest = rows.reduce<Row | null>((b, r) => (!b || Math.abs(r.net) > Math.abs(b.net) ? r : b), null);
      return { name, e, net, biggest: biggest?.strike ?? null, call: l.calls[0] ?? null, put: l.puts[0] ?? null, flip: l.flip, pain: e ? maxPain(own) : null, above: rows.reduce((a, r) => a + (r.strike >= price ? r.net : 0), 0), below: rows.reduce((a, r) => a + (r.strike < price ? r.net : 0), 0) };
    };
    return { strikes, all: column(list, "All", null), columns: expiries.map((e) => column(list.filter((o) => o.expiry === e.time), e.label, e)) };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [stamp, coin, m]);
  // The 3D view changes every ten seconds at most, so that it can be turned in peace.
  const slow = Math.floor(stamp / 5), relief = useMemo(() => (data ? { values: data.columns.map((c) => data.strikes.map((s) => c.net.get(s) ?? 0)), depth: data.columns.map((_, k) => -k), across: data.strikes.map((s) => Math.log(s)), columns: data.strikes.map(strikeText), rows: data.columns.map((c) => c.name),
    marks: [{ column: between(data.strikes, price), name: "Price", color: palette.accent }] as Mark[] } : null),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [slow, coin, m, !data, data?.strikes.length]);
  if (!ok) return <NoOptions i={i} coin={coin} />;
  if (!data || !relief) return <Waiting feed={feed} />;
  const text = MEASURE[m], peak = Math.max(1, ...data.columns.flatMap((c) => data.strikes.map((s) => Math.abs(c.net.get(s) ?? 0)))), peakAll = Math.max(1, ...data.strikes.map((s) => Math.abs(data.all.net.get(s) ?? 0))), d = digits(price), columns = [data.all, ...data.columns], strikes = [...data.strikes].reverse(), at = strikes.findIndex((s) => s < price);
  const foot = (name: string, hint: string, cell: (c: (typeof columns)[number]) => React.ReactNode) => <tr className="whole"><th scope="row" title={hint}>{name}</th>{columns.map((c) => <td key={c.name}>{cell(c)}</td>)}</tr>;
  return (
    <div className="term-screen">
      {tools(!feed.silent())}
      {feed.error && <div className="banner" role="alert">{feed.error}</div>}
      <div className="term-scroll">
        {solid && <SurfaceChart id={`gxm-surface-${i}`} title={`${coin}: ${text.name.toLowerCase()} by strike and expiry, ${text.unit}`} columns={relief.columns} rows={relief.rows} depth={relief.depth} across={relief.across} values={relief.values} text={big} scale={m === "gross" ? "one" : "two"} cap={0.99} height={420} marks={relief.marks} names={text.plus ? [text.plus, text.minus] : undefined} />}
        <table className="term-table heat" id={`gxm-${i}`}>
          <thead><tr><th>Strike</th>{columns.map((c) => <th key={c.name}>{c.e ? <button type="button" className="link" title="Open its options" onClick={() => runIn(i, { symbol: null, fn: FN("OMON"), arg: c.name })}>{c.name}</button> : c.name}<small>{c.e ? daysLeft(c.e) : `${chain!.expiries.length} expiries`}</small></th>)}</tr></thead>
          <tbody>{strikes.map((s, k) => (
            <tr key={s} data-strike={s} className={k === at ? "price-line" : ""}>
              <th scope="row">{strikeText(s)}</th>
              {columns.map((c) => {
                const v = c.net.get(s), tag = [c.call === s && ["CW", "call wall", "up"], c.put === s && ["PW", "put wall", "down"], c.pain === s && ["MP", "max pain", ""]].filter((x): x is string[] => !!x);
                return <td key={c.name} className={c.biggest === s ? "most" : ""} style={v === undefined ? undefined : tone(v, c.e ? peak : peakAll)}>{tag.map(([short, long, way]) => <i key={short} className={`strike-tag ${way}`} title={long}>{short}</i>)}{v === undefined || Math.abs(v) < 0.5 ? <span className="muted">·</span> : big(v, m === "gross" ? "" : "+")}</td>;
              })}
            </tr>
          ))}</tbody>
          <tfoot>
            {foot("Above the price", "All strikes at or above the price", (c) => big(c.above, m === "gross" ? "" : "+"))}
            {foot("Below the price", "All strikes below the price", (c) => big(c.below, m === "gross" ? "" : "+"))}
            {foot("Zero gamma", "Where the options of this column change from calming to driving", (c) => (c.flip === null ? "–" : num(c.flip, d > 1 ? d : 0)))}
            {foot("Max pain", "The price at which the options of this expiry together pay out least", (c) => (c.pain === null ? "–" : strikeText(c.pain)))}
            {foot("Expected move", "One standard deviation until the end", (c) => (c.e ? `± ${(expectedMove(c.e) * 100).toFixed(1)} %` : "–"))}
          </tfoot>
        </table>
        <Foot i={i}><Assumptions coin={coin} />{text.name} in {text.unit}. The line marks the price of {num(price, d)}. Framed: the largest number of a column. CW and PW: the strike with the most call and put gamma. MP: max pain.{solid ? " Drag the surface to turn it; click it, then the wheel zooms." : ""} {text.about}</Foot>
      </div>
    </div>
  );
}
/** Where a value lies in a rising list, counted from zero with decimals. */
export function between(list: readonly number[], v: number): number {
  const k = list.findIndex((x) => x > v);
  if (k <= 0) return k === 0 ? 0 : list.length - 1;
  return k - 1 + (v - list[k - 1]!) / (list[k]! - list[k - 1]!);
}

function Coins({ i, m, visible, tools }: { i: number; m: Measure; visible: boolean; tools: (live: boolean) => React.ReactNode }) {
  // The list of coins never changes, so the hooks keep their order.
  const coins = OPTION_COINS.map((c) => useExposure(c, visible)), text = MEASURE[m];
  const data = coins.map(({ chain, now, price }) => {
    if (!chain) return null;
    const list = openOf(chain, now + 90 * DAY), bins = new Map<number, number>(), l = levelsOf(list, price, now);
    let size = 0;
    for (const o of list) { const k = Math.round((o.strike / price - 1) / BIN); bins.set(k, (bins.get(k) ?? 0) + HEDGE[m] * (m === "gross" || o.call ? 1 : -1) * owned(m, o, price, now)); size += owned("gamma", o, price, now); }
    return { l, bins, size, peak: Math.max(1, ...BINS.map((b) => Math.abs(bins.get(Math.round(b / BIN)) ?? 0))), sum: [...bins.values()].reduce((a, v) => a + v, 0) };
  });
  const row = (name: string, hint: string, cell: (x: NonNullable<(typeof data)[number]>) => React.ReactNode, cls = "whole") => <tr className={cls}><th scope="row" title={hint}>{name}</th>{data.map((x, k) => <td key={OPTION_COINS[k]}>{x ? cell(x) : "…"}</td>)}</tr>;
  return (
    <div className="term-screen">
      {tools(coins.some((c) => c.chain && !c.feed.silent()))}
      {coins.map((c, k) => c.feed.error && <div key={OPTION_COINS[k]} className="banner" role="alert">{OPTION_COINS[k]}: {c.feed.error}</div>)}
      <div className="term-scroll">
        <table className="term-table heat" id={`gxm-coins-${i}`}>
          <thead><tr><th>From the price</th>{OPTION_COINS.map((c) => <th key={c}><button type="button" className="link" title={`Open the strikes of ${c}`} onClick={() => runIn(i, { symbol: c, fn: FN("GEX"), arg: "" })}>{c}</button></th>)}</tr></thead>
          <tbody>
            {row("Index", "Deribit's index price: the average of the spot exchanges", (x) => num(x.l.price, digits(x.l.price)))}
            {row("Hedging firms", "Long gamma calms the price, short gamma drives it", (x) => <span className={side(x.l.total)}>{x.l.total >= 0 ? "calm it" : "drive it"}</span>)}
            {row("Net gamma", "Dollars per 1 % move", (x) => <b>{big(x.l.total)}</b>)}
            {row("Zero gamma", "Distance to the price at which the state changes", (x) => (x.l.flip === null ? "–" : away(x.l.flip, x.l.price)))}
            {row("Put wall · call wall", "The strikes with the most put and call gamma", (x) => `${x.l.puts[0] === undefined ? "–" : away(x.l.puts[0], x.l.price)} · ${x.l.calls[0] === undefined ? "–" : away(x.l.calls[0], x.l.price)}`)}
            {BINS.map((b) => <tr key={b} data-bin={Math.round(b * 100)} className={b === 0 ? "price-line both" : ""}><th scope="row">{b === 0 ? "at the price" : `${b > 0 ? "+" : "−"}${Math.abs(b * 100).toFixed(0)} %`}</th>
              {data.map((x, k) => { const v = x?.bins.get(Math.round(b / BIN)) ?? 0; return <td key={OPTION_COINS[k]} className={x && Math.abs(v) === x.peak ? "most" : ""} style={x ? tone(v, x.peak) : undefined}>{Math.abs(v) < 0.5 ? <span className="muted">·</span> : big(v, m === "gross" ? "" : "+")}</td>; })}</tr>)}
          </tbody>
          <tfoot>{row("All strikes", text.about, (x) => big(x.sum, m === "gross" ? "" : "+"))}</tfoot>
        </table>
        <Foot i={i}>{text.name} in {text.unit}, for options that end within 90 days, in steps of 2 % from each coin's price. The colours compare the strikes of one coin with each other, not the coins. Click a coin for its strikes. Estimated from the options on Deribit alone, with the usual assumption that firms own the calls and have sold the puts. {text.about}</Foot>
      </div>
    </div>
  );
}
