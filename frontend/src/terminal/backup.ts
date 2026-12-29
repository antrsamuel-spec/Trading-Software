/**
 * Everything you made in this app as one file, and back (D-128): settings, lists, notes, alarms, drawings, positions,
 * progress in the Academy, strategies and portfolios. The file stays with you. Downloaded market data is not in it.
 */
import { ACCOUNT_KEY } from "../account/auth";
import { api } from "../api";
import { ACK_KEY, STORAGE_KEYS } from "../legal/access";

/** The second is the mark of files saved before the app was renamed to OBRIUM: they stay readable. */
const MARK = "obrium-backup", OLD_MARK = "trading-research-backup";
/** Never in the file: the sign-in (whoever holds it is signed in as you, F-093), the confirmation of this browser, and figures that are only
 * a copy of public data. */
const LEFT_OUT = [ACCOUNT_KEY, ACK_KEY, "economy.v1", "recorder.v1", "sync.v1"];   // recorder.v1 holds the user's recorder token
export const BACKUP_KEYS = STORAGE_KEYS.filter((k) => !LEFT_OUT.includes(k));
const MOST_BYTES = 20e6;

type Item = { slug: string; name: string; content: unknown };
export interface Backup { saved: string; settings: Record<string, string>; strategies: Item[]; portfolios: Item[] }

export async function collect(now = new Date()): Promise<Backup> {
  const settings: Record<string, string> = {};
  for (const k of BACKUP_KEYS) { const v = localStorage.getItem(k); if (v !== null) settings[k] = v; }
  const [s, p] = await Promise.all([api.builderList(), api.portfolioList()]);
  const strategies = await Promise.all(s.strategies.map(async (x) => ({ slug: x.slug, name: x.name, content: (await api.builderLoad(x.slug)).definition })));
  const portfolios = await Promise.all(p.portfolios.map(async (x) => ({ slug: x.slug, name: x.name, content: (await api.portfolioLoad(x.slug)).portfolio })));
  return { saved: now.toISOString(), settings, strategies, portfolios };
}
export const writeBackup = (b: Backup): string => JSON.stringify({ kind: MARK, version: 1, ...b }, null, 1);

/** Reads a file; only entries this app knows are taken. Throws in plain words if it is something else. */
export function readBackup(text: string): Backup {
  if (text.length > MOST_BYTES) throw new Error("The file is too large for a backup of this app.");
  let r: Partial<Backup> & { kind?: string; version?: number };
  try { r = JSON.parse(text) as typeof r; } catch { throw new Error("This is not a backup of this app."); }
  if (!r || (r.kind !== MARK && r.kind !== OLD_MARK)) throw new Error("This is not a backup of this app.");
  if (r.version !== 1) throw new Error("This backup comes from a newer version of the app.");
  const settings = Object.fromEntries(Object.entries(r.settings ?? {}).filter((e): e is [string, string] => BACKUP_KEYS.includes(e[0]) && typeof e[1] === "string" && readable(e[1], e[0])));
  const items = (v: unknown): Item[] => (Array.isArray(v) ? v : []).filter((x): x is Item => !!x && typeof x.slug === "string" && /^[a-z0-9][a-z0-9_-]{0,80}$/i.test(x.slug) && !!x.content && typeof x.content === "object")
    .map((x) => ({ slug: x.slug, name: String(x.name ?? x.slug).slice(0, 80), content: x.content }));
  return { saved: typeof r.saved === "string" && Number.isFinite(Date.parse(r.saved)) ? r.saved : "", settings, strategies: items(r.strategies), portfolios: items(r.portfolios) };
}
/** Most entries are JSON; two short ones are plain words. */
function readable(v: string, key: string): boolean {
  if (key === "academy.guideSide" || key === "research.trials") return v.length < 100_000;
  try { JSON.parse(v); return true; } catch { return false; }
}

/** Puts a backup in place. Strategies first: the engine checks each, and one it refuses is named and left out. */
export async function restore(b: Backup): Promise<string[]> {
  const refused: string[] = [];
  for (const s of b.strategies) await api.builderSave(s.content, s.slug).catch(() => refused.push(s.name));
  for (const p of b.portfolios) await api.portfolioSave(p.content, p.slug).catch(() => refused.push(p.name));
  const before = new Map(BACKUP_KEYS.map((k) => [k, localStorage.getItem(k)]));
  try {
    for (const k of BACKUP_KEYS) if (b.settings[k] === undefined) localStorage.removeItem(k); else localStorage.setItem(k, b.settings[k]);
  } catch {
    for (const [k, v] of before) { localStorage.removeItem(k); if (v !== null) localStorage.setItem(k, v); }
    throw new Error("The browser has no room for this backup. Your settings were left as they were.");
  }
  return refused;
}
