/** A log of what went wrong, kept in this browser only, so a fault can be looked at later (OBRIUM item 30).
 * Nothing is sent anywhere. The owner exports it as a file and passes it on by hand. */

export const ERRORS_KEY = "errors.v1";
const MOST = 200, LONGEST = 500;
/** Said on the window when the log changed, so that an open page shows it. */
export const ERRORS_CHANGED = "obrium:errors";
const tell = () => { if (typeof window !== "undefined") window.dispatchEvent(new Event(ERRORS_CHANGED)); };

export interface Logged { where: string; message: string; count: number; first: string; last: string }

/** Takes out what must not end up in a file that may be passed on. */
export function scrub(text: string): string {
  return text
    .replace(/(https?:\/\/[^\s?#"')]+)[?#][^\s"')]*/g, "$1")
    .replace(/[\w.+-]+@[\w-]+\.[\w.-]+/g, "[email]")
    .replace(/\bsb_(secret|publishable)_[\w-]+|\beyJ[\w-]+\.[\w-]+\.[\w-]+/g, "[hidden]")
    .replace(/([\\/](?:Users|home)[\\/])[^\\/\s]+/g, "$1[user]")
    .slice(0, LONGEST);
}

export function errors(): Logged[] {
  try {
    const list: unknown = JSON.parse(localStorage.getItem(ERRORS_KEY) ?? "[]");
    return Array.isArray(list) ? (list as Logged[]).filter((e) => typeof e?.message === "string" && typeof e.where === "string") : [];
  } catch { return []; }
}

export function record(where: string, error: unknown, now = new Date()): void {
  const message = scrub(error instanceof Error ? `${error.name}: ${error.message}` : String(error)), time = now.toISOString();
  const list = errors(), same = list.findIndex((e) => e.where === where && e.message === message);
  const entry = same < 0 ? { where, message, count: 1, first: time, last: time } : { ...list[same]!, count: list[same]!.count + 1, last: time };
  if (same >= 0) list.splice(same, 1);
  list.unshift(entry);   // newest first: a repeat moves up
  try { localStorage.setItem(ERRORS_KEY, JSON.stringify(list.slice(0, MOST))); } catch { /* full or blocked: the log is a help, not a need */ }
  tell();
}

export function clearErrors(): void {
  try { localStorage.removeItem(ERRORS_KEY); } catch { /* blocked */ }
  tell();
}

export const errorExport = (now = new Date()): string =>
  JSON.stringify({ format: "obrium-errors", version: 1, exported: now.toISOString(), errors: errors() }, null, 2);

/** Errors nobody caught, anywhere in the page. */
export function watchErrors(target: Window): void {
  target.addEventListener("error", (e) => record("page", e.error ?? e.message));
  target.addEventListener("unhandledrejection", (e) => record("page", e.reason));
}
