/** The locked tests under "One condition" (D-156): check later what came after the day a rule was fixed. */
import { useState, useSyncExternalStore } from "react";

import { ApiError, api, type Meta } from "../api";
import { formatIso, percent, type Zone } from "../format";
import { move, side, lengthText } from "../lab";
import { ENOUGH, daysFor, forwardWords, locked, saveLocked, subscribeLocked, type LockedTest } from "../forward";
import { loadMarkets } from "./LabMarkets";
import { LoadBar } from "./RankingBacktest";

export function LockedTests({ meta, zone }: { meta: Meta; zone: Zone }) {
  const list = useSyncExternalStore(subscribeLocked, locked);
  const [busy, setBusy] = useState<{ id: string; text: string; share: number } | null>(null), [error, setError] = useState<{ id: string; text: string } | null>(null), [open, setOpen] = useState<string | null>(null);
  const [cases, setCases] = useState<Record<string, { market: string; time: string; price: number; move_bps: number; net_bps: number }[]>>({});
  if (!list.length) return null;
  const day = (ms: number) => formatIso(new Date(ms).toISOString(), zone).slice(0, 16);

  const check = async (t: LockedTest) => {
    setError(null);
    try {
      const reach = daysFor(meta.lookback_options[t.selection.interval] ?? [], t.selection.days, t.since, Date.now()), selection = { ...t.selection, days: reach.days };
      if (t.symbols.length) await loadMarkets([selection.symbol, ...t.symbols], selection, (text, share) => setBusy({ id: t.id, text, share }), () => false);
      setBusy({ id: t.id, text: "Checking", share: 1 });
      const got = await api.events({ ...selection, symbols: t.symbols, section: t.section, hold: t.hold, direction: t.direction, compare: t.compare, count: t.count, oos_fraction: t.oos, trials: t.trials, since: t.since });
      if (!got.forward) throw new Error("The answer did not say what came after the lock.");
      const { cases: found, ...forward } = got.forward;
      setCases((c) => ({ ...c, [t.id]: found }));
      setOpen(t.id);
      saveLocked(locked().map((x) => (x.id === t.id ? { ...x, checked: { at: Date.now(), forward } } : x)));
      if (reach.short) setError({ id: t.id, text: `Only the last ${reach.days} days can be loaded: cases between the lock and then are missing.` });
    } catch (e) {
      setError({ id: t.id, text: e instanceof ApiError || e instanceof Error ? e.message : String(e) });
    } finally { setBusy(null); }
  };

  return (
    <section id="ev-locked" className="results">
      <h3 className="results-title">Locked tests <span className="muted">{list.length}</span></h3>
      <p className="muted small">A locked rule cannot be changed. A check counts only cases decided after the day you locked it, against any moment of that same later time.</p>
      {list.map((t) => {
        const f = t.checked?.forward, words = f ? forwardWords(f, t.direction) : null, markets = [t.selection.symbol, ...t.symbols];
        return (
          <div key={t.id} className="locked-test" data-locked={t.id}>
            <p className="locked-rule"><b>When {t.condition}</b>: {markets.length > 3 ? `${markets.length} markets` : markets.join(", ")}, {t.selection.interval} candles, {t.direction === "up" ? "buying" : "selling short"} for {lengthText(t.hold, t.selection.interval)}</p>
            <p className="small muted">Locked {day(t.at)}. Then, over {t.found.cases} cases: difference {move(t.found.diff_bps)}, left after costs {move(t.found.net_bps)}.</p>
            {words && f && <>
              <div className={`verdict ${{ promising: "good", open: "warn", against: "bad", few: "" }[words.level]}`} data-level={words.level}><b>{words.title}.</b> {words.text}</div>
              <p className="small" data-forward={f.count}>Since the lock, checked {day(t.checked!.at)}: <b>{f.count}</b> {f.count === 1 ? "case" : "cases"}{f.running ? `, ${f.running} running` : ""}.
                {f.count > 0 && <> Difference to any moment <b className={side(f.diff_bps === null ? null : f.diff_bps * (t.direction === "up" ? 1 : -1))} title={t.direction === "up" ? "Above zero is your way" : "Below zero is your way: you sell"}>{move(f.diff_bps)}</b>{f.low_bps !== null && f.high_bps !== null && f.count >= ENOUGH ? ` (anywhere from ${move(f.low_bps)} to ${move(f.high_bps)})` : ""},
                  left after costs <b className={side(f.net_bps)}>{move(f.net_bps)}</b>, right way in {f.right_share === null ? "–" : percent(f.right_share * 100, 0)}.</>}</p>
            </>}
            {open === t.id && (cases[t.id]?.length ?? 0) > 0 && <div className="table-wrap" style={{ maxHeight: 220 }}><table>
              <thead><tr><th>Market</th><th>Entry</th><th>Price</th><th>Move</th><th>Result</th></tr></thead>
              <tbody>{[...cases[t.id]!].reverse().map((c) => <tr key={`${c.market}${c.time}`}><th scope="row">{c.market}</th><td>{formatIso(c.time, zone).slice(0, 16)}</td><td>{c.price.toLocaleString("en-US", { maximumSignificantDigits: 7 })}</td><td className={side(c.move_bps)}>{move(c.move_bps)}</td><td className={side(c.net_bps)}>{move(c.net_bps)}</td></tr>)}</tbody></table></div>}
            <div className="param-row">
              <button type="button" data-check={t.id} disabled={!!busy} onClick={() => void check(t)}>{busy?.id === t.id ? "Checking…" : "Check now"}</button>
              <button type="button" className="btn ghost" data-remove={t.id} disabled={!!busy} onClick={() => { if (window.confirm("Remove this locked test? The day it was locked is lost with it.")) saveLocked(locked().filter((x) => x.id !== t.id)); }}>Remove</button>
            </div>
            {busy?.id === t.id && busy.share < 1 && <LoadBar id="ev-locked-load" text={busy.text} share={busy.share} onCancel={() => setBusy(null)} />}
            {error?.id === t.id && <div className="banner" role="alert">{error.text}</div>}
          </div>
        );
      })}
    </section>
  );
}
