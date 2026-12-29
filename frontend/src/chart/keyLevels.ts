/**
 * Automatic key levels (OBRIUM item 22), one value per candle so that no level is shown before it was known. A
 * period whose start is older than the loaded history is unknown, not guessed. Days, weeks and months are UTC, as
 * crypto exchanges count them; sessions follow their town's clock, daylight saving included.
 */
export interface LevelBar { time: number; open: number; high: number; low: number; close: number }
export interface LevelLine { name: string; values: (number | null)[] }

const DAY = 86_400;
const SESSIONS = [
  { key: "asia", name: "Asia", zone: "Asia/Tokyo" },
  { key: "london", name: "London", zone: "Europe/London" },
  { key: "newYork", name: "New York", zone: "America/New_York" },
] as const;
const PERIODS = [
  { key: "prevDay", name: "Previous day", open: "Day open", start: (t: number) => Math.floor(t / DAY) * DAY },
  // 1 January 1970 was a Thursday.
  { key: "prevWeek", name: "Previous week", open: "Week open", start: (t: number) => (Math.floor((t / DAY + 3) / 7) * 7 - 3) * DAY },
  { key: "prevMonth", name: "Previous month", open: "Month open", start: (t: number) => { const d = new Date(t * 1000); return Date.UTC(d.getUTCFullYear(), d.getUTCMonth(), 1) / 1000; } },
] as const;

/** Every line, always in this order, so that a line keeps its own colour and thickness. */
export const LEVEL_LINES = [
  ...PERIODS.flatMap((p) => [`${p.name} high`, `${p.name} low`, `${p.name} close`]), ...PERIODS.map((p) => p.open),
  ...SESSIONS.flatMap((s) => [`${s.name} high`, `${s.name} low`]), "Opening range high", "Opening range low", "Round number above", "Round number below",
];

/** A step between round numbers of about one percent of the price: 1, 2 or 5 times a power of ten. */
export function niceStep(price: number): number {
  const rough = price / 100, ten = 10 ** Math.floor(Math.log10(rough));
  const times = rough / ten;
  return Number(((times < 1.5 ? 1 : times < 3.5 ? 2 : times < 7.5 ? 5 : 10) * ten).toPrecision(1));
}

/** Minutes since local midnight, and the local date, in a time zone. */
function clock(zone: string) {
  const format = new Intl.DateTimeFormat("en-GB", { timeZone: zone, year: "numeric", month: "2-digit", day: "2-digit", hour: "2-digit", minute: "2-digit", hourCycle: "h23" });
  const offsets = new Map<number, number>();
  return (time: number) => {
    // The difference to UTC changes only on whole hours, so it is worked out once per hour.
    const hour = Math.floor(time / 3600);
    let off = offsets.get(hour);
    if (off === undefined) {
      const p = Object.fromEntries(format.formatToParts(new Date(hour * 3_600_000)).map((x) => [x.type, x.value]));
      offsets.set(hour, (off = Date.UTC(+p.year!, +p.month! - 1, +p.day!, +p.hour!, +p.minute!) / 1000 - hour * 3600));
    }
    const local = time + off;
    return { day: Math.floor(local / DAY), minute: Math.floor((local % DAY) / 60) };
  };
}

export function levelSeries(bars: readonly LevelBar[], interval: string, p: Record<string, number>): LevelLine[] {
  const out = new Map(LEVEL_LINES.map((name) => [name, bars.map((): number | null => null)]));
  const set = (name: string, i: number, v: number) => { out.get(name)![i] = v; };
  const first = bars[0]?.time ?? 0;

  for (const period of PERIODS) {
    let now = Number.NaN, high = 0, low = 0, open = 0, whole = false;
    let before: { high: number; low: number; close: number } | null = null, close = 0;
    bars.forEach((b, i) => {
      const start = period.start(b.time);
      if (start !== now) {
        before = whole ? { high, low, close } : null;
        now = start; high = b.high; low = b.low; open = b.open; whole = first <= start;
      } else {
        high = Math.max(high, b.high); low = Math.min(low, b.low);
      }
      close = b.close;
      if (p[period.key] && before) { set(`${period.name} high`, i, before.high); set(`${period.name} low`, i, before.low); set(`${period.name} close`, i, before.close); }
      if (p.opens && whole) set(period.open, i, open);
    });
  }

  // Sessions and the opening range need candles shorter than the hours they cover.
  const short = !/^(4h|1d)$/.test(interval);
  for (const s of SESSIONS) {
    if (!p[s.key] || !short) continue;
    const local = clock(s.zone), from = p[`${s.key}From`]! * 60, to = p[`${s.key}To`]! * 60;
    let day = Number.NaN, high = 0, low = 0, known = false;
    bars.forEach((b, i) => {
      const t = local(b.time);
      if (t.minute >= from && t.minute < to) {
        if (t.day !== day) { day = t.day; high = b.high; low = b.low; known = first <= b.time - (t.minute - from) * 60; }
        else { high = Math.max(high, b.high); low = Math.min(low, b.low); }
      }
      if (known) { set(`${s.name} high`, i, high); set(`${s.name} low`, i, low); }
    });
  }
  if (p.openingRange && short) {
    let day = Number.NaN, high = 0, low = 0, known = false;
    bars.forEach((b, i) => {
      const today = Math.floor(b.time / DAY) * DAY;
      if (today !== day) { day = today; known = first <= today; high = b.high; low = b.low; }
      else if (b.time < today + p.openingRange! * 60) { high = Math.max(high, b.high); low = Math.min(low, b.low); }
      if (known) { set("Opening range high", i, high); set("Opening range low", i, low); }
    });
  }
  const last = bars[bars.length - 1]?.close;
  if (p.round && last && last > 0) {
    const step = p.roundStep! > 0 ? p.roundStep! : niceStep(last);
    const below = Number((Math.floor(last / step) * step).toPrecision(12));
    bars.forEach((_, i) => { set("Round number above", i, Number((below + step).toPrecision(12))); set("Round number below", i, below); });
  }
  return LEVEL_LINES.map((name) => ({ name, values: out.get(name)! }));
}
