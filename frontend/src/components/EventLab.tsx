/** "One condition" of the Research window (D-147): what followed every time a condition came true, against any other moment. */
import { useEffect, useRef, useState, useSyncExternalStore, type ReactNode } from "react";

import { ApiError, api, type DataSelection, type Meta } from "../api";
import { editable as asEditable, casesTable, conditionRule, lengthText, LEVELS, move, odds, side, toDefinition, type ConditionSeed, type EventCase, type EventPart, type EventsResponse, type Idea } from "../lab";
import type { Catalogue, Definition, Section, comboOptions } from "../builder";
import { MOST_LOCKED, lockOf, locked, sameRule, saveLocked, subscribeLocked, type LockedTest } from "../forward";
import { formatIso, percent, type Zone } from "../format";
import { HypotheticalNotice } from "../legal/Notices";
import { orderflowSelection, positioningSelection } from "../setup";
import { download, fileName, toCsv } from "../terminal/export";
import { COMPARE_COLORS, palette } from "../theme";
import { addRow, question, startQuestion, triedWith } from "../trials";
import { SectionEditor } from "./BuilderTab";
import { DataSelector, defaultSymbol } from "./DataSelector";
import { Step } from "./Forms";
import { PathChart, ShareChart, Whisker } from "./LabCharts";
import { FurtherMarkets, loadMarkets, NO_FURTHER, type Further } from "./LabMarkets";
import { LoadBar } from "./RankingBacktest";
import { LockedTests } from "./LockedTests";
import { TriedInput } from "./ResearchLog";

interface Props { meta: Meta; zone: Zone; catalogue: Catalogue; options: ReturnType<typeof comboOptions>; ideas: Idea[]; seed: ConditionSeed | null; onUseInBuilder: (definition: Definition) => void }
const SHOWN = 60;

/** Whole numbers of candles the way they are typed. */
export function parseHold(text: string): number {
  const v = Number(text);
  if (text.trim() === "" || !Number.isInteger(v) || v < 1 || v > 1000) throw new Error("Holding time: a whole number of candles from 1 to 1000.");
  return v;
}

