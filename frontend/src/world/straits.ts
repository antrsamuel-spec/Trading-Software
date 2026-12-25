/** Straits and canals (D-144): how many ships and tankers pass, from the IMF's PortWatch. It counts ships from their radio
 * signals, publishes once a week and corrects later. Pure part: sums and comparisons. */
import type { Point } from "../economy/measures";

export interface Strait { id: string; name: string; lon: number; lat: number; about: string }
export interface DayRow { date: string; id: string; tankers: number; ships: number }
export interface Traffic { strait: Strait; until: string; ships: Counted; tankers: Counted }
/** Averages over seven days: now, the seven days before, and the same weekdays a year earlier. `weeks`: the last half year. */
export interface Counted { now: number; week: number | null; year: number | null; weeks: number[] }

const strait = (n: number, name: string, lon: number, lat: number, about = ""): Strait => ({ id: `chokepoint${n}`, name, lon, lat, about });
/** The 28 places PortWatch counts, with its own coordinates (25 December 2026). The texts are ours. */
export const STRAITS: Strait[] = [
  strait(6, "Strait of Hormuz", 56.86, 26.297, "The only way out of the Gulf by sea. In 2024 about a fifth of the oil the world used passed here, and much of its liquefied gas."),
  strait(5, "Strait of Malacca", 102.665, 1.517, "The main way between the Indian Ocean and East Asia, most of China's and Japan's oil included."),
  strait(1, "Suez Canal", 32.437, 30.593, "The short way between Asia and Europe. Without it ships sail around Africa, which takes one to two weeks longer."),
  strait(4, "Bab el-Mandeb", 43.35, 12.789, "The southern gate of the Red Sea: whoever takes the Suez Canal must pass here."),
  strait(7, "Cape of Good Hope", 20.883, -34.927, "The way around Africa. It gets busier when ships avoid the Red Sea."),
  strait(2, "Panama Canal", -79.767, 9.121, "Between the Atlantic and the Pacific. Its locks need fresh water, so a drought means fewer ships."),
  strait(3, "Bosporus", 29.092, 41.169, "The only way out of the Black Sea: Russian and Kazakh oil, Ukrainian and Russian grain."),
  strait(10, "Oresund", 12.851, 55.508, "Between the Baltic Sea and the North Sea. Russia's oil from its Baltic ports passes here or through the Great Belt next to it."),
  strait(8, "Strait of Gibraltar", -5.755, 35.942, "Between the Atlantic and the Mediterranean."),
  strait(9, "Strait of Dover", 1.506, 51.03, "Between the North Sea and the Atlantic, one of the busiest stretches of sea in the world."),
  strait(11, "Taiwan Strait", 119.831, 24.724, "The usual way between the ports of China, Japan and Korea and the south."),
  strait(12, "Korea Strait", 129.209, 34.131, "Between Korea and Japan."),
  strait(13, "Tsugaru Strait", 140.353, 41.328, "Through the north of Japan, on the way from Asia to North America."),
  strait(14, "Luzon Strait", 121.352, 20.489, "From the South China Sea to the Pacific."),
  strait(15, "Lombok Strait", 115.801, -8.419, "Deep water for ships too large for Malacca, such as those with Australian iron ore."),
  strait(20, "Makassar Strait", 119.257, 0.352, "The way north from Lombok."),
  strait(19, "Sunda Strait", 105.775, -5.967, "Between Sumatra and Java."),
  strait(16, "Ombai Strait", 125.091, -8.399), strait(17, "Bohai Strait", 120.9, 38.373, "The way to the ports of northern China."), strait(18, "Torres Strait", 142.248, -9.863),
  strait(21, "Strait of Magellan", -69.595, -52.64, "The way around South America."), strait(22, "Yucatan Channel", -85.647, 21.815, "From the Gulf of Mexico to the Caribbean."),
  strait(23, "Windward Passage", -73.698, 19.986), strait(24, "Mona Passage", -67.711, 18.449), strait(25, "Balabac Strait", 117.115, 7.414), strait(27, "Mindoro Strait", 120.403, 12.468),
  strait(26, "Bering Strait", -165.55, 65.966), strait(28, "Kerch Strait", 36.544, 45.267, "Between the Sea of Azov and the Black Sea."),
];

/** The word for a strait in commands: "Strait of Hormuz" is HORMUZ. */
export const wordOf = (s: Strait): string => s.name.split(" ").find((w) => !/^(strait|of|canal|passage|channel|bab)$/i.test(w))!.replace("el-", "").toUpperCase();

const DAY_MS = 86_400_000;
export const dayBefore = (date: string, days: number): string => new Date(Date.parse(`${date}T00:00:00Z`) - days * DAY_MS).toISOString().slice(0, 10);

/** One line per strait. `rows`: every day of the last half year and the week a year ago, in any order. */
export function traffic(rows: readonly DayRow[]): Traffic[] {
  const days = new Map<string, Map<string, DayRow>>();
  for (const r of rows) { const m = days.get(r.id) ?? new Map<string, DayRow>(); m.set(r.date, r); days.set(r.id, m); }
  return STRAITS.flatMap((s) => {
    const m = days.get(s.id);
    if (!m?.size) return [];
    const until = [...m.keys()].reduce((a, b) => (a > b ? a : b));
    /** The average of the seven days that end `back` days before the last; null when fewer than five are there. */
    const mean = (back: number, of: (r: DayRow) => number): number | null => {
      const v = Array.from({ length: 7 }, (_, i) => m.get(dayBefore(until, back + i))).filter((r): r is DayRow => !!r).map(of);
      return v.length >= 5 ? v.reduce((a, b) => a + b, 0) / v.length : null;
    };
    const count = (of: (r: DayRow) => number): Counted | null => {
      const now = mean(0, of);
      if (now === null) return null;
      const weeks = Array.from({ length: 26 }, (_, k) => mean((25 - k) * 7, of)).filter((v): v is number => v !== null);
      return { now, week: mean(7, of), year: mean(364, of), weeks };
    };
    const ships = count((r) => r.ships), tankers = count((r) => r.tankers);
    return ships && tankers ? [{ strait: s, until, ships, tankers }] : [];
  });
}
/** Seven-day averages of one strait day by day, for its chart. */
export function smooth(rows: readonly DayRow[], of: (r: DayRow) => number): Point[] {
  const sorted = [...rows].sort((a, b) => (a.date < b.date ? -1 : 1)), out: Point[] = [];
  let sum = 0;
  sorted.forEach((r, i) => {
    sum += of(r) - (i >= 7 ? of(sorted[i - 7]!) : 0);
    if (i >= 6) out.push({ time: Date.parse(`${r.date}T00:00:00Z`) / 1000, value: sum / 7 });
  });
  return out;
}
