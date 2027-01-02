/**
 * Accounts (D-138): create one, sign in, stay signed in, sign out, choose a new password.
 *
 * Talks to Supabase's sign-in service with plain requests; nothing else is sent there. Only the publishable key is in
 * this page (vite.config.ts refuses any other). The app's files are public, so signing in opens the app but is not a
 * lock: whatever must stay secret has to be protected in the database itself.
 */
import { useSyncExternalStore } from "react";

import { ACCOUNT_KEY } from "./arrival";

export interface Session { access: string; refresh: string; /** Unix seconds */ expires: number; email: string }
export { ACCOUNT_KEY };
export const SHORTEST_PASSWORD = 10;
const SETTINGS = __ACCOUNT__;
/** Without a project address (.env) there is nobody to sign in to: the app then opens without an account. */
export const accountsOn = SETTINGS.url !== "" && SETTINGS.key !== "";

export class AccountError extends Error { constructor(message: string, readonly status = 400) { super(message); } }

interface Wire { access_token?: string; refresh_token?: string; expires_in?: number; user?: { email?: string }; email?: string }
type Fetch = (url: string, init: RequestInit) => Promise<Response>;
let send: Fetch = (url, init) => fetch(url, init);
let now = () => Date.now() / 1000;
/** For the tests: another network and another clock. */
export function useInstead(f: Fetch, clock: () => number): void { send = f; now = clock; }

/** The service's error codes in plain words. A wrong email and a wrong password get the same answer on purpose. */
export function explain(status: number, code: string, message: string): string {
  if (code === "invalid_credentials" || /invalid login/i.test(message)) return "The email address or the password is not right.";
  if (code === "email_not_confirmed" || /not confirmed/i.test(message)) return "Please confirm your email address first: open the link in the email we sent you.";
  if (code === "weak_password") return `This password is too easy to guess. Use at least ${SHORTEST_PASSWORD} characters, for example three unrelated words.`;
  if (code === "same_password") return "That is your current password. Choose another one.";
  if (code === "signup_disabled") return "New accounts are closed at the moment.";
  if (code === "email_address_invalid" || code === "validation_failed") return "This email address does not look right.";
  if (code === "user_already_exists" || code === "email_exists") return "There is already an account with this email address. Sign in, or ask for a new password.";
  if (status === 429) return "Too many tries. Wait a few minutes and try again.";
  if (status >= 500) return "The sign-in service has a problem. Try again in a few minutes.";
  return `That did not work${message ? ` (${message})` : ""}.`;
}

async function call(path: string, body: unknown, token?: string, method = "POST"): Promise<Wire> {
  let answer: Response;
  try {
    answer = await send(`${SETTINGS.url}/auth/v1/${path}`, { method, headers: { apikey: SETTINGS.key, "Content-Type": "application/json", ...(token ? { Authorization: `Bearer ${token}` } : {}) },
      body: body === undefined ? undefined : JSON.stringify(body) });
  } catch {
    throw new TypeError("The sign-in service cannot be reached. Check your internet connection.");
  }
  const data = await answer.json().catch(() => ({})) as Wire & { error_code?: string; msg?: string; error_description?: string; message?: string };
  if (!answer.ok) throw new AccountError(explain(answer.status, data.error_code ?? "", data.msg ?? data.error_description ?? data.message ?? ""), answer.status);
  return data;
}

// ---- the session -----------------------------------------------------------------------------
const listeners = new Set<() => void>();
let session: Session | null = read();
let recovering = false;

function read(): Session | null {
  try {
    const s = JSON.parse(localStorage.getItem(ACCOUNT_KEY) ?? "null") as Session | null;
    return s && typeof s.access === "string" && typeof s.refresh === "string" && typeof s.expires === "number" && typeof s.email === "string" ? s : null;
  } catch { return null; }
}
function keep(s: Session | null): void {
  session = s;
  try { if (s) localStorage.setItem(ACCOUNT_KEY, JSON.stringify(s)); else localStorage.removeItem(ACCOUNT_KEY); } catch { /* signed in until the page closes */ }
  for (const l of listeners) l();
}
function fromWire(w: Wire, email = ""): Session | null {
  return w.access_token && w.refresh_token ? { access: w.access_token, refresh: w.refresh_token, expires: now() + (w.expires_in ?? 3600), email: w.user?.email ?? email } : null;
}
const subscribe = (l: () => void) => { listeners.add(l); return () => { listeners.delete(l); }; };
export const currentSession = () => session;
export const isRecovering = () => recovering;
export function useSession(): Session | null { return useSyncExternalStore(subscribe, currentSession); }
/** True after the link in a "new password" email was opened, until the password is changed. */
export function useRecovering(): boolean { return useSyncExternalStore(subscribe, isRecovering); }