export function EventLab({ meta, zone, catalogue, options, ideas, seed, onUseInBuilder }: Props) {
  const [selection, setSelection] = useState<DataSelection>({ symbol: defaultSymbol(meta), interval: "1h", source: meta.default_source, days: (meta.lookback_options["1h"] ?? []).includes(365) ? 365 : meta.default_lookback_days["1h"] ?? 180 });
  const [further, setFurther] = useState<Further>(NO_FURTHER), [section, setSection] = useState<Section | null>(null), [hold, setHold] = useState("12");
  const [direction, setDirection] = useState<"auto" | "up" | "down">("auto"), [compare, setCompare] = useState<"any" | "hour">("any"), [count, setCount] = useState<"every" | "first">("every"), [oos, setOos] = useState(0.3);
  const [out, setOut] = useState<EventsResponse | null>(null), [error, setError] = useState<string | null>(null), [busy, setBusy] = useState<{ text: string; share: number } | null>(null);
  const cancelled = useRef(false), [ran, setRan] = useState<{ selection: DataSelection; symbols: string[]; oos: number } | null>(null);
  useEffect(() => { if (!section && ideas.length) setSection(asEditable((ideas.find((i) => i.name === "RSI falls below 30") ?? ideas[0]!).section)); }, [ideas, section]);
  useEffect(() => {
    if (!seed) return;
    setSection(asEditable(seed.section)); setHold(String(seed.hold)); setOut(null); setError(null);
    if (seed.selection) setSelection(seed.selection);
    if (seed.further) setFurther(seed.further);
  }, [seed]);
  // Conditions on order flow or positioning exist for Bitcoin and Ether only.
  const used = (section?.rules ?? []).flatMap((r) => [r.left, r.right, r.right2]).flatMap((o) => (o?.kind === "indicator" ? [catalogue.indicators.find((i) => i.id === o.id)] : []));
  const orderflow = used.some((i) => i?.orderflow), positioning = used.some((i) => i?.alt);
  useEffect(() => { if (orderflow) setSelection((s) => orderflowSelection(meta, s)); else if (positioning) setSelection((s) => positioningSelection(meta, s)); }, [orderflow, positioning, meta]);
  const narrow = orderflow || positioning;

  const run = async () => {
    setError(null);
    cancelled.current = false;
    try {
      const h = parseHold(hold), others = narrow ? [] : await furtherList(), at = Date.now();
      if (!section?.rules.length) throw new Error("Add at least one rule to the condition.");
      if (others.length && !(await loadMarkets([selection.symbol, ...others], selection, (text, share) => setBusy({ text, share }), () => cancelled.current))) return;
      setBusy({ text: "Testing", share: 1 });
      const rule = conditionRule(section, h, [selection.symbol, ...others], selection.interval);
      const got = await api.events({ ...selection, symbols: others, section, hold: h, direction, compare, count, oos_fraction: oos, trials: triedWith(question(), [rule]) });
      if (cancelled.current) return;
      setOut(got);
      setRan({ selection, symbols: others, oos });
      addRow("condition", `${got.condition}, ${h} candles, ${got.markets.length > 3 ? `${got.markets.length} markets` : got.markets.join(", ")} ${got.interval}: ${LEVELS[got.verdict.level].label.toLowerCase()}`, [rule], at);
    } catch (e) {
      setError(e instanceof ApiError || e instanceof Error ? e.message : String(e));
    } finally { setBusy(null); }
  };
  const furtherList = () => further.markets(meta, selection.symbol);
  const hourly = selection.interval !== "1d", h = Number(hold), length = Number.isInteger(h) && h > 0 ? lengthText(h, selection.interval) : "";
  return (
    <>
      <Step n={1} title="Market and data" hint="The longer, the better: a year or more shows the condition in good and bad times." id="ev-step-market">
        <div className="param-row"><DataSelector meta={meta} value={selection} onChange={setSelection} idPrefix="ev" orderflow={orderflow} positioning={positioning} /></div>
        {!narrow && <FurtherMarkets id="ev" meta={meta} value={further} onChange={setFurther} />}
      </Step>
      <Step n={2} title="Condition" hint="The same rules as in the Builder. Start from a ready idea or write your own." id="ev-step-condition">
        <div className="param-row"><label>Start from
          <select id="ev-idea" value="" onChange={(e) => { const i = ideas.find((x) => x.id === e.target.value); if (i) setSection(asEditable(i.section)); }}>
            <option value="">Choose an idea…</option>
            {[...new Set(ideas.map((i) => i.group))].map((g) => <optgroup key={g} label={g}>{ideas.filter((i) => i.group === g).map((i) => <option key={i.id} value={i.id}>{i.name}</option>)}</optgroup>)}
          </select></label></div>
        {section && <SectionEditor id="ev-when" value={section} onChange={setSection} catalogue={catalogue} options={options} emptyText="No rule yet." />}
      </Step>
      <Step n={3} title="What to measure" hint="Choose the holding time before you look at results: it is part of the idea." id="ev-step-settings">
        <div className="param-row">
          <label title="Entry at the open of the next candle, exit at the open this many candles later">Holding time (candles)<input id="ev-hold" value={hold} size={5} inputMode="numeric" onChange={(e) => setHold(e.target.value)} />{length && <span className="muted small">{length}</span>}</label>
          <label title="Which way you expect the price to go">Direction
            <select id="ev-direction" value={direction} onChange={(e) => setDirection(e.target.value as typeof direction)}><option value="auto">The first part decides</option><option value="up">Up (buy)</option><option value="down">Down (sell short)</option></select></label>
          {hourly && <label title="At some hours the price moves more than at others. Compared with the same hour, only what the condition adds is left.">Compared with
            <select id="ev-compare" value={compare} onChange={(e) => setCompare(e.target.value as typeof compare)}><option value="any">any moment</option><option value="hour">the same time of day</option></select></label>}
          <label title="As a backtest does: one position at a time, and a new one if the condition is still true afterwards. Or only when it newly becomes true.">Count a case
            <select id="ev-count" value={count} onChange={(e) => setCount(e.target.value as typeof count)}><option value="every">whenever it is true and nothing is held</option><option value="first">only when it newly becomes true</option></select></label>
          <label>Unseen part<select id="ev-oos" value={oos} onChange={(e) => setOos(Number(e.target.value))}>{[0.2, 0.3, 0.4, 0.5].map((v) => <option key={v} value={v}>last {v * 100}%</option>)}</select></label>
          <label title="Every different rule raises the bar for the next one. Counted by the research log (Robustness window).">Rules tried so far<TriedInput id="ev-trials" /></label>
          <button type="button" id="ev-new-question" onClick={() => startQuestion("")} title="One question is one idea. The old one stays in the research log (Robustness window).">New question</button>
        </div>
      </Step>
      <Step n={4} title="Run" id="ev-step-run">
        <div className="param-row"><button id="ev-run" type="button" className="primary" disabled={!!busy || !section} onClick={() => void run()}>{busy ? "Testing…" : "What followed?"}</button></div>
        {busy && busy.share < 1 && <LoadBar id="ev-load" text={busy.text} share={busy.share} onCancel={() => { cancelled.current = true; setBusy(null); }} />}
        {error && <div id="ev-error" className="banner" role="alert">{error}</div>}
      </Step>
      <LockedTests meta={meta} zone={zone} />
      {out && <EventResults out={out} zone={zone} lock={ran && <LockButton key={out.condition + out.hold + out.direction} out={out} asked={ran} />} onUse={() => onUseInBuilder(toDefinition(catalogue, asEditable(out.section), out.condition, out.direction, out.hold))} />}
    </>
  );
}

