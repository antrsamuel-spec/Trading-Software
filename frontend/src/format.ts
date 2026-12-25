// Display formatting. Data stays in UTC; only these functions convert (D-012).

export type Zone = "America/Chicago" | "America/New_York" | "UTC" | "local";

export const ZONES: { value: Zone; label: string }[] = [
  { value: "America/Chicago", label: "Chicago (CT)" },
  { value: "America/New_York", label: "New York (ET)" },
  { value: "UTC", label: "UTC" },
  { value: "local", label: "Browser local" },
];

function zoneOption(zone: Zone): string | undefined {
  return zone === "local" ? undefined : zone;
}

function part(seconds: number, zone: Zone, options: Intl.DateTimeFormatOptions): string {
  return new Intl.DateTimeFormat("en-CA", { timeZone: zoneOption(zone), hourCycle: "h23", ...options }).format(
    new Date(seconds * 1000),
  );
}

/** "2026-11-09 15:05 CST" in the chosen zone. */
export function formatFull(seconds: number, zone: Zone): string {
  const date = part(seconds, zone, { year: "numeric", month: "2-digit", day: "2-digit" });
  const clock = part(seconds, zone, { hour: "2-digit", minute: "2-digit" });
  const name =
    new Intl.DateTimeFormat("en-US", { timeZone: zoneOption(zone), timeZoneName: "short" })
      .formatToParts(new Date(seconds * 1000))
      .find((p) => p.type === "timeZoneName")?.value ?? "";
  return `${date} ${clock} ${name}`.trim();
}

/** "2026-12-10", for values that belong to a day. */
export const formatDay = (seconds: number): string => new Date(seconds * 1000).toISOString().slice(0, 10);

/** A calendar day in UTC, for tests that work with whole days. */
export const utcDay = (iso: string): string => iso.slice(0, 10);

export function formatIso(iso: string, zone: Zone): string {
  return formatFull(Date.parse(iso) / 1000, zone);
}

const HOUR = 3600, DAY = 86_400;
/** Seconds to add to world time to get the clock of a zone. Clocks change twice a year, at a full hour: one look per day is enough. */
export function zoneClock(zone: Zone): (seconds: number) => number {
  if (zone === "UTC") return () => 0;
  const clock = new Intl.DateTimeFormat("en-US", { timeZone: zoneOption(zone), hourCycle: "h23", year: "numeric", month: "numeric", day: "numeric", hour: "numeric", minute: "numeric" });
  const known = new Map<number, number>();
  const at = (t: number): number => {
    let shift = known.get(t);
    if (shift === undefined) {
      const p = new Map(clock.formatToParts(new Date(t * 1000)).map((x) => [x.type, Number(x.value)]));
      shift = Date.UTC(p.get("year")!, p.get("month")! - 1, p.get("day")!, p.get("hour")!, p.get("minute")!) / 1000 - t;
      known.set(t, shift);
    }
    return shift;
  };
  return (seconds) => { const day = Math.floor(seconds / DAY) * DAY, shift = at(day); return shift === at(day + DAY) ? shift : at(Math.floor(seconds / HOUR) * HOUR); };
}

/** Tick label for the time axis. tickType follows lightweight-charts' TickMarkType (0 year .. 4 seconds). */
export function formatTick(seconds: number, tickType: number, zone: Zone): string {
  // Daily candles are stamped midnight UTC; in America that is still the evening before (F-080). Shorter candles have days of the zone (F-102).
  const days = seconds % DAY === 0 ? "UTC" : zone;
  if (tickType === 0) return part(seconds, days, { year: "numeric" });
  if (tickType === 1) return part(seconds, days, { month: "short" });
  if (tickType === 2) return part(seconds, days, { month: "short", day: "numeric" });
  return part(seconds, zone, { hour: "2-digit", minute: "2-digit" });
}

/** "14:05:30" (or "14:05") in the chosen zone, for the live heatmap's time axis. */
export function formatClock(seconds: number, zone: Zone, withSeconds = true): string {
  return part(seconds, zone, { hour: "2-digit", minute: "2-digit", ...(withSeconds ? { second: "2-digit" } : {}) });
}

export function pricePrecision(tick: number): number {
  // Very small steps are written "1e-7" or "2.5e-7": the power counts too (F-085).
  const [digits, power] = String(tick).split("e") as [string, string?];
  return Math.max(0, (digits.split(".")[1]?.length ?? 0) - Number(power ?? 0));
}

export function money(value: number | null | undefined): string {
  if (value === null || value === undefined || !Number.isFinite(value)) return "n/a";
  const sign = value < 0 ? "-" : "";
  return `${sign}$${Math.abs(value).toLocaleString("en-US", { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;
}

export function percent(value: number | null | undefined, digits = 1): string {
  if (value === null || value === undefined || !Number.isFinite(value)) return "n/a";
  return `${value.toFixed(digits)}%`;
}

export function ratio(value: number | null | undefined, digits = 2): string {
  if (value === null || value === undefined || !Number.isFinite(value)) return "n/a";
  return value.toFixed(digits);
}

/** "3, 5, 8" -> [3, 5, 8]. Throws with a readable message on anything else. */
export function parseNumberList(text: string): number[] {
  const parts = text.split(",").map((s) => s.trim()).filter((s) => s.length > 0);
  const values = parts.map(Number);
  const bad = parts.filter((_, i) => !Number.isFinite(values[i]));
  if (bad.length) throw new Error(`Not a number: ${bad.join(", ")}`);
  return values;
}
