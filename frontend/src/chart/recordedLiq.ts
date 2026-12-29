/**
 * Forced orders from the owner's recorder (brief item 9), so the pane starts with history. A time the recorder was off or
 * cut off is a hole: its candles stay blank.
 */
import { fetchRows } from "../live/recorderHistory";
import type { LiqData, Recorded } from "./liquidations";

export async function fetchRecordedLiq(base: string, token: string, market: string, from: number, to: number, ask: typeof fetch = globalThis.fetch.bind(globalThis)): Promise<Recorded | null> {
  const symbol = market.toUpperCase(), at = base.replace(/\/$/, ""), headers = { Authorization: `Bearer ${token}` };
  const json = async <T>(path: string): Promise<T> => {
    const r = await ask(at + path, { headers });
    if (!r.ok) throw new Error(`The recorder answered ${r.status}.`);
    return (await r.json()) as T;
  };
  // The first trade in the window says from when this market was being recorded at all.
  const first = (await json<{ rows?: number[][] }>(`/history?kind=trades&symbol=${symbol}&from=${from}&to=${to}&limit=1`)).rows?.[0]?.[0];
  if (first === undefined) return null;
  const [rows, gaps, health] = await Promise.all([
    fetchRows(base, token, "liquidations", symbol, from, to, ask),
    json<{ kind: string; symbol: string; from: number; to: number }[]>(`/gaps?from=${from}&to=${to}`),
    json<{ streams: { kind: string; symbol: string; lastSeen: number | null }[] }>("/health.json"),
  ]);
  const seen = health.streams.find((s) => s.kind === "liquidations" && s.symbol === symbol)?.lastSeen;
  return {
    from: first, to: Math.min(to, seen ?? (rows.length ? Number(rows[rows.length - 1]![0]) : first)),
    holes: gaps.filter((g) => g.kind === "liquidations" && g.symbol === symbol).map((g) => [g.from, g.to]),
    list: (rows as unknown as [number, number, number, number][]).map(([time, price, qty, long]) => ({ time, usd: price * qty, long: long === 1 })),
  };
}

/** What the recorder kept up to the moment this page began to listen, then what the page heard. */
export function mergeLiq(recorded: Recorded | null, live: LiqData): LiqData {
  if (!recorded) return live;
  const older = live.since === null ? recorded.list : recorded.list.filter((x) => x.time < live.since!);
  return { list: [...older, ...live.list], since: live.since, recorded };
}