/** Fixes the rule of this result: from now on only new candles count for it (D-156). */
function LockButton({ out, asked }: { out: EventsResponse; asked: { selection: DataSelection; symbols: string[]; oos: number } }) {
  const list = useSyncExternalStore(subscribeLocked, locked), [said, setSaid] = useState<string | null>(null);
  const draft: LockedTest = lockOf(out, asked, Date.now()), already = list.some((t) => sameRule(t, draft)), full = list.length >= MOST_LOCKED;
  const lock = () => setSaid(saveLocked([draft, ...locked()]) ? "Locked. It is in the list above: check it in a few days or weeks." : "The browser has no room to keep it.");
  return (
    <>
      <button id="ev-lock" type="button" disabled={already || full} onClick={lock} title="Fix this condition and its direction today, and see later what happened only after today">{already ? "Locked ✓" : "Lock this test"}</button>
      <span className="muted small" id="ev-lock-said" role="status">{said ?? (full && !already ? `At most ${MOST_LOCKED} locked tests: remove one first.` : "")}</span>
    </>
  );
}

const Tile = ({ label, value, hint, tone, id }: { label: string; value: string; hint: string; tone?: string; id?: string }) => <div className="metric" title={hint} id={id}><dt>{label}</dt><dd className={tone}>{value}</dd></div>;

