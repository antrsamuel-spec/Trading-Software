/** GXF: the price with the strength of every strike behind it, over time, as a chart, a landscape and a replay. GRK: what firms would do at other prices and later (D-144). */
import { useEffect, useMemo, useState } from "react";

import { FieldChart, type FieldLine } from "../components/FieldChart";
import { LinesChart } from "../components/LinesChart";
import { SurfaceChart, type Mark } from "../components/SurfaceChart";
import { formatClock, formatFull, formatTick } from "../format";
import { useGradual } from "../gradual";
import { candles as loadCandles } from "../live/oneMarket";
import { priceBoard } from "../live/prices";
import { expectedMove, hasOptions } from "../options/chain";
import { effect, MEASURES, openOf, type Measure } from "../options/exposure";
import { fieldSteps, JUMP, mapSteps, within, zeroIn, type Moment } from "../options/field";
import { bookAt, books, DAY, HOUR, openNear, recordedDays } from "../options/record";
import { palette, useThemeVersion } from "../theme";
import { WindowTools } from "../components/WindowTools";
import type { Candle } from "./compare";
import { Assumptions, away, big, KeepButton, MEASURE, MEASURE_CHOICES, measureIn, RecordProblem, useExposure } from "./exposureParts";
import { between } from "./GammaScreens";
import { Choice, digits, Foot, NoOptions, num, strikeText, Waiting } from "./optionParts";
import { LiveState, side, useLoad, usePrices, type ScreenProps } from "./parts";
import { setPage } from "./store";

const wordsOf = (arg: string): string[] => arg.trim().toUpperCase().split(/\s+/);
const PERIODS: Record<string, { name: string; interval: string; step: number; columns: number }> = {
  "": { name: "24 hours", interval: "5m", step: 300, columns: 288 }, "72H": { name: "3 days", interval: "15m", step: 900, columns: 288 }, "7D": { name: "7 days", interval: "1h", step: 3600, columns: 168 }, DAY: { name: "a recorded day", interval: "5m", step: 300, columns: 288 },
};
const EXPIRIES: [string, string][] = [["NEXT", "the next expiry"], ["W", "7 days"], ["M", "30 days"], ["", "90 days"], ["ALL", "any time"]];
const SPAN: Record<string, string> = { NEXT: "NEXT", W: "7D", M: "30D", "": "90D", ALL: "ALL" };
const measureWord = (m: Measure): string => (m === "gamma" ? "" : MEASURE[m].name.toUpperCase());
/** Names for the columns of a landscape: only where a full hour (or two, three, six, twelve) or a new day begins. */
const labels = (times: readonly number[], zone: ScreenProps["zone"]): string[] => {
  const all = times[times.length - 1]! - times[0]!, every = [3600, 7200, 10_800, 21_600, 43_200, 86_400].find((s) => all / s <= 14) ?? 86_400;
  return times.map((t, k) => { const at = Math.floor(t / every) * every; if (k === 0 || Math.floor(times[k - 1]! / every) * every === at) return ""; const clock = formatClock(at, zone, false); return every === 86_400 || clock === "00:00" ? formatTick(at, 2, zone) : clock; });
};

// ---- GXF -------------------------------------------------------------------------------------------

