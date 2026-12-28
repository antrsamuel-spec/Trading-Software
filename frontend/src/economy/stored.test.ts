import { afterEach, describe, expect, it, vi } from "vitest";

import { allInflation, allRates, copyOf, debtOf, rateOf, strengthOf, unroll } from "./sources";

const answer = (text: string, status = 200) => Promise.resolve(new Response(text, { status }));
afterEach(() => vi.unstubAllGlobals());

describe("the stored BIS copy", () => {
  it("rebuilds one value per day from the days of change, and leaves a gap a gap", () => {
    const got = unroll({ end: "2026-01-20", changes: [["2026-01-01", 4], ["2026-01-03", 3.75], ["2026-01-05", null], ["2026-01-19", 3.5]] });
    expect(got.map((p) => [new Date(p.time * 1000).getUTCDate(), p.value])).toEqual([[1, 4], [2, 4], [3, 3.75], [4, 3.75], [19, 3.5], [20, 3.5]]);
  });

  it("answers with the dated copy while the BIS is down, and says so", async () => {
    vi.stubGlobal("fetch", () => answer("", 503));
    const rate = await rateOf("US", 10), all = await allRates(), cpi = await allInflation(), eer = await strengthOf("US", 3), debt = await debtOf("US");
    for (const x of [rate, all, cpi, eer, debt]) expect(copyOf(x)).toMatch(/^\d{4}-\d\d-\d\d$/);
    expect(rate.length).toBeGreaterThan(3000);
    expect(all.get("US")!.length).toBeGreaterThan(1000);
    expect(cpi.get("DE")!.length).toBeGreaterThan(0);
    expect(eer.length).toBeGreaterThan(30);
    expect(debt.get("G")!.length).toBeGreaterThan(0);
  });

  it("goes back to the live answer as soon as there is one", async () => {
    vi.stubGlobal("fetch", () => answer("FREQ,REF_AREA,TIME_PERIOD,OBS_VALUE\nD,JP,2026-12-01,0.75\n"));
    const rate = await rateOf("JP", 3);
    expect(rate.map((p) => p.value)).toEqual([0.75]);
    expect(copyOf(rate)).toBeNull();
  });

  it("keeps the error when the copy has nothing for the question", async () => {
    vi.stubGlobal("fetch", () => answer("", 503));
    await expect(rateOf("ZZ", 10)).rejects.toThrow("The BIS answered with an error (503).");
  });
});
