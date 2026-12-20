/** HIST (D-137): your own long history of open interest and funding, added to while the app is open and never overwritten. */
import { useEffect, useMemo, useRef, useState } from "react";

import { api, type KeptCoin } from "../api";
import { SeriesChart } from "../components/SeriesChart";
import { formatFull, utcDay } from "../format";
import { palette } from "../theme";
import { download, fileName } from "./export";
import { type ScreenProps, useLoad } from "./parts";
import { pickSymbol } from "./store";

const count = (n: number) => n.toLocaleString("en-US");
/** "2020-09-01 to 2026-12-20" */
export const spanText = (p: { from: string | null; to: string | null }): string => (p.from && p.to ? `${utcDay(p.from)} to ${utcDay(p.to)}` : "nothing yet");
export function gapText(c: KeptCoin): string {
  const n = c.oi.gaps;
  return n ? `${n} gap${n === 1 ? "" : "s"}, ${count(c.oi.gap_hours)} hour${c.oi.gap_hours === 1 ? "" : "s"}` : "none";
}

export function OwnHistory({ i, page, zone, visible }: ScreenProps) {
  const [coins, setCoins] = useState<KeptCoin[] | null>(null), [error, setError] = useState<string | null>(null), [drawn, setDrawn] = useState(0);
  const here = coins?.find((c) => c.symbol === page.symbol), key = here ? page.symbol : null, done = !!here?.complete;
  const take = (job: Promise<{ coins: KeptCoin[] }>) => job.then((r) => { setCoins(r.coins); setError(null); }, (e: unknown) => setError(e instanceof Error ? e.message : String(e)));
  useEffect(() => { if (visible) void take(api.history()); }, [visible, page.symbol]);

  // While this page is open its coin is loaded; otherwise the engine goes on slowly in the background.
  const steps = useRef(0);
  useEffect(() => {
    if (!visible || !key || done) return;
    let live = true;
    void (async () => {
      while (live) {
        const r = await api.historyStep(key).catch((e: unknown) => { if (live) setError(e instanceof Error ? e.message : String(e)); return null; });
        if (!live || !r) return;
        setCoins((old) => old?.map((c) => (c.symbol === r.coin.symbol ? r.coin : c)) ?? null);
        steps.current += 1;
        if (steps.current % 40 === 0 || r.coin.complete) setDrawn((n) => n + 1);
        if (r.coin.complete || r.status === "idle") return;
        await new Promise((ok) => setTimeout(ok, r.status === "error" ? 20_000 : 150));
      }
    })();
    return () => { live = false; };
  }, [visible, key, done]);

  const daily = useLoad(key ? () => api.historyDaily(key) : null, `own:${key}:${drawn}:${done}`, 900_000).data;
  const oi = useMemo(() => (daily?.oi ?? []).map((p) => ({ time: p.time, value: p.value === null ? null : p.value / 1e6 })), [daily]);
  const keep = () => { void navigator.storage?.persist?.().catch(() => false); void take(api.historyFollow(page.symbol)); };
  const drop = () => { if (window.confirm(`Delete your history of open interest for ${page.symbol}? What Binance no longer offers cannot be loaded again.`)) void take(api.historyUnfollow(page.symbol)); };
  const csv = (kind: "oi" | "funding") => void api.historyCsv(page.symbol, kind).then((t) => download(fileName([page.symbol, kind === "oi" ? "open-interest" : "funding"], new Date(), "csv"), new Blob([t], { type: "text/csv" })));
  const total = here ? here.oi.values / 24 + here.to_load_days : 1;
  return (
    <div className="term-screen">
      <div className="term-tools">
        {coins && !here && <button type="button" className="btn ghost" id={`hist-keep-${i}`} onClick={keep} title="Loads everything Binance still offers, then adds new values whenever the app is open">Keep the history of {page.symbol}</button>}
        {here && <>
          <span>Open interest <b>{spanText(here.oi)}</b></span><span>Funding <b>{spanText(here.funding)}</b></span>
          <button type="button" className="btn ghost" onClick={() => csv("oi")} title="Every hour, as a CSV file">Open interest as CSV</button>
          <button type="button" className="btn ghost" onClick={() => csv("funding")} title="Every payment, as a CSV file">Funding as CSV</button>
          <button type="button" className="btn ghost" id={`hist-drop-${i}`} onClick={drop}>Stop and delete</button></>}
      </div>
      {error && <div className="banner" role="alert">{error}</div>}
      {here && !here.complete && <p className="muted term-note" role="status" id={`hist-loading-${i}`}><progress value={1 - here.to_load_days / Math.max(1, total)} max={1} style={{ accentColor: palette.accent }} /> About {count(Math.round(here.to_load_days))} days left to load. You can use the app meanwhile; it goes on in the background.</p>}
      <div className="term-scroll">
        {coins && !here && <p className="muted term-note">Binance shows about 30 days of open interest. Older values are in public files that may disappear one day. Here you keep a copy: one value per hour, for the oldest coins since September 2020, and every funding payment. Once saved, a value is never changed.</p>}
        {oi.length > 1 && <SeriesChart id={`hist-oi-${page.symbol}`} title={`Open interest of ${page.symbol}, millions of dollars, once a day`} points={oi} color={palette.accent} zone="UTC" />}
        {(daily?.funding.length ?? 0) > 1 && <SeriesChart id={`hist-fund-${page.symbol}`} title="Funding of each day, as a yearly rate in percent" points={daily!.funding} color={palette.orange} zone="UTC" precision={1} />}
        {here && here.oi.gap_list.length > 0 && <p className="muted term-note">Newest gaps: {[...here.oi.gap_list].reverse().slice(0, 5).map((g) => `${g.hours} h after ${formatFull(Date.parse(g.from) / 1000, zone)}`).join("; ")}. Gaps are never filled with guessed values.</p>}
        {coins && coins.length > 0 && (
          <table className="term-table" id={`hist-list-${i}`}>
            <thead><tr><th>Kept</th><th>Open interest</th><th>Values</th><th>Gaps</th><th title="Values for which Binance later showed another number. Yours stay as first seen.">Changed by the source</th><th>Funding</th><th>State</th></tr></thead>
            <tbody>{coins.map((c) => <tr key={c.symbol}><td><button type="button" className="link" onClick={() => pickSymbol(i, c.symbol)}>{c.symbol}</button></td><td>{spanText(c.oi)}</td><td>{count(c.oi.values)}</td><td>{gapText(c)}</td><td>{count(c.oi.changed + c.funding.changed)}</td><td>{count(c.funding.values)}</td><td>{c.complete ? "up to date" : "loading"}</td></tr>)}</tbody>
          </table>
        )}
        {!coins && !error && <p className="muted term-note">Loading…</p>}
      </div>
    </div>
  );
}