export function EventResults({ out, zone, lock, onUse }: { out: EventsResponse; zone: Zone; lock?: ReactNode; onUse: () => void }) {
  const { main } = out, first = main.in_sample, rest = main.out_of_sample, all = main.all, way = out.direction === "up" ? "buying" : "selling short", many = out.markets.length > 1, level = LEVELS[out.verdict.level];
  const time = (n: number) => lengthText(n, out.interval), at = (iso: string) => formatIso(iso, zone), [every, setEvery] = useState(false);
  const cases = [...out.cases].reverse(), listed = every ? cases : cases.slice(0, SHOWN), reach = Math.max(1, ...out.groups.flatMap((g) => g.rows.filter((r) => r.count > 1).map((r) => Math.abs(r.diff_bps) + (r.range_bps ?? 0)))) / 1.15;
  const range = first.low_bps !== null && first.low_bps !== undefined && first.high_bps !== null && first.high_bps !== undefined ? `${move(first.low_bps)} to ${move(first.high_bps)}` : "too few days";
  const row = (name: string, p: EventPart) => <tr key={name}><th scope="row">{name}</th><td>{p.count}</td><td className={side(p.mean_bps)}>{move(p.mean_bps)}</td><td>{move(p.any_bps)}</td><td className={side(p.diff_bps)}>{move(p.diff_bps)}</td><td>{p.up_share === null ? "–" : percent(p.up_share * 100, 0)}</td><td>{p.any_up_share === null ? "–" : percent(p.any_up_share * 100, 0)}</td><td>{p.z === null ? "–" : p.z.toFixed(2)}</td><td>{odds(p.p)}</td><td className={side(p.net_bps)}>{move(p.net_bps)}</td></tr>;
  const save = () => download(fileName(["cases", ...out.markets.slice(0, 3), out.interval], new Date(), "csv"), new Blob([toCsv([casesTable(out)], [`Condition: ${out.condition}`, `Held for ${out.hold} candles of ${out.interval}. Past prices, not a promise.`])], { type: "text/csv" }));
  return (
    <section id="ev-results" className="results">
      <h3 className="results-title">When {out.condition}: {many ? `${out.markets.length} markets` : out.markets[0]}, {time(out.hold)} later</h3>
      <HypotheticalNotice />
      <div id="ev-verdict" className={level.className} data-level={out.verdict.level}><b>{level.label}.</b> {out.verdict.text}</div>
      {out.warnings.length > 0 && <ul className="warnings">{out.warnings.map((w) => <li key={w}>{w}</li>)}</ul>}
      <dl id="ev-metrics" className="metrics">
        <Tile label="Cases" value={String(all.count)} hint={`${first.count} in the first part, ${rest.count} in the unseen part`} />
        <Tile label="Cases per year" value={out.per_year.toFixed(out.per_year < 20 ? 1 : 0)} hint="One position at a time" />
        <Tile label="After a case" value={move(first.mean_bps)} tone={side(first.mean_bps)} hint={`Average move over ${time(out.hold)}, first part, before costs`} />
        <Tile label={out.compare === "hour" ? "After the same hour" : "After any moment"} value={move(first.any_bps)} hint="Average move of all candles of the first part over the same time" />
        <Tile label="Difference" value={move(first.diff_bps)} tone={side(first.diff_bps)} hint={`With so many cases it can lie anywhere from ${range} (95 of 100 times)`} />
        <Tile label="Chance does this in" value={odds(first.p)} hint={`Share of ${out.chance?.positions.toLocaleString("en-US") ?? "all"} other positions of the same pattern with a difference at least as large`} id="ev-odds" />
        <Tile label="Difference, unseen part" value={move(rest.diff_bps)} tone={side(rest.diff_bps)} hint={`${rest.count} cases since ${at(out.window.split)}`} />
        <Tile label="Left after costs, unseen" value={move(rest.net_bps)} tone={side(rest.net_bps)} hint={`Average result of ${way}, after ${move(out.cost_bps).slice(1)} for fee and slippage of both orders${rest.funding_bps ? ` and ${move(rest.funding_bps)} of funding` : ""}`} />
      </dl>
      <p className="small" id="ev-now">{out.now.some((n) => n.on)
        ? <><b>True right now</b> in {out.now.filter((n) => n.on).map((n) => `${n.market}${n.since ? ` (since the candle of ${at(n.since)})` : ""}`).join(", ")}.</>
        : <>Not true at the newest complete candle ({at(out.now[0]!.at)}).</>}
        {out.running.length > 0 && <> {out.running.length === 1 ? "One case has" : `${out.running.length} cases have`} not ended yet: {out.running.slice(-5).map((r) => `${many ? `${r.market} ` : ""}since ${at(r.time)}`).join(", ")}.</>}
        {!many && <> The condition was true on {percent(out.now[0]!.share * 100, 1)} of all candles.</>}</p>

      <PathChart id="ev-path" title={`Average way of the price, ${time(out.hold)} held; across: candles from the entry`} path={out.path} hold={out.hold} when={time} />
      <div className="lab-pair">
        {out.chance && <ShareChart id="ev-chance" title="What chance does with the same pattern of cases" edges={out.chance.edges} shares={out.chance.shares} name="Other positions" color={palette.muted} mark={{ value: out.chance.real, name: "your cases" }}
          say={(s) => `${(s * 100).toFixed(1)}% of the positions`} />}
        {out.outcomes && <ShareChart id="ev-outcomes" title="How large the moves after it were" edges={out.outcomes.edges} shares={out.outcomes.cases} name="After a case" color={COMPARE_COLORS[0]!} other={out.outcomes.any} otherName="Any moment" say={(s) => `${(s * 100).toFixed(1)}% of the cases`} />}
      </div>

      <h4>First part, unseen part, all of it</h4>
      <div className="table-wrap"><table id="ev-parts">
        <thead><tr><th>Stretch</th><th>Cases</th><th>After a case</th><th>Any moment</th><th>Difference</th><th title="How often the price stood higher afterwards">Higher</th><th>Any moment</th><th title="Difference in standard deviations of what chance gives">z</th><th>Chance does it in</th><th title={`Average result of ${way} after costs and funding`}>Left after costs</th></tr></thead>
        <tbody>{row(`First part, to ${at(out.window.split)}`, first)}{row("Unseen part", rest)}{row("All", all)}</tbody></table></div>
      <p className="muted small">After {out.trials} different {out.trials === 1 ? "rule" : "rules"} tried, the first part needs |z| ≥ {out.required_z.toFixed(2)}.
        {out.power.detectable_bps !== null && <> With this many cases only a difference of about {move(out.power.detectable_bps).slice(1)} or more would usually show.</>}
        {out.power.cases_for_cost !== null && out.power.cases_for_cost > first.count && <> To see one as small as the costs you would need about {Math.round(out.power.cases_for_cost).toLocaleString("en-US")} cases{out.power.years_for_cost ? `, that is ${out.power.years_for_cost.toFixed(out.power.years_for_cost < 10 ? 1 : 0)} years like this one` : ""}.</>}
        {out.outliers.net_bps !== null && <> Without the best {out.outliers.dropped === 1 ? "case" : `${out.outliers.dropped} cases`} the average after costs is {move(out.outliers.net_bps)} instead of {move(out.outliers.net_all_bps)}.</>}</p>

      <h4>Other holding times</h4>
      <div className="table-wrap"><table id="ev-holds">
        <thead><tr><th>Held for</th><th>Cases</th><th>Difference</th><th>z</th><th>Chance does it in</th><th>Unseen cases</th><th>Difference, unseen</th><th>Left after costs, unseen</th></tr></thead>
        <tbody>{out.holds.map((r) => <tr key={r.hold} className={r.hold === out.hold ? "selected" : ""}><th scope="row">{r.hold} ({time(r.hold)})</th><td>{r.in_sample.count}</td><td className={side(r.in_sample.diff_bps)}>{move(r.in_sample.diff_bps)}</td><td>{r.in_sample.z === null ? "–" : r.in_sample.z.toFixed(2)}</td><td>{odds(r.in_sample.p)}</td><td>{r.out_of_sample.count}</td><td className={side(r.out_of_sample.diff_bps)}>{move(r.out_of_sample.diff_bps)}</td><td className={side(r.out_of_sample.net_bps)}>{move(r.out_of_sample.net_bps)}</td></tr>)}</tbody></table></div>
      <p className="muted small">Your holding time is the test; the others only show whether the effect has a sensible shape. Picking the best row afterwards is another rule tried.</p>

      {out.groups.length > 0 && <><h4>Where did it work?</h4>
        <div className="lab-groups" id="ev-groups">{out.groups.map((g) => (
          <table key={g.name} data-group={g.name}><thead><tr><th>{g.name}</th><th>Cases</th><th>Difference</th><th aria-label="Range" /><th title={`Share of the cases in which ${way} was right, before costs`}>Right</th></tr></thead>
            <tbody>{g.rows.map((r) => <tr key={r.label} className={r.count < 10 ? "faint" : ""}><th scope="row">{r.label}</th><td>{r.count}</td><td className={r.range_bps !== null && Math.abs(r.diff_bps) > r.range_bps ? side(r.diff_bps) : ""}>{move(r.diff_bps)}</td>
              <td title={r.range_bps === null ? "One case has no range" : `${move(r.diff_bps - r.range_bps)} to ${move(r.diff_bps + r.range_bps)}`}><Whisker value={r.diff_bps} range={r.range_bps} reach={reach} /></td><td>{percent(r.won_share * 100, 0)}</td></tr>)}</tbody></table>))}</div>
        <p className="muted small">The line is the range in which the true average may lie; only where it does not touch the middle is the number coloured. With many groups one of them always looks good.</p></>}

      {out.excursions && <><h4>On the way: how far it ran for and against {way}</h4>
        <div className="lab-pair">
          <div className="table-wrap"><table id="ev-excursions"><thead><tr><th>While held</th><th>1 of 10</th><th>1 of 4</th><th>Middle</th><th>3 of 4</th><th>9 of 10</th></tr></thead>
            <tbody>{([["Best moment", out.excursions.best, false], ["Worst moment", out.excursions.worst, true], ["Worst moment of the winners", out.excursions.winners_worst, true], ["Best moment of the losers", out.excursions.losers_best, false]] as const).map(([name, q, down]) => q && (
              <tr key={name}><th scope="row">{name}</th>{(down ? [q.q90, q.q75, q.q50, q.q25, q.q10] : [q.q10, q.q25, q.q50, q.q75, q.q90]).map((v, k) => <td key={k}>{move(v)}</td>)}</tr>))}</tbody></table></div>
          <div className="table-wrap"><table id="ev-stops"><thead><tr><th>With a stop at</th><th>It is hit</th><th>Left after costs</th></tr></thead>
            <tbody><tr><th scope="row">no stop</th><td>–</td><td className={side(out.outliers.net_all_bps)}>{move(out.outliers.net_all_bps)}</td></tr>{out.excursions.stops.map((s) => <tr key={s.stop_bps}><th scope="row">{move(-s.stop_bps)}</th><td>{percent(s.hit_share * 100, 0)}</td><td className={side(s.net_bps)}>{move(s.net_bps)}</td></tr>)}</tbody></table></div>
        </div>
        <p className="muted small">Read &quot;9 of 10&quot; as: nine of ten cases stayed within this. Average over all cases, first and unseen part together. An estimate: the stop fills exactly at its price.</p></>}

      <h4>Every case</h4>
      <div className="param-row">
        <button id="ev-use" type="button" onClick={onUse}>Use in a strategy →</button>
        {lock}
        <button id="ev-save" type="button" onClick={save}>Save the cases as a file</button>
        <span className="muted small">{out.cases_total > out.cases.length ? `The newest ${out.cases.length} of ${out.cases_total} cases.` : `${out.cases_total} cases.`} The Builder draft makes the same trades.</span>
      </div>
      <div className="table-wrap" style={{ maxHeight: 420 }}><table id="ev-cases">
        <thead><tr>{many && <th>Market</th>}<th>Entry</th><th>Price</th><th>Move</th><th title={`Result of ${way} after costs and funding`}>Result</th><th>Best moment</th><th>Worst moment</th><th>Part</th></tr></thead>
        <tbody>{listed.map((c: EventCase) => <tr key={`${c.market}${c.time}`}>{many && <th scope="row">{c.market}</th>}<td>{at(c.time)}</td><td>{c.price.toLocaleString("en-US", { maximumSignificantDigits: 7 })}</td><td className={side(c.move_bps)}>{move(c.move_bps)}</td><td className={side(c.net_bps)}>{move(c.net_bps)}</td><td>{move(c.best_bps)}</td><td>{move(c.worst_bps)}</td><td>{c.unseen ? "unseen" : "first"}</td></tr>)}</tbody></table></div>
      {cases.length > SHOWN && !every && <button type="button" className="btn ghost" id="ev-more" onClick={() => setEvery(true)}>Show all {cases.length}</button>}
    </section>
  );
}
