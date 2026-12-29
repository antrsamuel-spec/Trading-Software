/**
 * The backup file, encrypted here and kept on the owner's own recorder (brief item 29). The recorder never sees the
 * passphrase, and nothing can bring it back if it is forgotten.
 */
import { loadRecorder } from "./live/recorderSettings";

export const SYNC_KEY = "sync.v1";
export const MIN_PASSPHRASE = 10;
const ROUNDS = 600_000, REMIND_AFTER = 14 * 86_400_000;
const MINE = ["journal.v1", "chart.drawings.v1", "notes.v1", "forwardrun.v1", "prop.v1"];

const to64 = (b: Uint8Array) => { let s = ""; for (let i = 0; i < b.length; i += 0x8000) s += String.fromCharCode(...b.subarray(i, i + 0x8000)); return btoa(s); };
const from64 = (s: string) => Uint8Array.from(atob(s), (c) => c.charCodeAt(0));
async function key(passphrase: string, salt: Uint8Array<ArrayBuffer>): Promise<CryptoKey> {
  const base = await crypto.subtle.importKey("raw", new TextEncoder().encode(passphrase), "PBKDF2", false, ["deriveKey"]);
  return crypto.subtle.deriveKey({ name: "PBKDF2", hash: "SHA-256", salt, iterations: ROUNDS }, base, { name: "AES-GCM", length: 256 }, false, ["encrypt", "decrypt"]);
}

export async function encrypt(text: string, passphrase: string): Promise<string> {
  const salt = crypto.getRandomValues(new Uint8Array(16)), iv = crypto.getRandomValues(new Uint8Array(12));
  const data = await crypto.subtle.encrypt({ name: "AES-GCM", iv }, await key(passphrase, salt), new TextEncoder().encode(text));
  return JSON.stringify({ v: 1, salt: to64(salt), iv: to64(iv), data: to64(new Uint8Array(data)) });
}
export async function decrypt(sent: string, passphrase: string): Promise<string> {
  let e: { v?: number; salt: string; iv: string; data: string };
  try { e = JSON.parse(sent) as typeof e; } catch { throw new Error("The stored copy cannot be read."); }
  if (e.v !== 1) throw new Error("The stored copy comes from a newer version of the app.");
  try {
    return new TextDecoder().decode(await crypto.subtle.decrypt({ name: "AES-GCM", iv: from64(e.iv) }, await key(passphrase, from64(e.salt)), from64(e.data)));
  } catch { throw new Error("The passphrase does not open this copy (or the copy is damaged)."); }
}

export type Call = (method: "GET" | "PUT", base?: number, body?: string) => Promise<{ status: number; rev: number; blob: string | null }>;
export const recorderCall: Call = async (method, base, body) => {
  const { url, token } = loadRecorder();
  if (!token) throw new Error("Set your recorder's address and token first (terminal function DATA).");
  const response = await fetch(`${url.replace(/\/$/, "")}/sync${base === undefined ? "" : `?base=${base}`}`, { method, headers: { Authorization: `Bearer ${token}` }, ...(body === undefined ? {} : { body }) })
    .catch(() => { throw new Error("Your recorder does not answer. Is it running?"); });
  if (response.status !== 200 && response.status !== 409) throw new Error(response.status === 401 ? "The recorder refused the token." : `The recorder answered ${response.status}.`);
  const got = (await response.json()) as { rev: number; blob?: string | null };
  return { status: response.status, rev: got.rev, blob: got.blob ?? null };
};

export interface SyncState { rev: number; copied: number; seen: number; later: number }
/** Reads, and with `more` changes, what this browser remembers about its copies. */
export function syncState(more?: Partial<SyncState>): SyncState {
  let s: SyncState = { rev: 0, copied: 0, seen: 0, later: 0 };
  try { s = { ...s, ...(JSON.parse(localStorage.getItem(SYNC_KEY) ?? "{}") as Partial<SyncState>) }; if (more) { s = { ...s, ...more }; localStorage.setItem(SYNC_KEY, JSON.stringify(s)); } } catch { /* until the page closes */ }
  return s;
}

/** `over`: the revision the owner chose to replace after being told it is newer. */
export async function push(call: Call, text: string, passphrase: string, now: number, over?: number): Promise<{ done: boolean; rev: number }> {
  if (passphrase.length < MIN_PASSPHRASE) throw new Error(`The passphrase needs at least ${MIN_PASSPHRASE} characters.`);
  const got = await call("PUT", over ?? syncState().rev, await encrypt(text, passphrase));
  if (got.status === 409) return { done: false, rev: got.rev };
  syncState({ rev: got.rev, copied: now });
  return { done: true, rev: got.rev };
}
export async function pull(call: Call, passphrase: string): Promise<{ rev: number; text: string }> {
  const got = await call("GET");
  if (got.blob === null) throw new Error("The recorder holds no copy yet.");
  return { rev: got.rev, text: await decrypt(got.blob, passphrase) };
}

/** Two weeks with something of your own in the browser and no copy made of it. */
export function needsReminder(now: number): boolean {
  if (!MINE.some((k) => (localStorage.getItem(k)?.length ?? 0) > 2)) return false;
  const s = syncState();
  if (!s.seen) { syncState({ seen: now || 1 }); return false; }
  return now - Math.max(s.seen, s.copied, s.later) > REMIND_AFTER;
}