// Another window of this app signed in or out.
if (typeof window !== "undefined") window.addEventListener("storage", (e) => { if (e.key === ACCOUNT_KEY || e.key === null) { session = read(); for (const l of listeners) l(); } });

// ---- what a person can do ----------------------------------------------------------------------
const back = () => `?redirect_to=${encodeURIComponent(`${location.origin}${location.pathname}`)}`;

export async function signIn(email: string, password: string): Promise<void> {
  const s = fromWire(await call("token?grant_type=password", { email: email.trim(), password }), email.trim());
  if (!s) throw new AccountError("The sign-in service gave an incomplete answer. Try again.");
  keep(s);
}
/** "in": signed in at once. "confirm": an email with a link is on its way. */
export async function signUp(email: string, password: string): Promise<"in" | "confirm"> {
  if (password.length < SHORTEST_PASSWORD) throw new AccountError(`Use at least ${SHORTEST_PASSWORD} characters for the password.`);
  const s = fromWire(await call(`signup${back()}`, { email: email.trim(), password }), email.trim());
  if (!s) return "confirm";
  keep(s);
  return "in";
}
export async function askForNewPassword(email: string): Promise<void> { await call(`recover${back()}`, { email: email.trim() }); }
export async function setNewPassword(password: string): Promise<void> {
  if (password.length < SHORTEST_PASSWORD) throw new AccountError(`Use at least ${SHORTEST_PASSWORD} characters for the password.`);
  if (!session) throw new AccountError("The link is no longer valid. Ask for a new one.");
  await call("user", { password }, session.access, "PUT");
  recovering = false;
  for (const l of listeners) l();
}
/** Signed out here at once; the service is told as well, so the stored keys stop working. */
export async function signOut(): Promise<void> {
  const old = session;
  recovering = false;
  keep(null);
  if (old) await call("logout?scope=local", undefined, old.access).catch(() => undefined);
}

/**
 * Renew the session when it is about to run out. Without a connection you stay signed in; if the service refuses the
 * session, you are signed out.
 */
export async function renew(): Promise<void> {
  const old = session;
  if (!old || old.expires - now() > 300) return;
  try {
    const s = fromWire(await call("token?grant_type=refresh_token", { refresh_token: old.refresh }), old.email);
    if (s && session?.refresh === old.refresh) keep(s);
  } catch (e) {
    // Another window may have renewed it meanwhile: then its session is the valid one.
    const stored = read();
    if (stored && stored.refresh !== old.refresh) { session = stored; for (const l of listeners) l(); } else if (e instanceof AccountError && e.status < 500 && e.status !== 429) keep(null);
  }
}

/** The links in emails lead back here with the session, or with an error, behind the "#". Returns what to tell the person. */
export function takeLink(hash: string): string | null {
  const q = new URLSearchParams(hash.replace(/^#/, ""));
  if (q.get("error_code") || q.get("error")) return q.get("error_code") === "otp_expired" ? "This link has expired or was already used. Ask for a new one." : "This link did not work. Ask for a new one.";
  const access = q.get("access_token"), refresh = q.get("refresh_token");
  if (!access || !refresh) return null;
  let email = "";
  try { email = String((JSON.parse(atob(access.split(".")[1]!.replace(/-/g, "+").replace(/_/g, "/"))) as { email?: string }).email ?? ""); } catch { /* shown without the address */ }
  recovering = q.get("type") === "recovery";
  keep({ access, refresh, expires: now() + Number(q.get("expires_in") ?? 3600), email });
  return null;
}
