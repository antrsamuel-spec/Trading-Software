/** RGM: the state of the options as a whole: gamma at other prices, what today's trades change, volatility, the next expiries and the record (D-144). */
import { useMemo } from "react";

import { LinesChart } from "../components/LinesChart";
import { XYChart } from "../components/XYChart";
import { candles } from "../live/oneMarket";
import { atmFor, expiryLabel, hasOptions } from "../options/chain";
import { byStrike, curveOf, maxPain, openOf, sum, type Measure } from "../options/exposure";
import { dvolHours } from "../options/feed";
import { flipNear, within } from "../options/field";
import { DAY_MS, traded } from "../options/flow";
import { bookAt, books, HOUR, marks, recordedDays, type Mark } from "../options/record";
import { COMPARE_COLORS, palette } from "../theme";
import { Assumptions, away, big, KeepButton, MEASURE, RecordProblem, span, useExposure, useTrades } from "./exposureParts";
import { digits, Foot, NoOptions, num, signed, strikeText, vol, Waiting } from "./optionParts";
import { LiveState, side, useLoad, type ScreenProps } from "./parts";

const ROWS: Measure[] = ["gamma", "delta", "vanna", "charm", "theta"], NEAR = "90D";
const CELLS: Record<"calm" | "drive", Record<"steady" | "rising", [string, string]>> = {
  calm: { steady: ["Held", "Firms trade against every move and nobody pays more for protection. Usually described as small moves and prices that come back."], rising: ["Held, but tense", "Firms still trade against the moves, while options become more expensive: somebody prepares for something, often a known date."] },
  drive: { steady: ["Free", "Nothing holds the price, and nobody worries yet. A move can grow quickly once it starts."], rising: ["Feeding itself", "Firms trade in the same direction as the price while options become more expensive. Usually described as the state of the largest swings."] },
};
const Head = ({ id, children }: { id?: string; children: React.ReactNode }) => <h4 className="term-head" id={id}>{children}</h4>;

/**
 * What was written down about the past days: marks every five minutes, else levels worked out from the hourly books. Of those
 * the newest 170 are used, read day by day: a day is a large file.
 */
async function history(coin: string): Promise<Mark[]> {
  const now = Date.now(), list = await marks(coin, now - 30 * DAY_MS, now), have = new Set(list.map((m) => Math.floor(m.time / HOUR))), extra: Mark[] = [];
  for (const { day } of await recordedDays(coin)) {
    const from = Date.parse(`${day}T00:00:00Z`);
    if (extra.length >= 170 || from < now - 40 * DAY_MS) break;
    for (const b of (await books(coin, from, from + DAY_MS - 1)).reverse()) {
      if (extra.length >= 170 || have.has(Math.floor(b.time / HOUR))) continue;
      const open = within(b.options, NEAR, b.time);
      extra.push({ time: b.time, price: b.price, total: sum("gamma", open, b.price, b.time), flip: flipNear(open, b.price, b.time), call: null, put: null, vol: null, score: null, hedging: null });
    }
  }
  return [...list, ...extra].sort((a, b) => a.time - b.time);
}
/** Net gamma at the start of every recorded day, and how far the price then moved. */
async function daysAndRanges(coin: string, binance: string): Promise<{ day: string; total: number; range: number }[]> {
  const [days, bars] = await Promise.all([recordedDays(coin), candles(binance, "1d", 60)]), today = new Date().toISOString().slice(0, 10), bar = new Map(bars.map((c) => [new Date(c.time * 1000).toISOString().slice(0, 10), c]));
  const out = await Promise.all(days.filter((d) => d.day < today && bar.has(d.day)).slice(0, 45).map(async ({ day }) => { const from = Date.parse(`${day}T00:00:00Z`), first = (await books(coin, from, from + 8 * HOUR))[0], c = bar.get(day)!; return first ? [{ day, total: sum("gamma", within(first.options, NEAR, first.time), first.price, first.time), range: c.high / c.low - 1 }] : []; }));
  return out.flat().sort((a, b) => (a.day < b.day ? -1 : 1));
}

