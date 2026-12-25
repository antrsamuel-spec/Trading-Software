/** Ships in the Baltic Sea right now (D-144), from the open radio stations of Finland's traffic agency. Pleasure craft, the
 * military and the police are left out: this is about trade. */
export type ShipKind = "tanker" | "cargo" | "passenger" | "other";
export interface Ship {
  mmsi: number; name: string; kind: ShipKind; lon: number; lat: number;
  /** Knots; null when not sent. */ speed: number | null; course: number | null; status: string; moving: boolean;
  /** Metres; null when not sent. */ length: number | null; draught: number | null;
  destination: string; arrival: string; seen: number;
}
export const KINDS: Record<ShipKind, string> = { tanker: "Tanker", cargo: "Cargo", passenger: "Passenger", other: "Tugs, pilots, fishing" };

const STATUS: Record<number, string> = { 0: "Under way", 1: "At anchor", 2: "Not under command", 3: "Restricted", 4: "Limited by depth", 5: "In port", 6: "Aground", 7: "Fishing", 8: "Under sail" };
const kindOf = (type: number): ShipKind | null => {
  const ten = Math.floor(type / 10);
  if (ten === 8) return "tanker"; if (ten === 7) return "cargo"; if (ten === 6 || ten === 4) return "passenger";
  return [30, 31, 32, 33, 34, 50, 52, 53, 54].includes(type) || ten === 9 ? "other" : null;
};
const MONTHS = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];
/** The expected arrival is packed into one number: month, day, hour, minute. */
export function arrivalOf(eta: number): string {
  const month = (eta >> 16) & 15, day = (eta >> 11) & 31, hour = (eta >> 6) & 31, minute = eta & 63;
  return month >= 1 && month <= 12 && day ? `${day} ${MONTHS[month - 1]}${hour < 24 && minute < 60 ? ` ${String(hour).padStart(2, "0")}:${String(minute).padStart(2, "0")}` : ""}` : "";
}

interface Where { features?: { mmsi: number; geometry: { coordinates: [number, number] }; properties: { sog: number; cog: number; navStat: number; heading: number; timestampExternal: number } }[] }
interface Who { mmsi: number; name?: string; shipType: number; draught: number; destination?: string; eta: number; referencePointA: number; referencePointB: number }

/** Joins the two lists the service publishes: where each ship is, and what it is. Signals older than half an hour are left out. */
export function readShips(where: Where, who: readonly Who[], now: number): Ship[] {
  const known = new Map(who.map((w) => [w.mmsi, w]));
  return (where.features ?? []).flatMap((f): Ship[] => {
    const w = known.get(f.mmsi), kind = w ? kindOf(w.shipType) : null, p = f.properties, [lon, lat] = f.geometry.coordinates;
    if (!w || !kind || !Number.isFinite(lon) || !Number.isFinite(lat) || Math.abs(lat) > 90 || now - p.timestampExternal > 1_800_000) return [];
    // 102.3 stands for "not sent", and no ship here goes faster than 45 knots: then its satellite navigation was jammed.
    const speed = p.sog < 45 ? p.sog : null, moving = (speed ?? 0) > 0.5, length = w.referencePointA + w.referencePointB;
    return [{
      mmsi: f.mmsi, name: w.name?.trim() || `Ship ${f.mmsi}`, kind, lon, lat, speed, moving, course: p.heading < 360 ? p.heading : p.cog < 360 ? p.cog : null,
      status: STATUS[p.navStat] ?? (moving ? "Under way" : "Not sent"), length: length || null, draught: w.draught ? w.draught / 10 : null,
      destination: w.destination?.trim() ?? "", arrival: arrivalOf(w.eta), seen: p.timestampExternal,
    }];
  });
}
