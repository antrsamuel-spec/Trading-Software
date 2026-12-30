/** The time zone of every time in the app: the browser's own by default, any zone by search, remembered (brief item 33). */
import { beforeEach, describe, expect, it, vi } from "vitest";

import { findZones, formatFull, loadZone, QUICK_ZONES, saveZone, zoneCity, zoneShort } from "./format";

const winter = Date.UTC(2026, 11, 29, 12) / 1000, summer = Date.UTC(2026, 6, 1, 12) / 1000;

beforeEach(() => {
  const kept = new Map<string, string>();
  vi.stubGlobal("localStorage", { getItem: (k: string) => kept.get(k) ?? null, setItem: (k: string, v: string) => { kept.set(k, v); } });
});

describe("time zones", () => {
  it("starts in the browser's own zone and remembers another one", () => {
    expect(loadZone()).toBe("local");
    saveZone("Europe/Berlin");
    expect(loadZone()).toBe("Europe/Berlin");
    saveZone("Mars/Olympus");
    expect(loadZone()).toBe("local");
  });

  it("writes Berlin times with Berlin's own short names", () => {
    expect(formatFull(winter, "Europe/Berlin")).toBe("2026-12-29 13:00 CET");
    expect(formatFull(summer, "Europe/Berlin")).toBe("2026-07-01 14:00 CEST");
    expect(formatFull(winter, "America/Chicago")).toBe("2026-12-29 06:00 CST");
    expect(zoneShort("UTC", winter)).toBe("UTC");
  });

  it("offers Berlin up front and finds any zone by part of its name", () => {
    expect(QUICK_ZONES).toContain("Europe/Berlin");
    expect(findZones("berl")).toEqual(["Europe/Berlin"]);
    expect(findZones("new york")).toContain("America/New_York");
    expect(findZones("").length).toBeGreaterThan(300);
    expect([zoneCity("America/New_York"), zoneCity("UTC")]).toEqual(["New York", "UTC"]);
  });
});