export function GammaField({ i, page, zone, visible, symbol }: ScreenProps) {
  const coin = page.symbol, ok = hasOptions(coin), market = symbol?.binance_symbol ?? undefined, words = wordsOf(page.arg), m = measureIn(words), solid = words.includes("3D"), day = words.find((w) => /^\d{4}-\d{2}-\d{2}$/.test(w)) ?? null;
  const period = day ? "DAY" : ["72H", "7D"].find((p) => words.includes(p)) ?? "", span = EXPIRIES.find(([id]) => id && words.includes(id))?.[0] ?? "", p = PERIODS[period]!, live = !day, from = day ? Date.parse(`${day}T00:00:00Z`) : null, theme = useThemeVersion();
  const { feed, chain, now, price } = useExposure(coin, visible && ok && live), key = `${coin}:${period}:${day ?? ""}`;
  const bars = useLoad(visible && ok && market ? () => loadCandles(market, p.interval, p.columns, from ?? undefined) : null, `gxf-bars:${key}`, live ? 60_000 : 0);
  const kept = useLoad(visible && ok ? () => { const end = from === null ? Date.now() : from + DAY; return books(coin, (from ?? end - p.columns * p.step * 1000) - 3 * HOUR, end); } : null, `gxf-books:${key}`, live ? 300_000 : 0);
  const days = useLoad(visible && ok ? () => recordedDays(coin) : null, `gxf-days:${coin}`, 900_000);
  usePrices(`gxf${i}`, visible && ok && live && market ? [market] : [], visible && ok && live);
  const [cursor, setCursor] = useState<number | null>(null), [playing, setPlaying] = useState(false);
  useEffect(() => { setCursor(null); setPlaying(false); }, [key]);
  const ready = Boolean(bars.data?.length) && kept.ready && (!live || chain !== null);
  // The chain changes all the time; the field follows once a minute.
  const data = useGradual(`${key}:${m}:${span}:${ready}`, [bars.data, kept.data, Math.floor(now / 60_000)], function* () {
    if (!bars.data?.length || !ready) return null;
    // Without a gap: a missing candle would move everything after it.
    const bar = new Map(bars.data.map((c) => [c.time, c])), first = bars.data[0]!.time, count = Math.round((bars.data[bars.data.length - 1]!.time - first) / p.step) + 1, times: number[] = [], moments: Moment[] = [];
    const closes: number[] = [];
    for (let k = 0, close = bars.data[0]!.open; k < count; k++) { const t = first + k * p.step; close = bar.get(t)?.close ?? close; times.push(t + p.step / 2); closes.push(close); }
    const today = live && chain ? openOf(chain) : null, list = kept.data ?? [], closeAt = (ms: number) => closes[Math.max(0, Math.min(count - 1, Math.round((ms / 1000 - first) / p.step) - 1))]!;
    // The futures behind the options trade a little above or below the perpetual of the chart: that distance is kept.
    const basis = new Map(list.map((b) => [b, b.price / closeAt(b.time)])), basisNow = today ? price / closes[count - 1]! : 1;
    for (let k = 0; k < count; k++) { const time = Math.min(Date.now(), (first + (k + 1) * p.step) * 1000), b = bookAt(list, time); moments.push({ time, price: closes[k]! * (b ? basis.get(b)! : basisNow) }); }
    const open = (t: number) => bookAt(list, t)?.options ?? (today && openNear(list, t, { time: Date.now(), options: today }));
    const recorded = moments.filter((x) => bookAt(list, x.time)).length, field = yield* fieldSteps(m, moments, (t) => { const all = open(t); return all && within(all, SPAN[span]!, t); });
    const low = Math.min(...bars.data.map((c) => c.low)), high = Math.max(...bars.data.map((c) => c.high)), room = Math.max((high - low) * 0.35, high * 0.022), range = [low - room, high + room] as const;
    return { times, moments, closes, field, recorded, range, open };
  });
  const quote = live && market ? priceBoard().quotes.get(market)?.price ?? null : null;
  // The last candle moves with every trade.
  const drawn = useMemo((): Candle[] => {
    const list = bars.data ?? [], last = list[list.length - 1];
    if (quote === null || !last) return list;
    return [...list.slice(0, -1), { ...last, close: quote, high: Math.max(last.high, quote), low: Math.min(last.low, quote) }];
  }, [bars.data, quote]);
  const n = data?.times.length ?? 0, at = Math.min(n - 1, cursor ?? n - 1);
  useEffect(() => {
    if (!playing || !n) return;
    const t = window.setInterval(() => setCursor((c) => (c === null || c >= n - 1 ? null : c + 1)), 70);
    return () => window.clearInterval(t);
  }, [playing, n]);
  useEffect(() => { if (playing && cursor === null) setPlaying(false); }, [playing, cursor]);
  const lines = useMemo((): FieldLine[] => {
    if (!data) return [];
    const { field: f, times } = data, of = (v: readonly (number | null)[]) => times.map((time, k) => ({ time, value: v[k]! }));
    const wall = (rank: number, calls: boolean): FieldLine => ({ name: calls ? "Call wall" : "Put wall", color: calls ? palette.up : palette.down, points: of((calls ? f.calls : f.puts)[rank]!), steps: true, thin: rank > 0 });
    return [wall(2, true), wall(2, false), wall(1, true), wall(1, false), wall(0, true), wall(0, false), { name: "Zero gamma", color: palette.accent, points: of(f.flip), dashed: true, jump: JUMP }];
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [data, theme]);
  const total = useMemo(() => (data ? [{ name: "Net gamma", color: palette.accent, points: data.times.slice(0, at + 1).flatMap((time, k) => (data.field.total[k] == null ? [] : [{ time, value: data.field.total[k]! / 1e6 }])) }] : []), [data, at, theme]);
  // The landscape: at most 72 moments wide.
  const land = useMemo(() => {
    if (!data || !solid) return null;
    const { field: f, times, range } = data, every = Math.ceil((at + 1) / 72), pick = times.map((_, k) => k).filter((k) => k <= at && (at - k) % every === 0), rows = f.strikes.map((s, r) => ({ s, r })).filter(({ s }) => s >= range[0] * 0.985 && s <= range[1] * 1.015), strikes = rows.map((x) => x.s), row = (v: number) => between(strikes, v);
    const line = (name: string, color: string, v: number | null | undefined): Mark[] => (v == null || v < strikes[0]! || v > strikes[strikes.length - 1]! ? [] : [{ row: row(v), name, color }]);
    return { values: rows.map(({ r }) => pick.map((k) => (f.total[k] === null ? null : f.values[r]![k]!))), strikes, columns: labels(pick.map((k) => times[k]!), zone),
      path: { name: "Price", color: palette.text, points: pick.map((k, column) => ({ row: row(data.closes[k]!), column })) }, marks: [...line("Call wall", palette.up, f.calls[0]![at]), ...line("Put wall", palette.down, f.puts[0]![at]), ...line("Zero gamma", palette.accent, f.flip[at])] };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [data, solid, at, zone, period, theme]);
  if (!ok) return <NoOptions i={i} coin={coin} />;
  const go = (next: { m?: Measure; period?: string; day?: string | null; span?: string; solid?: boolean }) => {
    const d = next.day !== undefined ? next.day : next.period !== undefined ? null : day, word = next.period ?? (day ? "" : period);
    setPage(i, { arg: [(next.solid ?? solid) && "3D", d ?? word, next.span ?? span, measureWord(next.m ?? m)].filter(Boolean).join(" ") });
  };
  const text = MEASURE[m], error = bars.error ?? kept.error ?? (live ? feed.error : null), shown = data?.closes[at] ?? 0, d = digits(shown || 1), whole = d > 1 ? d : 0, f = data?.field, listed = days.data ?? [];
  const tip = (r: number, c: number) => {
    const strike = f!.strikes[r]!, t = data!.moments[c]!, open = (data!.open(t.time) ?? []).filter((o) => o.strike === strike), all = within(open, SPAN[span]!, t.time);
    return <><span>Strike <b>{strikeText(strike)}</b>, price {num(data!.closes[c]!, d)}</span>{MEASURES.filter((k) => k === m || k !== "gross").map((k) => <span key={k}>{MEASURE[k].name} <b>{big(all.reduce((a, o) => a + effect(k, o, t.price, t.time), 0), k === "gross" ? "" : "+")}</b> <small>{MEASURE[k].unit}</small></span>)}</>;
  };
  const start = f?.total.findIndex((v) => v !== null) ?? -1, was = (v: number | null | undefined, to: number | null | undefined, show: (x: number) => string) => (v == null || to == null ? (to == null ? "–" : show(to)) : v === to ? show(to) : <>{show(v)} → {show(to)}</>);
  const seen = drawn.slice(0, at + 1), high = Math.max(...seen.map((c) => c.high)), low = Math.min(...seen.map((c) => c.low));
  return (
    <div className="term-screen">
      <WindowTools info={<>
        {live && <LiveState live={!feed.silent()} what="options from Deribit" />}
      </>}>
        <Choice label="View" value={solid ? "3D" : ""} options={[["", "Chart"], ["3D", "Landscape"]]} onPick={(v) => go({ solid: v === "3D" })} />
        <Choice label="Period" value={period} options={[["", "24 hours"], ["72H", "3 days"], ["7D", "7 days"]]} onPick={(v) => go({ period: v })} />
        {listed.length > 0 && <label title="Days on which the open options were written down">Day <select id={`gxf-day-${i}`} value={day ?? ""} onChange={(e) => go({ day: e.target.value || null })}><option value="">now</option>{listed.map((x) => <option key={x.day} value={x.day}>{x.day} · {x.hours} h</option>)}{day && !listed.some((x) => x.day === day) && <option value={day}>{day}</option>}</select></label>}
        <label title="Only options that end within this time">Expiries within <select value={span} onChange={(e) => go({ span: e.target.value })}>{EXPIRIES.map(([id, name]) => <option key={id} value={id}>{name}</option>)}</select></label>
        <Choice label="What is shown" value={m} options={MEASURE_CHOICES} onPick={(v) => go({ m: v as Measure })} />
        <KeepButton coin={coin} />
      </WindowTools>
      {error && <div className="banner" role="alert">{error}</div>}
      <div className="term-scroll">
        <RecordProblem />
        {!market && <p className="muted term-note">{coin} has no price chart here.</p>}
        {!data && !error && market && <p className="muted term-note">Loading the prices and the open options…</p>}
        {data && f && (
          <>
            {!solid && <FieldChart id={`gxf-${i}`} title={`${coin}: ${text.name.toLowerCase()} of every strike, ${text.unit}`} zone={zone} times={data.times} prices={f.strikes} values={f.values} peak={f.peak} scale={m === "gross" ? "one" : "two"} candles={drawn} lines={lines} range={data.range} priceText={(v) => num(v, d > 1 ? d : 0)} tip={tip} names={text.plus ? [text.plus, text.minus] : undefined} upTo={at} height={440} below={46} />}
            {solid && land && <SurfaceChart id={`gxf-land-${i}`} title={`${coin}: ${text.name.toLowerCase()} of every strike over time, ${text.unit}`} columns={land.columns} rows={land.strikes.map(strikeText)} depth={land.strikes} values={land.values} text={big} scale={m === "gross" ? "one" : "two"} smooth={5} cap={0.985} height={460} below={46} path={land.path} marks={land.marks} names={text.plus ? [text.plus, text.minus] : undefined} />}
            <div className="replay">
              <button type="button" className="btn ghost" id={`gxf-play-${i}`} aria-pressed={playing} onClick={() => { if (!playing && (cursor === null || cursor >= n - 1)) setCursor(0); setPlaying(!playing); }}>{playing ? "Pause" : "Replay"}</button>
              <input type="range" aria-label="Moment that is shown" min={0} max={n - 1} value={at} onChange={(e) => { setPlaying(false); const v = Number(e.target.value); setCursor(v >= n - 1 ? null : v); }} />
              <time>{formatFull(data.times[at]!, zone)}</time>
            </div>
            <div className="facts-box"><dl className="des-facts term-facts" id={`gxf-facts-${i}`}>
              <div><dt>Price</dt><dd>{num(shown, d)} <small className={side(shown - drawn[0]!.open)}>{away(shown, drawn[0]!.open)}</small></dd></div>
              <div><dt title="Lowest and highest price of the time shown">Range</dt><dd>{num(low, whole)} – {num(high, whole)} <small>{((high / low - 1) * 100).toFixed(1)} %</small></dd></div>
              <div><dt>Net gamma</dt><dd>{was(f.total[start], f.total[at], (v) => big(v))}</dd></div>
              <div><dt>Zero gamma</dt><dd>{was(f.flip[start], f.flip[at], (v) => num(v, whole))}</dd></div>
              <div><dt>Put wall</dt><dd>{was(f.puts[0]![start], f.puts[0]![at], strikeText)}</dd></div>
              <div><dt>Call wall</dt><dd>{was(f.calls[0]![start], f.calls[0]![at], strikeText)}</dd></div>
            </dl></div>
            {total[0]!.points.length > 1 && <LinesChart id={`gxf-total-${i}`} title={`Net gamma of all strikes, million ${MEASURE.gamma.unit}`} lines={total} zone={zone} precision={2} level={0} />}
          </>
        )}
        <Foot i={i}><Assumptions coin={coin} />{data && (data.recorded >= n ? "The open options of every hour come from the record. " : data.recorded ? `For ${Math.round(data.recorded / n * 100)} % of this time the open options come from the record, for the rest ${day ? "nothing is known" : "the nearest ones that are known are used with the price and the time of then, and what has ended since can be missing"}. ` : live ? "Nobody wrote down which options were open earlier, so those of now are used with the price and the time of then. What has ended since is missing. Press Keep recording, and from now on the app writes them down every hour while it is open. " : "")}
          Hollow candles rose, filled ones fell; they are the perpetual on Binance. Lines: the strikes with the most call and put gamma, thin for the second and third, and the price at which the state changes. {text.about}</Foot>
      </div>
    </div>
  );
}

// ---- GRK -------------------------------------------------------------------------------------------

const AHEAD: [string, string][] = [["", "Next expiry"], ["3D", "3 days"], ["7D", "7 days"]], REACH: [string, string][] = [["", "Usual"], ["10%", "± 10 %"], ["20%", "± 20 %"]];

/** GRK: past prices and the time ahead in one map: what the options of now would make firms do at every price. */
export function GreekMap({ i, page, zone, visible, symbol }: ScreenProps) {
  const coin = page.symbol, ok = hasOptions(coin), market = symbol?.binance_symbol ?? undefined, words = wordsOf(page.arg), m = measureIn(words), solid = words.includes("LAND"), ahead = AHEAD.find(([id]) => id && words.includes(id))?.[0] ?? "", reach = REACH.find(([id]) => id && words.includes(id))?.[0] ?? "", theme = useThemeVersion();
  const { feed, chain, now, price } = useExposure(coin, visible && ok), interval = ahead === "7D" ? "1h" : ahead === "3D" ? "30m" : "15m", step = { "1h": 3600, "30m": 1800, "15m": 900 }[interval]!;
  const bars = useLoad(visible && ok && market ? () => loadCandles(market, interval, ahead ? 48 : 40) : null, `grk-bars:${coin}:${interval}`, 60_000);
  const data = useGradual(`${coin}:${m}:${ahead}:${reach}:${chain !== null}`, [Math.floor(now / 60_000), bars.data], function* () {
    if (!chain) return null;
    const list = openOf(chain), start = Math.floor(Date.now() / 1000 / step) * step, past = bars.data ?? [], expiry = chain.expiries.find((e) => e.time > Date.now() + 3 * HOUR) ?? chain.expiries[0]!;
    const end = ahead ? start + parseInt(ahead) * 86_400 : expiry.time / 1000, first = past[0]?.time ?? start, count = Math.max(8, Math.round((end - first) / step)), times = Array.from({ length: count }, (_, k) => first + (k + 0.5) * step);
    const e = chain.expiries.find((x) => x.time / 1000 >= end) ?? expiry, usual = Math.max(0.02, Math.min(0.15, 2.4 * expectedMove(e))), share = reach ? parseInt(reach) / 100 : usual, mid = past[past.length - 1]?.close ?? price, basis = price / mid, low = Math.min(mid * (1 - share), ...past.map((c) => c.low * 0.997)), high = Math.max(mid * (1 + share), ...past.map((c) => c.high * 1.003));
    const prices = Array.from({ length: 57 }, (_, k) => low + (high - low) * k / 56), map = yield* mapSteps(m, list, times.map((t) => t * 1000), prices.map((p) => p * basis));
    const zero = times.map((time, k) => ({ time, value: zeroIn(map.values, prices, k, mid) }));
    return { times, prices, ...map, zero, start, past, end, mid, list };
  });
  const lines = useMemo((): FieldLine[] => (data ? [...(m === "gross" ? [] : [{ name: "Changes its sign", color: palette.accent, points: data.zero, dashed: true, jump: JUMP }]), { name: "Price now", color: palette.text, points: [{ time: data.start, value: data.mid }, { time: data.times[data.times.length - 1]!, value: data.mid }], dashed: true }] : []), [data, m, theme]);
  const land = useMemo(() => {
    if (!data || !solid) return null;
    const every = Math.max(1, Math.ceil(data.times.length / 72)), pick = data.times.map((_, k) => k).filter((k) => k % every === 0), row = (v: number) => between(data.prices, v), bar = new Map(data.past.map((c) => [c.time, c.close]));
    return { values: data.values.map((r) => pick.map((k) => r[k]!)), columns: labels(pick.map((k) => data.times[k]!), zone), rows: data.prices.map((p, r) => (r % 7 === 0 ? num(p, digits(p) > 1 ? digits(p) : 0) : "")),
      path: { name: "Price", color: palette.text, points: pick.flatMap((k, column) => { const v = bar.get(data.times[k]! - step / 2); return v === undefined ? [] : [{ row: row(v), column }]; }) }, marks: [{ row: row(data.mid), name: "Price now", color: palette.accent }, { column: between(pick.map((k) => data.times[k]!), data.start), name: "Now", color: palette.muted }] as Mark[] };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [data, solid, zone, theme]);
  if (!ok) return <NoOptions i={i} coin={coin} />;
  if (!data) return <Waiting feed={feed} />;
  const go = (next: { m?: Measure; ahead?: string; reach?: string; solid?: boolean }) => setPage(i, { arg: [(next.solid ?? solid) && "LAND", next.ahead ?? ahead, next.reach ?? reach, measureWord(next.m ?? m)].filter(Boolean).join(" ") });
  const text = MEASURE[m], d = digits(data.mid), nowColumn = Math.max(0, data.times.findIndex((t) => t >= data.start)), column = (r: number) => data.values[r]![nowColumn]!, near = data.prices.reduce((b, p, r) => (Math.abs(p - data.mid) < Math.abs(data.prices[b]! - data.mid) ? r : b), 0), last = Math.max(nowColumn, data.times.length - 1 - Math.round(3600 / step));
  const tip = (r: number, c: number) => <><span>{data.times[c]! < data.start ? "If the price had been" : "If the price is"} <b>{num(data.prices[r]!, d)}</b> ({away(data.prices[r]!, data.mid)})</span><span>{text.name} <b>{big(data.values[r]![c]!, m === "gross" ? "" : "+")}</b> <small>{text.unit}</small></span></>;
  return (
    <div className="term-screen">
      <WindowTools info={<>
        <LiveState live={!feed.silent()} what="options from Deribit" />
      </>}>
        <Choice label="View" value={solid ? "LAND" : ""} options={[["", "Map"], ["LAND", "Landscape"]]} onPick={(v) => go({ solid: v === "LAND" })} />
        <Choice label="How far ahead" value={ahead} options={AHEAD} onPick={(v) => go({ ahead: v })} />
        <Choice label="Range of prices" value={reach} options={REACH} onPick={(v) => go({ reach: v })} />
        <Choice label="What is shown" value={m} options={MEASURE_CHOICES} onPick={(v) => go({ m: v as Measure })} />
      </WindowTools>
      {(feed.error ?? bars.error) && <div className="banner" role="alert">{feed.error ?? bars.error}</div>}
      <div className="term-scroll">
        {!solid && <FieldChart id={`grk-${i}`} title={`${coin}: ${text.name.toLowerCase()} at every price and moment, ${text.unit}`} zone={zone} times={data.times} prices={data.prices} values={data.values} peak={data.peak} scale={m === "gross" ? "one" : "two"} solid candles={data.past} lines={lines} range={[data.prices[0]!, data.prices[56]!]} priceText={(v) => num(v, d > 1 ? d : 0)} tip={tip} names={text.plus ? [text.plus, text.minus] : undefined} mark={{ time: data.start, name: "now" }} height={470} />}
        {solid && land && <SurfaceChart id={`grk-land-${i}`} title={`${coin}: ${text.name.toLowerCase()} at every price and moment, ${text.unit}`} columns={land.columns} rows={land.rows} depth={data.prices} values={land.values} text={big} scale={m === "gross" ? "one" : "two"} cap={0.99} height={480} path={land.path} marks={land.marks} names={text.plus ? [text.plus, text.minus] : undefined} />}
        <table className="term-table" id={`grk-table-${i}`}>
          <thead><tr><th>If the price is</th><th>From now</th><th>Now</th><th title={formatFull(data.times[last]!, zone)}>An hour before the right edge</th></tr></thead>
          <tbody>{[...new Set([56, 49, 42, 35, near, 21, 14, 7, 0])].sort((a, b) => b - a).map((r) => <tr key={r} className={r === near ? "on" : ""}><th scope="row">{num(data.prices[r]!, d)}</th><td>{away(data.prices[r]!, data.mid)}</td><td className={side(column(r))}>{big(column(r))}</td><td className={side(data.values[r]![last]!)}>{big(data.values[r]![last]!)}</td></tr>)}</tbody>
        </table>
        <Foot i={i}><Assumptions coin={coin} />Left of "now" is the way the price took, right of it the time ahead. Every point of the map asks: if the price were there at that moment and nobody traded another option, what would the options of now make firms do? Volatility stays as it is. The candles are the perpetual on Binance. {text.about}</Foot>
      </div>
    </div>
  );
}
