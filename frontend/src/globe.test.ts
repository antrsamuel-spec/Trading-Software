// The News globe's maths and the country rules (D-140).
import { describe, expect, it } from "vitest";

import { countByCountry, countryName, mentions } from "./news/countries";
import { centreOf, project, unproject } from "./news/globe";
import world from "./news/world.json";

const item = (title: string) => ({ title, summary: "" });

describe("globe", () => {
  it("shows the chosen place in the middle and finds it there again", () => {
    for (const v of [{ lon: 10, lat: 25, zoom: 1 }, { lon: -100, lat: -40, zoom: 2 }, { lon: 179, lat: 80, zoom: 1 }]) {
      const mid = unproject(0, 0, v)!;
      expect(mid.lon).toBeCloseTo(v.lon, 6);
      expect(mid.lat).toBeCloseTo(v.lat, 6);
      const p = project(v.lon + 20, v.lat - 10, v), back = unproject(p.x, p.y, v)!;
      expect(p.front).toBe(true);
      expect(((back.lon - (v.lon + 20) + 540) % 360) - 180).toBeCloseTo(0, 6); // 199 degrees east is 161 degrees west
      expect(back.lat).toBeCloseTo(v.lat - 10, 6);
    }
    expect(unproject(0.8, 0.8, { lon: 0, lat: 0, zoom: 1 })).toBeNull();
    expect(project(180, 0, { lon: 0, lat: 0, zoom: 1 }).front).toBe(false);
  });

  it("has the countries, with shapes that cross the date line kept whole", () => {
    const names = world.countries.map((c) => c.name);
    expect(names.length).toBeGreaterThan(200);
    for (const n of ["Germany", "United States of America", "China", "Brazil", "Russia", "Antarctica"]) expect(names).toContain(n);
    const russia = world.countries.find((c) => c.name === "Russia")!;
    // Continuous longitudes: no step of more than 180 degrees inside a ring.
    for (const r of russia.rings) for (let i = 2; i < r.length; i += 2) expect(Math.abs(r[i]! - r[i - 2]!)).toBeLessThan(18000);
    const de = centreOf(world.countries.find((c) => c.name === "Germany")!);
    expect(de.lon).toBeGreaterThan(5); expect(de.lon).toBeLessThan(16); expect(de.lat).toBeGreaterThan(47); expect(de.lat).toBeLessThan(56);
  });
});

describe("countries in headlines", () => {
  it("finds a country by name, people, capital and central bank", () => {
    for (const t of ["Germany's economy shrinks", "German exports fall", "Berlin plans new budget", "Bundesbank warns on growth"]) expect(mentions("Germany", item(t))).toBe(true);
    expect(mentions("United States of America", item("U.S. jobs report beats forecasts"))).toBe(true);
    expect(mentions("United States of America", item("Fed chair speaks at Jackson Hole"))).toBe(true);
    expect(mentions("Japan", item("BOJ holds rates"))).toBe(true);
  });

  it("does not count words that usually mean something else", () => {
    expect(mentions("United States of America", item("Tell us what you think"))).toBe(false);
    expect(mentions("Turkey", item("How to roast a turkey"))).toBe(false);
    expect(mentions("Georgia", item("Georgia governor signs bill"))).toBe(false);
    expect(mentions("Niger", item("Oil spill in the Niger Delta"))).toBe(false);
    expect(mentions("Dominica", item("Dominican Republic holds election"))).toBe(false);
    expect(mentions("Turkey", item("Turkey raises interest rates"))).toBe(true);
  });

  it("counts headlines per country and writes short names out", () => {
    const counts = countByCountry(["Germany", "France", "Japan"], [item("German factory orders"), item("Paris and Berlin agree"), item("Markets calm")]);
    expect([...counts]).toEqual([["Germany", 2], ["France", 1]]);
    expect(countryName("Dem. Rep. Congo")).toBe("DR Congo");
    expect(countryName("Bosnia and Herz.")).toBe("Bosnia and Herzegovina");
    expect(countryName("Germany")).toBe("Germany");
  });
});