export function GammaRegime({ i, page, zone, visible, symbol }: ScreenProps) {
  const coin = page.symbol, ok = hasOptions(coin), on = visible && ok, market = symbol?.binance_symbol ?? undefined, { feed, chain, now, price } = useExposure(coin, on), trades = useTrades(coin, on), slow = Math.floor(now / 15_000), indexed = coin === "BTC" || coin === "ETH";
  const before = useLoad(on ? async () => { const t = Date.now() - DAY_MS, list = await books(coin, t - 4 * HOUR, t + 4 * HOUR); return bookAt(list, t) ?? list[0] ?? null; } : null, `rgm-before:${coin}`, 1_800_000).data;
  const index = useLoad(on && indexed ? () => dvolHours(coin as "BTC" | "ETH", 26) : null, `rgm-dvol:${coin}`, 600_000).data, past = useLoad(on ? () => history(coin) : null, `rgm-history:${coin}`, 300_000).data;
  const quarter = useLoad(on && market ? () => candles(market, "15m", 97) : null, `rgm-bars:${coin}`, 600_000).data, days = useLoad(on && market ? () => daysAndRanges(coin, market) : null, `rgm-days:${coin}`).data;
  const data = useMemo(() => {
    if (!chain) return null;
    const all = openOf(chain), list = within(all, NEAR, now), next = chain.expiries.find((e) => e.time > now && list.some((o) => o.expiry === e.time)), rest = list.filter((o) => o.expiry !== next?.time), pointsOf = (open: typeof list, at: number) => curveOf(open, price, at, 0.16, 81).map((p) => ({ x: p.price, y: p.total }));
    const gross = sum("gross", list, price, now);
    const expiries = chain.expiries.filter((e) => e.time > now).slice(0, 6).map((e) => {
      const own = all.filter((o) => o.expiry === e.time), rows = byStrike(own, "gamma", price, now), size = sum("gross", own, price, now), top = byStrike(own, "gross", price, now).reduce<{ strike: number; net: number } | null>((b, r) => (!b || r.net > b.net ? r : b), null);
      return { time: e.time, size, share: size / (sum("gross", all, price, now) || 1), net: rows.reduce((a, r) => a + r.net, 0), pain: maxPain(own), top: top && size > 0 ? { strike: top.strike, share: top.net / size, net: rows.find((r) => r.strike === top.strike)?.net ?? 0 } : null };
    });
    return { list, next, total: sum("gamma", list, price, now), without: sum("gamma", rest, price, now), gross, flip: flipNear(list, price, now), expiries,
      curve: [{ name: "Now", color: palette.accent, points: pointsOf(list, now) }, ...(before ? [{ name: "A day ago", color: palette.muted, points: pointsOf(within(before.options, NEAR, before.time), before.time) }] : []), ...(next ? [{ name: `After ${expiryLabel(next.time)}`, color: COMPARE_COLORS[0]!, points: pointsOf(rest, now), dashed: true }] : [])] };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [slow, coin, chain !== null, before]);
  // Seven thousand trades a day and six measures: often enough every 15 seconds.
  const day = useMemo(() => (trades.complete ? new Map(ROWS.map((m) => [m, traded(m, trades.trades, now - DAY_MS, price, now)])) : null), [slow, coin, trades.complete, chain !== null]); // eslint-disable-line react-hooks/exhaustive-deps
  const hourly = useMemo(() => { const p = past ?? []; return { total: [{ name: "Net gamma", color: palette.accent, points: p.map((m) => ({ time: Math.floor(m.time / 1000), value: m.total / 1e6 })) }], price: [{ name: "Price", color: palette.text, points: p.map((m) => ({ time: Math.floor(m.time / 1000), value: m.price })) }, { name: "Zero gamma", color: palette.accent, points: p.flatMap((m) => (m.flip === null ? [] : [{ time: Math.floor(m.time / 1000), value: m.flip }])) }] }; }, [past]);
  if (!ok) return <NoOptions i={i} coin={coin} />;
  if (!chain || !data) return <Waiting feed={feed} />;
  const d = digits(price), whole = d > 1 ? d : 0, calm = data.total >= 0, iv = atmFor(chain, 30 / 365), marked = past?.filter((m) => m.vol !== null && m.time < now - 20 * HOUR && m.time > now - 28 * HOUR)[0]?.vol ?? null;
  const change = index && index.length > 12 ? index[index.length - 1]!.value - index[Math.max(0, index.length - 25)]!.value : iv !== null && marked !== null ? (iv - marked) * 100 : null, rising = change !== null && change > 1;
  const returns = quarter && quarter.length > 50 ? quarter.slice(1).map((c, k) => Math.log(c.close / quarter[k]!.close)) : null, moved = returns ? Math.sqrt(returns.reduce((a, r) => a + r * r, 0) / returns.length * 35_040) : null;
  const first = data.expiries[0], top = first?.top ?? null, list: [boolean | null, string, string][] = first ? [
    [first.time - now < DAY_MS, "Less than a day is left", span(first.time - now)],
    [top !== null && top.share >= 0.25, "One strike has at least a quarter of its gamma", top ? `${strikeText(top.strike)}: ${(top.share * 100).toFixed(0)} %` : "–"],
    [top !== null && Math.abs(top.strike / price - 1) < 0.01, "The price is less than 1 % away from it", top ? away(top.strike, price) : "–"],
    [top !== null && top.net > 0, "Firms own the options there, so they calm the price", top ? `${big(top.net)} $` : "–"],
    [moved === null || iv === null ? null : moved < iv, "The price moved less in 24 hours than options expect", moved === null ? "–" : `${vol(moved)} against ${vol(iv)}`],
  ] : [], met = list.filter(([v]) => v).length;
  const calmDays = (days ?? []).filter((x) => x.total >= 0), driven = (days ?? []).filter((x) => x.total < 0), mean = (x: { range: number }[]) => (x.length ? `${(x.reduce((a, v) => a + v.range, 0) / x.length * 100).toFixed(1)} % on ${x.length} ${x.length === 1 ? "day" : "days"}` : "no day yet");
  return (
    <div className="term-screen">
      <div className="term-tools"><b className={calm ? "up" : "down"}>{calm ? "Firms calm the price" : "Firms drive the price"}</b><span className="muted">{change === null ? "volatility: no comparison yet" : `volatility ${rising ? "rises" : change < -1 ? "falls" : "is steady"} (${signed(change, 1)} points in a day)`}</span><KeepButton coin={coin} /><LiveState live={!feed.silent()} what="options from Deribit" /></div>
      {feed.error && <div className="banner" role="alert">{feed.error}</div>}
      <div className="term-scroll">
        <RecordProblem />
        <div className="rgm-top">
          <XYChart id={`rgm-curve-${i}`} title={`${coin}: net gamma if the price were somewhere else, ${MEASURE.gamma.unit}`} lines={data.curve} xText={(x) => num(x, whole)} yText={(y) => big(y)} marks={[{ x: price, name: "price" }, ...(data.flip ? [{ x: data.flip, name: "zero gamma" }] : [])]} zero />
          <table className="term-table states" id={`rgm-states-${i}`}>
            <thead><tr><th /><th>Volatility steady or falling</th><th>Volatility rising</th></tr></thead>
            <tbody>{(["calm", "drive"] as const).map((g) => <tr key={g}><th scope="row">{g === "calm" ? "Firms calm the price" : "Firms drive the price"}</th>{(["steady", "rising"] as const).map((v) => { const here = (g === "calm") === calm && change !== null && (v === "rising") === rising; return <td key={v} className={here ? "here" : ""} data-here={here || undefined}><b>{CELLS[g][v][0]}</b><span>{CELLS[g][v][1]}</span></td>; })}</tr>)}</tbody>
          </table>
        </div>
        <Head>What the firms have, and what the trades of the past 24 hours change</Head>
        <table className="term-table" id={`rgm-exposure-${i}`}>
          <thead><tr><th>Estimated</th><th>Open options</th><th title="The other side of every trade of the past 24 hours, as it stands now">Trades of 24 hours</th><th>In</th><th>Reading</th></tr></thead>
          <tbody>{ROWS.map((m) => {
            const open = sum(m, data.list, price, now), fresh = day?.get(m) ?? null, share = fresh === null || !open ? null : Math.abs(fresh / open);
            return <tr key={m} data-measure={m}><th scope="row" title={MEASURE[m].about}>{MEASURE[m].name}</th><td className={side(open)}>{big(open)}</td><td className={fresh === null ? "muted" : side(fresh)}>{fresh === null ? (trades.error ? "not loaded" : "loading…") : big(fresh)}</td><td className="muted">{MEASURE[m].unit}</td><td>{open >= 0 ? MEASURE[m].plus : MEASURE[m].minus}{share === null ? "" : share < 0.05 ? ", hardly changed" : (fresh! >= 0) === (open >= 0) ? ", and the trades add to it" : ", but the trades work against it"}</td></tr>;
          })}</tbody>
        </table>
        <Head>The next expiries</Head>
        <table className="term-table" id={`rgm-expiries-${i}`}>
          <thead><tr><th>Expiry</th><th>Time left</th><th title="Share of the gamma of all open options, without the guess about who holds what">Share of all gamma</th><th title="Dollars per 1 % move that disappear with it">Net gamma that ends</th><th title="The strike with the most gamma of this expiry">Largest strike</th><th title="Its share of the gamma of this expiry">Its share</th><th title="The price at which these options together pay out least">Max pain</th><th>From the price</th></tr></thead>
          <tbody>{data.expiries.map((e) => <tr key={e.time}><th scope="row">{expiryLabel(e.time)}</th><td>{span(e.time - now)}</td><td>{(e.share * 100).toFixed(1)} %</td><td className={side(e.net)}>{big(e.net)}</td><td>{e.top ? strikeText(e.top.strike) : "–"}</td><td>{e.top ? `${(e.top.share * 100).toFixed(0)} %` : "–"}</td><td>{e.pain === null ? "–" : strikeText(e.pain)}</td><td>{e.pain === null ? "–" : away(e.pain, price)}</td></tr>)}</tbody>
        </table>
        {data.next && <p className="term-note">When the options of {expiryLabel(data.next.time)} end, net gamma would go from <b>{big(data.total)}</b> to <b>{big(data.without)}</b> $ per 1 % move, if nothing else changed.</p>}
        {list.length > 0 && <>
          <Head>Could the price be held at a strike until the next expiry? {met} of 5 conditions are met</Head>
          <ul className="checks" id={`rgm-checks-${i}`}>{list.map(([v, name, what]) => <li key={name} data-met={v === null ? "unknown" : v}><i aria-hidden="true">{v === null ? "?" : v ? "✓" : "–"}</i><span>{name}</span><b>{what}</b></li>)}</ul>
        </>}
        <Head id={`rgm-record-${i}`}>What was written down</Head>
        {hourly.total[0]!.points.length > 2 ? <div className="flow-charts"><LinesChart id={`rgm-history-${i}`} title={`Net gamma, million ${MEASURE.gamma.unit}`} lines={hourly.total} zone={zone} precision={1} level={0} /><LinesChart id={`rgm-levels-${i}`} title="Price and zero gamma" lines={hourly.price} zone={zone} precision={whole} /></div>
          : <p className="muted term-note">Nothing yet. The app writes the levels down every five minutes while a page with options is open, or on every page after you press Keep recording.</p>}
        {days && days.length >= 5 ? <><XYChart id={`rgm-days-${i}`} title="Every recorded day: net gamma at its start, and from its low to its high" lines={[{ name: "Days", color: palette.accent, dots: true, points: days.map((x) => ({ x: x.total, y: x.range * 100, name: x.day })) }]} xText={(x) => big(x)} yText={(y) => `${y.toFixed(1)} %`} />
          <p className="term-note">Low to high on average: {mean(calmDays)} that began with calming gamma, {mean(driven)} that began with driving gamma.{days.length < 60 ? ` ${days.length} days are far too few to conclude anything.` : ""}</p></>
          : days && <p className="muted term-note">After five recorded days this compares the gamma at the start of a day with how far the price moved. So far: {days.length}.</p>}
        <Foot i={i}><Assumptions coin={coin} />Options that end within 90 days, except in the table of expiries. The charts of the record leave out the time in which nothing was written down. The four states are how such markets are usually described, not a forecast. The five conditions are the ones that are named when people speak of a price being held at a strike; that all are met does not mean that it happens.</Foot>
      </div>
    </div>
  );
}
