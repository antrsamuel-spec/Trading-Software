/** Options (D-127): OMON the live chain, OVDV volatility by strike and expiry, GV past volatility against expected. The calculator is in Calculator.tsx. */
import { useEffect, useMemo, useState } from "react";

import { CurveChart, type CurveLine } from "../components/CurveChart";
import { LinesChart } from "../components/LinesChart";
import { SurfaceChart } from "../components/SurfaceChart";
import { XYChart } from "../components/XYChart";
import { atmFor, atmVol, expectedMove, expiryTime, greeksOf, hasOptions, optionAt, paidInCoin, skewOf, totals, usual, volAt, volAtDelta, type Expiry, type Option } from "../options/chain";
import { dvol } from "../options/feed";
import { bands, dailyHistory, expectedAndCame, realised } from "../options/history";
import { writeLegs } from "../options/legs";
import { COMPARE_COLORS, palette, rgba } from "../theme";
import { WindowTools } from "../components/WindowTools";
import { FN } from "./functions";
import { Choice, compact, daysLeft, digits, Foot, NoOptions, num, points, signed, strikeText, useChain, useQuotes, vol, Waiting } from "./optionParts";
import { LiveState, side, Tick, useLoad, type ScreenProps } from "./parts";
import { runIn, setPage } from "./store";

const DAY = 86_400;
const wordsOf = (arg: string): string[] => arg.trim().toUpperCase().split(/\s+/);

// ---- OMON ------------------------------------------------------------------------------------------

