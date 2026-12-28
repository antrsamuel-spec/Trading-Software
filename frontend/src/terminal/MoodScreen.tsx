/**
 * MOOD: how frightened or greedy the crypto market is said to be (alternative.me, D-154) and how many people read
 * about the market (Wikipedia, D-155).
 */
import { api, type AttentionRow, type FearRow } from "../api";
import { LinesChart } from "../components/LinesChart";
import { openCondition } from "../lab";
import { COMPARE_COLORS, palette } from "../theme";
import { useLoad, type ScreenProps } from "./parts";
import { before } from "./LiqScreen";
import { signed } from "./CotScreen";

const average = (v: number[]) => (v.length ? v.reduce((a, x) => a + x, 0) / v.length : 0);

/** One sentence about the index, with its source right next to the number (a condition of its licence). */
export function inMood(rows: FearRow[]): string {
  const last = rows[rows.length - 1];
  if (!last) return "No value.";
  const week = before(rows, 7), month = before(rows, 28), seen = rows.filter((r) => r.fear <= last.fear).length / rows.length;
  return `Fear & greed: ${last.fear} of 100 (source: alternative.me). 0 is extreme fear, 100 extreme greed. ${week ? `A week before: ${week.fear}. ` : ""}${month ? `Four weeks before: ${month.fear}. ` : ""}Since 2023 it was this low or lower on ${Math.round(seen * 100)}% of days.`;
}

/** Views per day: the last week against the last `days`, and the week's average for each day. */
export function attentionNow(rows: AttentionRow[], days = 90): { week: number; usual: number; above: number; smooth: { time: number; value: number }[] } | null {
  if (rows.length < days) return null;
  const views = rows.map((r) => r.views), week = average(views.slice(-7)), usual = average(views.slice(-days));
  const smooth = rows.slice(6).map((r, k) => ({ time: r.at, value: average(views.slice(k, k + 7)) }));
  return { week, usual, above: usual > 0 ? (week / usual - 1) * 100 : 0, smooth };
}

export function MoodScreen({ i, meta, symbol, zone, visible }: ScreenProps) {
  const fear = useLoad(visible ? () => api.fearGreed() : null, "money:fear", 3_600_000);
  const subjects = useLoad(visible ? () => api.attentionSubjects() : null, "money:subjects");
  const name = symbol?.symbol ?? "BTC", known = subjects.data?.names.includes(name) ?? false;
  const wiki = useLoad(visible && known ? () => api.attention(name) : null, `money:wiki:${name}`, 3_600_000);
  const rows = fear.data?.rows ?? [], now = attentionNow(wiki.data?.rows ?? []), traded = meta.symbols.some((s) => s.symbol === name && s.binance_symbol);
  const coin = traded ? name : "BTC";
  const test = (id: string, op: "gt" | "lt", value: number, params: Record<string, number | string> = {}, market = coin) => openCondition({
    section: { mode: "all", rules: [{ left: { kind: "indicator", id, output: "value", params }, op, right: { kind: "value", value } }] },
    hold: 5, selection: { symbol: market, interval: "1d", source: "binance", days: 1095 },
  });
  return (
    <div className="term-screen">
      <div className="term-scroll">
        {fear.error && <div className="banner" role="alert">{fear.error}</div>}
        {!fear.data && !fear.error && <p className="muted term-note">Loading the index…</p>}
        {rows.length > 0 && <>
          <p className="term-note" id={`mood-verdict-${i}`} data-fear={rows[rows.length - 1]!.fear}>{inMood(rows)}</p>
          <LinesChart id={`mood-fear-${i}`} title="Fear & greed index, 0 to 100 (source: alternative.me)" zone={zone} dates precision={0} level={50}
            lines={[{ name: "Fear & greed", color: COMPARE_COLORS[0]!, points: rows.map((r) => ({ time: r.at, value: r.fear })) }]} />
          <div className="term-tools" id={`mood-test-${i}`}><span className="muted">What did {coin} do afterwards?</span>
            <button type="button" className="btn ghost" data-test="fear" onClick={() => test("fear_greed", "lt", 20)}>Test “below 20”</button>
            <button type="button" className="btn ghost" data-test="greed" onClick={() => test("fear_greed", "gt", 80)}>Test “above 80”</button></div>
        </>}
        {subjects.data && !known && <p className="muted term-note" id={`mood-none-${i}`}>Wikipedia views are read for {subjects.data.names.join(", ")}; not for {name}.</p>}
        {wiki.error && <div className="banner" role="alert">{wiki.error}</div>}
        {known && !wiki.data && !wiki.error && <p className="muted term-note">Loading the page views…</p>}
        {now && wiki.data && <>
          <p className="term-note" id={`mood-views-${i}`} data-above={now.above}>The article about {name} on the English Wikipedia was opened {Math.round(now.week).toLocaleString("en-US")} times a day in the last week: {signed(now.above)}% against the last 90 days ({Math.round(now.usual).toLocaleString("en-US")} a day). Source: Wikimedia, article {wiki.data.articles[0]!.replaceAll("_", " ")}.</p>
          <LinesChart id={`mood-wiki-${i}`} title={`${name}: Wikipedia views a day, average of seven days`} zone={zone} dates precision={0} lines={[{ name: "Views", color: palette.accent, points: now.smooth }]} />
          {traded && <div className="term-tools" id={`mood-attention-test-${i}`}><span className="muted">When more people than usual read about it:</span>
            <button type="button" className="btn ghost" data-test="attention" onClick={() => test("wiki_attention", "gt", 50, { market: name, days: 90 }, name)}>Test “50% above its average”</button></div>}
        </>}
      </div>
    </div>
  );
}
