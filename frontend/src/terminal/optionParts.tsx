/** Parts and number formats shared by the option and risk screens (D-127). */
import { useEffect, useState } from "react";

import { DataCredit } from "../legal/Notices";
import { OPTION_COINS, type Chain, type Expiry } from "../options/chain";
import { optionFeed, type OptionFeed } from "../options/feed";
import { offer } from "../options/record";
import { useFeed } from "./parts";
import { loadSymbol } from "./store";

export const num = (v: number, d = 0): string => v.toLocaleString("en-US", { minimumFractionDigits: d, maximumFractionDigits: d });
/** The sign belongs to the rounded number: no "−0". */
export const signed = (v: number, d = 0, plus = "+"): string => { const t = num(Math.abs(v), d); return `${/[1-9]/.test(t) ? (v > 0 ? plus : "−") : ""}${t}`; };
/** Decimals that fit the coin's price. */
export const digits = (index: number): number => (index > 10_000 ? 1 : index > 500 ? 2 : index > 5 ? 3 : 5);
export const strikeText = (v: number): string => v.toLocaleString("en-US", { maximumFractionDigits: 6 });
export const vol = (v: number | null | undefined): string => (v == null ? "–" : `${(v * 100).toFixed(1)} %`);
export const points = (v: number | null): string => (v === null ? "–" : signed(v * 100, 1));
export const money = (v: number, plus = ""): string => { const a = Math.abs(v); return a === Infinity ? "no limit" : `${signed(v, a >= 1000 ? 0 : a >= 0.1 || a === 0 ? 2 : 4, plus)} $`; };
export const daysLeft = (e: Expiry): string => { const d = e.years * 365; return d < 1 ? `${Math.max(0, Math.round(d * 24))} h` : d < 10 ? `${d.toFixed(1)} days` : `${Math.round(d)} days`; };
export const compact = (v: number): string => (v >= 1e9 ? `${(v / 1e9).toFixed(2)}B` : v >= 1e6 ? `${(v / 1e6).toFixed(1)}M` : v >= 1e4 ? `${(v / 1e3).toFixed(0)}K` : v >= 100 ? num(v) : num(v, v >= 10 ? 1 : 2));
/** A number for an input box, without grouping. */
export const trim = (v: number): string => String(Number(v.toPrecision(10)));

export const Choice = ({ label, value, options, onPick }: { label: string; value: string; options: [string, string][]; onPick: (v: string) => void }) => (
  <div className="timeframes" role="group" aria-label={label}>{options.map(([id, text]) => <button key={id} type="button" aria-pressed={id === value} onClick={() => onPick(id)}>{text}</button>)}</div>
);

/** A number that counts when you leave the box or press Enter. */
export function NumberBox({ value, onValue, label, width = 8, empty = false, id, hint }: { value: string; onValue: (v: number | null) => void; label: string; width?: number; empty?: boolean; id?: string; hint?: string }) {
  const [text, setText] = useState(value);
  useEffect(() => setText(value), [value]);
  const done = () => {
    const t = text.trim().replace(/,/g, ""), v = Number(t);
    if (t === value) return;
    if (t === "" && empty) onValue(null);
    else if (t !== "" && Number.isFinite(v)) onValue(v);
    else setText(value);
  };
  return <input id={id} value={text} size={width} inputMode="decimal" aria-label={label} title={label} placeholder={hint} onChange={(e) => setText(e.target.value)} onBlur={done}
    onKeyDown={(e) => { if (e.key === "Enter") done(); if (e.key === "Escape") setText(value); }} />;
}

/** The live chain of one coin. */
export function useChain(coin: string, on: boolean): { feed: OptionFeed; chain: Chain | null } {
  const feed = optionFeed(coin);
  useFeed(on ? (fn) => feed.subscribe(fn) : null, `options:${coin}:${on}`, 400);
  const chain = feed.chain();
  // Every screen with options helps to write the record (D-144).
  useEffect(() => { if (on && chain) void offer(chain, Date.now()); });
  return { feed, chain };
}
/** Keeps the best bid and ask of these options live while the screen shows them. */
export function useQuotes(feed: OptionFeed, owner: string, names: readonly string[], on: boolean): void {
  const key = on ? names.join() : "";
  useEffect(() => { feed.watch(owner, key ? key.split(",") : []); return () => feed.watch(owner, []); }, [feed, owner, key]);
}

export function NoOptions({ i, coin }: { i: number; coin: string }) {
  return (
    <div className="term-screen"><p className="muted term-note">No options are listed for {coin}. Deribit has them for a few large coins:</p>
      <p className="term-note coin-row">{OPTION_COINS.map((c) => <button key={c} type="button" className="btn ghost" data-coin={c} onClick={() => loadSymbol(i, c)}>{c}</button>)}</p></div>
  );
}
export const Foot = ({ i, children, credit = true }: { i: number; children?: React.ReactNode; credit?: boolean }) => (
  <><p className="muted term-note">{children} Not trading advice.</p>{credit && <div className="term-note"><DataCredit source="deribit" id={`opt-credit-${i}`} /></div>}</>
);
export const Waiting = ({ feed }: { feed: OptionFeed }) => (
  <div className="term-screen">{feed.error ? <div className="banner" role="alert">{feed.error}</div> : <p className="muted term-note">Loading the options…</p>}</div>
);