/** OMON: every expiry in one line, or one expiry with calls left and puts right. */
export function OptionChain({ i, page, visible }: ScreenProps) {
  const coin = page.symbol, ok = hasOptions(coin), { feed, chain } = useChain(coin, visible && ok);
  const words = wordsOf(page.arg), asked = words.map(expiryTime).find((t) => t !== null) ?? null, every = words.includes("ALL"), known = chain?.expiries.find((x) => x.time === asked);
  const e = asked === null ? null : known ?? (chain ? usual(chain) : null);
  const shown = useMemo(() => {
    if (!e) return [];
    if (every) return e.strikes;
    // Strikes within two and a half expected moves, and always the ten nearest.
    const reach = Math.exp(2.5 * expectedMove(e)), near = [...e.strikes].sort((a, b) => Math.abs(a - e.forward) - Math.abs(b - e.forward)).slice(0, 10);
    return e.strikes.filter((s) => (s < e.forward * reach && s > e.forward / reach) || near.includes(s));
    // The choice of lines does not jump with every tick.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [e?.time, e?.strikes.length, every, coin]);
  useQuotes(feed, `omon${i}`, e ? shown.flatMap((s) => [e.calls.get(s)?.name ?? [], e.puts.get(s)?.name ?? []].flat()) : [], visible && ok);
  if (!ok) return <NoOptions i={i} coin={coin} />;
  if (!chain) return <Waiting feed={feed} />;
  const d = digits(chain.index), middle = e ? shown.findIndex((s) => s >= e.forward) : -1;
  const calc = (o: Option) => runIn(i, { symbol: null, fn: FN("OVME"), arg: writeLegs([{ kind: o.kind, qty: 1, strike: o.strike, expiry: o.expiry }]) });
  const cells = (o: Option | undefined, x: Expiry) => {
    if (!o) return Array.from({ length: 6 }, (_, k) => <td key={k} />);
    const g = greeksOf(x, o);
    const row = [
      <td key="open" className="muted">{o.open ? compact(o.open) : "–"}</td>, <td key="traded" className="muted">{o.volume ? compact(o.volume) : "–"}</td>, <td key="delta">{signed(g.delta, 2, "")}</td>,
      <td key="bid" className="up">{o.bid === null ? "–" : num(o.bid, d)}</td>, <td key="ask" className="down">{o.ask === null ? "–" : num(o.ask, d)}</td>,
      <td key="mark"><button type="button" className="link" data-option={o.name} title="Open in the calculator" onClick={() => calc(o)}>{num(g.price, d)}</button></td>];
    return o.kind === "call" ? row : [row[5], row[3], row[4], row[2], row[1], row[0]];
  };
  const busiest = e ? [] : chain.expiries.flatMap((x) => [...x.calls.values(), ...x.puts.values()].map((o) => ({ o, x }))).filter((r) => r.o.volume > 0).sort((a, b) => b.o.volume - a.o.volume).slice(0, 12);
  return (
    <div className="term-screen">
      <WindowTools info={<>
        <span>{coin} index <b><Tick value={chain.index}>{num(chain.index, d)}</Tick></b></span>
        <LiveState live={!feed.silent()} what="options from Deribit" />
      </>}>
        <Choice label="View" value={e ? "ONE" : ""} options={[["", "All expiries"], ["ONE", "One expiry"]]} onPick={(v) => setPage(i, { arg: v ? usual(chain).label : "" })} />
        {e && <label>Expiry <select id={`omon-${i}`} value={e.label} onChange={(ev) => setPage(i, { arg: `${ev.target.value}${every ? " ALL" : ""}` })}>{chain.expiries.map((x) => <option key={x.label} value={x.label}>{x.label} · {daysLeft(x)}</option>)}</select></label>}
        {e && <label title="Also strikes far away from the price"><input type="checkbox" checked={every} onChange={(ev) => setPage(i, { arg: `${e.label}${ev.target.checked ? " ALL" : ""}` })} /> Every strike</label>}
      </WindowTools>
      {feed.error && <div className="banner" role="alert">{feed.error}</div>}
      {asked !== null && !known && <p className="muted term-note">No options of {coin} end on that day. {e?.label} is shown instead.</p>}
      <div className="term-scroll">
        {e ? (
          <>
            <p className="term-note">Future for {e.label}: <b>{num(e.forward, d)}</b>. Options expect a move of about <b>± {(expectedMove(e) * 100).toFixed(1)} %</b> in {daysLeft(e)}.</p>
            <table className="term-table chain">
              <thead>
                <tr><th colSpan={6} className="mid calls">Calls: gain when the price rises</th><th colSpan={2} /><th colSpan={6} className="mid">Puts: gain when it falls</th></tr>
                <tr><th title="Coins behind all open options">Open</th><th title="Coins traded in 24 hours">Traded</th><th title="Dollars gained when the coin rises by 1 $">Delta</th><th>Bid</th><th>Ask</th><th title="Fair price at the exchange's volatility. Click one to open the calculator.">Mark</th>
                  <th className="mid">Strike</th><th className="mid" title="Implied volatility, the same for call and put">Volatility</th><th>Mark</th><th>Bid</th><th>Ask</th><th>Delta</th><th>Traded</th><th>Open</th></tr>
              </thead>
              <tbody>{shown.map((s, k) => (
                <tr key={s} data-strike={s} className={k === middle ? "price-line" : ""}>
                  {cells(optionAt(e, s, "call"), e)}<th scope="row" className="mid mono">{strikeText(s)}</th><td className="mid">{vol(volAt(e, s))}</td>{cells(optionAt(e, s, "put"), e)}
                </tr>
              ))}</tbody>
            </table>
            <Foot i={i}>Prices in dollars for an option on one coin{paidInCoin(coin) ? `; on the exchange they are paid in ${coin}` : ""}. The line marks where the price is. Click a mark price to open the calculator.</Foot>
          </>
        ) : (
          <>
            <table className="term-table">
              <thead><tr><th>Expiry</th><th>Time left</th><th title="Price of the future with the same end">Future</th><th title="Implied volatility for a strike at the price, per year">Volatility</th><th title="One standard deviation until expiry: if options are right, about two in three outcomes lie inside">Expected move</th>
                <th title="Value of the coins behind open calls">Calls open</th><th title="Value of the coins behind open puts">Puts open</th><th title="Open puts for each open call">Puts per call</th><th title="Value of the coins behind the trades of 24 hours">Traded, 24 h</th></tr></thead>
              <tbody>{chain.expiries.map((x) => {
                const t = totals(x);
                return (
                  <tr key={x.label} data-expiry={x.label} onClick={() => setPage(i, { arg: x.label })}>
                    <th scope="row"><button type="button" className="link">{x.label}</button></th><td>{daysLeft(x)}</td><td>{num(x.forward, d)}</td><td>{vol(atmVol(x))}</td><td>± {(expectedMove(x) * 100).toFixed(1)} %</td>
                    <td>{t.calls ? compact(t.calls * chain.index) : "–"}</td><td>{t.puts ? compact(t.puts * chain.index) : "–"}</td><td>{t.calls ? (t.puts / t.calls).toFixed(2) : "–"}</td><td>{compact((t.callVolume + t.putVolume) * chain.index)}</td>
                  </tr>
                );
              })}</tbody>
            </table>
            {busiest.length > 0 && <table className="term-table busiest">
              <thead><tr><th>Most traded in 24 hours</th><th>Mark</th><th>Volatility</th><th>Delta</th><th>Traded, coins</th><th>Open, coins</th></tr></thead>
              <tbody>{busiest.map(({ o, x }) => {
                const g = greeksOf(x, o);
                return <tr key={o.name}><th scope="row"><button type="button" className="link" title="Open in the calculator" onClick={() => calc(o)}>{x.label} {strikeText(o.strike)} {o.kind}</button></th><td>{num(g.price, d)}</td><td>{vol(o.iv)}</td><td>{signed(g.delta, 2, "")}</td><td>{compact(o.volume)}</td><td>{compact(o.open)}</td></tr>;
              })}</tbody>
            </table>}
            <Foot i={i}>Click an expiry for its options. Open and traded in dollars: the value of the coins behind them. Options end at 08:00 UTC.</Foot>
          </>
        )}
      </div>
    </div>
  );
}

// ---- OVDV ------------------------------------------------------------------------------------------

/** Deltas of calls, from far below the price to far above it. */
const DELTAS = [0.95, 0.9, 0.85, 0.8, 0.75, 0.7, 0.65, 0.6, 0.55, 0.5, 0.45, 0.4, 0.35, 0.3, 0.25, 0.2, 0.15, 0.1, 0.05];
const COLUMNS = DELTAS.map((v) => (v === 0.5 ? "middle" : v > 0.5 ? `${Math.round((1 - v) * 100)}Δ put` : `${Math.round(v * 100)}Δ call`));
const VIEWS: [string, string][] = [["", "Surface"], ["SMILE", "By strike"], ["TERM", "By expiry"]];

/** OVDV: the volatility that options contain, for every strike and expiry. */
export function VolSurface({ i, page, visible }: ScreenProps) {
  const coin = page.symbol, ok = hasOptions(coin), { feed, chain } = useChain(coin, visible && ok), [tick, setTick] = useState(0);
  const words = wordsOf(page.arg), view = VIEWS.find(([id]) => id && words.includes(id))?.[0] ?? "", picked = words.filter((w) => expiryTime(w) !== null);
  // Drawn again every five seconds: the shape changes slowly, and so it can be read in peace.
  useEffect(() => { if (!visible) return; const t = window.setInterval(() => setTick((v) => v + 1), 5000); return () => window.clearInterval(t); }, [visible]);
  const data = useMemo(() => {
    if (!chain) return null;
    const list = chain.expiries.filter((e) => e.years * 365 > 0.9 && e.strikes.length > 4);
    return { list, index: chain.index, skews: list.map(skewOf), grid: list.map((e) => DELTAS.map((v) => volAtDelta(e, v))), names: list.map((e) => e.label), depth: list.map((e) => -Math.sqrt(e.years)) };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [tick, !chain, coin, chain?.expiries.length]);
  if (!ok) return <NoOptions i={i} coin={coin} />;
  if (!data || !data.list.length) return <Waiting feed={feed} />;
  const { list, skews } = data, d = digits(data.index), flat = skews.flatMap((s) => [s.put10, s.put25, s.atm, s.call25, s.call10]).filter((v): v is number => v !== null), low = Math.min(...flat), high = Math.max(...flat);
  const near = (days: number) => list.reduce((b, e) => (Math.abs(e.years * 365 - days) < Math.abs(b.years * 365 - days) ? e : b)), asked = list.filter((e) => picked.includes(e.label));
  const smiles = asked.length ? asked.slice(0, COMPARE_COLORS.length) : [...new Set([7, 30, 90, 180].map(near))];
  const toggle = (e: Expiry) => {
    const next = smiles.includes(e) ? smiles.filter((x) => x !== e) : [...smiles, e].slice(-COMPARE_COLORS.length);
    setPage(i, { arg: ["SMILE", ...[...next].sort((a, b) => a.time - b.time).map((x) => x.label)].join(" ") });
  };
  const term = (name: string, color: number, get: (k: number) => number | null): CurveLine => ({ name, color: COMPARE_COLORS[color]!,
    points: list.flatMap((e, k) => { const v = get(k); return v === null ? [] : [{ years: e.years, label: e.label, value: v * 100 }]; }) });
  const cell = (v: number | null, bold = false) => <td style={v === null ? undefined : { background: rgba(palette.accent, 0.04 + 0.42 * (v - low) / (high - low || 1)) }}>{bold ? <b>{vol(v)}</b> : vol(v)}</td>;
  return (
    <div className="term-screen">
      <WindowTools info={<>
        <LiveState live={!feed.silent()} what="options from Deribit" />
      </>}>
        <Choice label="View" value={view} options={VIEWS} onPick={(v) => setPage(i, { arg: v })} />
      </WindowTools>
      {feed.error && <div className="banner" role="alert">{feed.error}</div>}
      <div className="term-scroll">
        {view === "" && <SurfaceChart id={`ovdv-surface-${i}`} title={`${coin}: implied volatility. Drag to turn`} columns={COLUMNS} rows={data.names} depth={data.depth} values={data.grid} text={(v) => `${(v * 100).toFixed(1)} % a year`} />}
        {view === "SMILE" && <XYChart id={`ovdv-smile-${i}`} title={`${coin}: implied volatility by strike, in percent of the price`} xText={(x) => `${Math.round(x)} %`} yText={(y) => `${y.toFixed(0)} %`} marks={[{ x: 100, name: "price" }]}
          lines={smiles.map((e, k) => {
            const reach = Math.exp(2.4 * Math.max(0.05, expectedMove(e)));
            return { name: e.label, color: COMPARE_COLORS[k]!, points: e.strikes.filter((s) => s < e.forward * reach && s > e.forward / reach).map((s) => ({ x: s / e.forward * 100, y: volAt(e, s) * 100 })) };
          }).filter((l) => l.points.length > 1)} />}
        {view === "TERM" && <CurveChart id={`ovdv-term-${i}`} title={`${coin}: implied volatility by expiry`} lines={[term("Middle", 0, (k) => skews[k]!.atm), term("25Δ put", 1, (k) => skews[k]!.put25), term("25Δ call", 3, (k) => skews[k]!.call25)]} />}
        <table className="term-table" id={`ovdv-table-${i}`}>
          <thead><tr><th>Expiry</th><th>Time left</th><th title="A put far below the price: protection against a crash">10Δ put</th><th title="A put some way below the price">25Δ put</th><th title="A strike at the price">Middle</th><th title="A call some way above the price">25Δ call</th><th title="A call far above the price">10Δ call</th>
            <th title="25Δ call minus 25Δ put, in points. Below zero, protection against a fall costs more than the chance of a rise.">Call − put</th><th title="How much more the 25Δ strikes cost than the middle, in points">Wings</th><th title="Price of the future with the same end">Future</th></tr></thead>
          <tbody>{list.map((e, k) => {
            const s = skews[k]!;
            return (
              <tr key={e.label} data-expiry={e.label}>
                <th scope="row">{view === "SMILE" && <input type="checkbox" aria-label={`Draw ${e.label}`} checked={smiles.includes(e)} disabled={smiles.length === 1 && smiles.includes(e)} onChange={() => toggle(e)} />}
                  <button type="button" className="link" title="Open its options" onClick={() => runIn(i, { symbol: null, fn: FN("OMON"), arg: e.label })}>{e.label}</button></th><td>{daysLeft(e)}</td>
                {cell(s.put10)}{cell(s.put25)}{cell(s.atm, true)}{cell(s.call25)}{cell(s.call10)}<td className={side(s.tilt)}>{points(s.tilt)}</td><td>{points(s.wings)}</td><td>{num(e.forward, d)}</td>
              </tr>
            );
          })}</tbody>
        </table>
        <Foot i={i}>Implied volatility: the size of moves, per year, that the price of an option pays for. "25Δ" is the strike whose option moves a quarter as much as the coin. Between listed strikes the values are read off a straight line; a gap means that no strike is listed there. Drawn again every 5 seconds.</Foot>
      </div>
    </div>
  );
}

// ---- GV --------------------------------------------------------------------------------------------

const PERIODS: [string, string][] = [["1Y", "1 year"], ["3Y", "3 years"], ["ALL", "All"]];
const LENGTHS = [10, 20, 30, 60, 90, 180];

/** GV: how much the coin really moved, against what options expected. */
export function VolHistory({ i, page, zone, symbol, visible }: ScreenProps) {
  const coin = page.symbol, words = wordsOf(page.arg), byLength = words.includes("LENGTH"), span = PERIODS.find(([id]) => words.includes(id))?.[0] ?? "1Y";
  const listed = hasOptions(coin), { chain } = useChain(coin, visible && listed), indexed = coin === "BTC" || coin === "ETH", market = symbol?.binance_symbol;
  const daily = useLoad(visible && market ? () => dailyHistory(market) : null, `gv:${coin}`, 600_000), index = useLoad(visible && indexed ? () => dvol(coin as "BTC" | "ETH") : null, `gv-index:${coin}`, 600_000);
  const data = useMemo(() => {
    if (!daily.data) return null;
    const from = span === "ALL" ? 0 : Math.floor(Date.now() / 1000) - parseInt(span) * 365 * DAY;
    const noon = (p: readonly { time: number; value: number }[]) => p.filter((x) => x.time >= from).map((x) => ({ time: x.time + DAY / 2, value: x.value }));
    return {
      table: bands(daily.data, LENGTHS, from), gap: index.data ? expectedAndCame(index.data, daily.data, from) : null,
      lines: [{ name: "Moved in the past 30 days", color: COMPARE_COLORS[0]!, points: noon(realised(daily.data, 30)) }, ...(index.data ? [{ name: "Expected by options for the next 30", color: COMPARE_COLORS[1]!, points: noon(index.data) }] : [])].filter((l) => l.points.length > 1),
    };
  }, [daily.data, index.data, span]);
  const go = (length: boolean, s: string) => setPage(i, { arg: `${length ? "LENGTH " : ""}${s}` }), table = data?.table ?? [], gap = data?.gap;
  const implied = table.map((b) => (chain ? atmFor(chain, b.days / 365) : null));
  const curve = (name: string, color: number, get: (k: number) => number | null): CurveLine => ({ name, color: COMPARE_COLORS[color]!, points: table.flatMap((b, k) => { const v = get(k); return v === null ? [] : [{ years: b.days / 365, label: `${b.days}D`, value: v }]; }) });
  const error = daily.error ?? index.error;
  return (
    <div className="term-screen">
      <WindowTools>
        <Choice label="View" value={byLength ? "LENGTH" : ""} options={[["", "Over time"], ["LENGTH", "By length"]]} onPick={(v) => go(v === "LENGTH", span)} />
        <Choice label="Period" value={span} options={PERIODS} onPick={(v) => go(byLength, v)} />
      </WindowTools>
      {error && <div className="banner" role="alert">{error}</div>}
      <div className="term-scroll">
        {!data && !error && <p className="muted term-note">Loading…</p>}
        {!byLength && data && data.lines.length > 0 && <LinesChart id={`gv-chart-${i}`} title={`${coin}: volatility, percent a year`} lines={data.lines} zone={zone} precision={1} dates />}
        {byLength && table.length > 1 && <CurveChart id={`gv-cone-${i}`} title={`${coin}: volatility by length of time`} lines={[curve("Now", 0, (k) => table[k]!.now), ...(implied.some((v) => v !== null) ? [curve("Expected by options", 1, (k) => (implied[k] == null ? null : implied[k]! * 100))] : []),
          curve("Highest", 2, (k) => table[k]!.high), curve("Middle", 3, (k) => table[k]!.middle), curve("Lowest", 4, (k) => table[k]!.low)]} />}
        {table.length > 0 && (
          <table className="term-table" id={`gv-table-${i}`}>
            <thead><tr><th>Over the past</th><th>Now</th><th>Lowest</th><th title="On half of all days it was lower">Middle</th><th>Highest</th><th title="Share of the days in this period that were calmer than now">Calmer days</th>
              {listed && <><th title="For the same length of time from now on, strike at the price">Options expect</th><th title="In points. Above zero, options expect more movement than there was.">Difference</th></>}</tr></thead>
            <tbody>{table.map((b, k) => (
              <tr key={b.days} data-days={b.days}><th scope="row">{b.days} days</th><td><b>{b.now.toFixed(1)} %</b></td><td>{b.low.toFixed(1)} %</td><td>{b.middle.toFixed(1)} %</td><td>{b.high.toFixed(1)} %</td><td>{(b.rank * 100).toFixed(0)} %</td>
                {listed && <><td>{vol(implied[k])}</td><td>{implied[k] == null ? "–" : signed(implied[k]! * 100 - b.now, 1)}</td></>}</tr>
            ))}</tbody>
          </table>
        )}
        {data && !table.length && <p className="muted term-note">{coin} has not been listed long enough.</p>}
        {gap && <p className="term-note" id={`gv-gap-${i}`}>Options expected on average <b>{Math.abs(gap.average).toFixed(1)} points {gap.average >= 0 ? "more" : "less"}</b> movement than came in the 30 days after, and too much on {(gap.share * 100).toFixed(0)} % of {num(gap.days)} days. These 30-day windows overlap, so that is about {Math.max(1, Math.round(gap.days / 30))} separate cases.</p>}
        {data && <Foot i={i} credit={listed}>Measured on daily closing prices (Binance, UTC), without the day still running.{indexed ? " The line of the options is DVOL, Deribit's index of 30-day volatility." : listed ? " Deribit has no volatility index for this coin." : " No options are listed for this coin."}</Foot>}
      </div>
    </div>
  );
}
