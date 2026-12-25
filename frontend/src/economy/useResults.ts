/** Results of past calendar events, for the calendar in the News tab and the terminal's ECO (D-126). */
import { useEffect, useState } from "react";

import type { Known } from "./figures";
import { allRates, fedRate, figures, type Release } from "./sources";

const RELEASES: Release[] = ["cpi", "jobs", "ppi", "pce", "gdp"], EVERY = 5 * 60_000;

export function useResults(active: boolean): { known: Known; errors: string[] } {
  const [known, setKnown] = useState<Known>({ figures: {}, rates: null }), [errors, setErrors] = useState<string[]>([]);
  useEffect(() => {
    if (!active) return;
    let live = true;
    const run = async () => {
      // The New York Fed has a new US rate days before the BIS.
      const [rates, ...parts] = await Promise.allSettled([Promise.all([allRates(), fedRate(1).catch(() => null)]).then(([all, fed]) => (fed ? new Map([...all, ["US", fed]]) : all)), ...RELEASES.map(figures)] as const);
      if (!live) return;
      setKnown((k) => ({ rates: rates.status === "fulfilled" ? rates.value : k.rates,
        figures: Object.fromEntries(RELEASES.map((r, i) => { const p = parts[i]!; return [r, p.status === "fulfilled" ? p.value : k.figures[r]]; })) as Known["figures"] }));
      setErrors([...new Set([rates, ...parts].flatMap((g) => (g.status === "rejected" ? [g.reason instanceof Error ? g.reason.message : String(g.reason)] : [])))]);
    };
    void run();
    const timer = window.setInterval(() => void run(), EVERY);
    return () => { live = false; window.clearInterval(timer); };
  }, [active]);
  return { known, errors };
}
