/** Single-key shortcuts of the chart, which the user can change (customisation C5). Only changes are kept. */
import { TOOLS } from "./drawTools";

export const SHORTCUTS_KEY = "keys.v1";
export const ACTIONS: { id: string; label: string; key: string }[] = [
  { id: "fit", label: "Fit the chart", key: "F" },
  { id: "symbol", label: "Type a market", key: "/" },
  { id: "interval", label: "Type a timeframe", key: "," },
  ...TOOLS.filter((t) => t.id !== "none").map((t) => ({ id: t.id as string, label: t.name, key: t.key })),
];

/** One printable character; not a digit, which picks a timeframe, and not a space. */
const usable = (key: string) => key.length === 1 && !/[\s0-9]/.test(key);

function changed(): Record<string, string> {
  try {
    const raw = JSON.parse(localStorage.getItem(SHORTCUTS_KEY) ?? "{}") as Record<string, unknown>;
    return Object.fromEntries(Object.entries(raw).filter((e): e is [string, string] => typeof e[1] === "string" && (e[1] === "" || usable(e[1]))));
  } catch {
    return {};
  }
}

export function keyFor(id: string): string {
  return changed()[id] ?? ACTIONS.find((a) => a.id === id)?.key ?? "";
}

/** Which action a pressed key stands for. */
export function actionFor(key: string): string | null {
  const k = key.toUpperCase();
  return k.length === 1 ? (ACTIONS.find((a) => keyFor(a.id).toUpperCase() === k)?.id ?? null) : null;
}

/** Gives an action a key (empty: none). Whatever had that key loses it. */
export function setKey(id: string, key: string): void {
  if (key !== "" && !usable(key)) return;
  const k = key.toUpperCase(), next = changed();
  if (k) for (const a of ACTIONS) if (a.id !== id && keyFor(a.id).toUpperCase() === k) next[a.id] = "";
  next[id] = k;
  try { localStorage.setItem(SHORTCUTS_KEY, JSON.stringify(next)); } catch { /* private window: the usual keys stay */ }
}

export function resetKeys(): void {
  try { localStorage.removeItem(SHORTCUTS_KEY); } catch { /* nothing kept */ }
}
