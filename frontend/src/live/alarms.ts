/**
 * Price alarms (D-108): "tell me when SOL reaches 180". Each alarm remembers on which side the price was when it
 * was set; it goes off once when the live price touches or crosses the level, plays a short sound and stays in the
 * list as "reached" until removed. Checked only while this page is open. Stored in this browser only.
 */
import { pricePrecision } from "../format";

export const ALARMS_KEY = "alarms.v1";

export interface Alarm {
  id: string;
  symbol: string;
  price: number;
  /** true: the price was below the level when the alarm was set, so it fires on the way up */
  above: boolean;
  created: number;
  /** When it went off (ms), or null while waiting */
  fired: number | null;
}

export interface AlarmState { alarms: Alarm[]; sound: boolean }

let state: AlarmState | null = null;
const listeners = new Set<() => void>();

export function cleanAlarms(raw: unknown): AlarmState {
  const r = (raw ?? {}) as Partial<AlarmState>;
  const alarms = (Array.isArray(r.alarms) ? r.alarms : []).filter((a): a is Alarm =>
    !!a && typeof a.id === "string" && typeof a.symbol === "string" && Number.isFinite(a.price) && a.price > 0 && typeof a.above === "boolean")
    .map((a) => ({ id: a.id, symbol: a.symbol, price: a.price, above: a.above, created: Number(a.created) || 0,
      fired: Number.isFinite(a.fired) ? a.fired : null }));
  return { alarms: alarms.slice(-100), sound: r.sound !== false };
}

export function alarmState(): AlarmState {
  if (state) return state;
  try { state = cleanAlarms(JSON.parse(localStorage.getItem(ALARMS_KEY) ?? "{}")); } catch { state = cleanAlarms(null); }
  return state;
}

function save(next: AlarmState): void {
  state = next;
  try { localStorage.setItem(ALARMS_KEY, JSON.stringify(next)); } catch { /* kept until the page closes */ }
  for (const fn of listeners) fn();
}

export function subscribeAlarms(fn: () => void): () => void {
  listeners.add(fn);
  return () => { listeners.delete(fn); };
}

/** `current`: the price now, to know from which side the level will be reached. */
export function addAlarm(symbol: string, price: number, current: number, now = Date.now()): Alarm {
  const a: Alarm = { id: `${now.toString(36)}${Math.random().toString(36).slice(2, 6)}`, symbol, price, above: current < price, created: now, fired: null };
  const s = alarmState();
  save({ ...s, alarms: [...s.alarms, a] });
  return a;
}
/** "50,000" is a price; "+5%" and "-3%" are distances from the price of now. NaN if it is neither. */
export function alarmLevel(typed: string, now: number | null, tick: number): number {
  const t = typed.trim().replace(/,/g, ""), m = /^([+-]?\d+(?:\.\d+)?)\s*%$/.exec(t);
  if (!m) return t ? Number(t) : NaN;
  return now === null ? NaN : Number((Math.round((now * (1 + Number(m[1]) / 100)) / tick) * tick).toFixed(pricePrecision(tick)));
}
export function removeAlarm(id: string): void { const s = alarmState(); save({ ...s, alarms: s.alarms.filter((a) => a.id !== id) }); }
export function clearFired(): void { const s = alarmState(); save({ ...s, alarms: s.alarms.filter((a) => a.fired === null) }); }
export function setSound(on: boolean): void { save({ ...alarmState(), sound: on }); }
export const waitingAlarms = (symbol?: string): Alarm[] => alarmState().alarms.filter((a) => a.fired === null && (!symbol || a.symbol === symbol));

/** Has the price reached the level from the side it started on? */
export const reached = (a: Alarm, price: number): boolean => (a.above ? price >= a.price : price <= a.price);

/** Marks every alarm of `symbol` that the price reached; returns the ones that went off now. */
export function checkAlarms(symbol: string, price: number, now = Date.now()): Alarm[] {
  const s = alarmState();
  const hit = s.alarms.filter((a) => a.symbol === symbol && a.fired === null && reached(a, price));
  if (!hit.length) return [];
  const ids = new Set(hit.map((a) => a.id));
  save({ ...s, alarms: s.alarms.map((a) => (ids.has(a.id) ? { ...a, fired: now } : a)) });
  return hit;
}

export function resetAlarmStore(): void { state = null; }

/** Two short tones made in the browser (no sound file is downloaded). Silent where audio is blocked. */
export function chime(): void {
  try {
    const Ctx = window.AudioContext ?? (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
    if (!Ctx) return;
    const ctx = new Ctx();
    [880, 1320].forEach((f, i) => {
      const osc = ctx.createOscillator(), gain = ctx.createGain();
      osc.frequency.value = f;
      const t = ctx.currentTime + i * 0.18;
      gain.gain.setValueAtTime(0.0001, t);
      gain.gain.exponentialRampToValueAtTime(0.25, t + 0.02);
      gain.gain.exponentialRampToValueAtTime(0.0001, t + 0.16);
      osc.connect(gain).connect(ctx.destination);
      osc.start(t); osc.stop(t + 0.17);
    });
    window.setTimeout(() => void ctx.close(), 800);
  } catch { /* no audio */ }
}
