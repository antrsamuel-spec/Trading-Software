/** The US Treasury has no file for a new year until its first trading day (D-201). */
import { afterEach, describe, expect, it, vi } from "vitest";

import { usCurve } from "./economy/sources";

const file = (year: number) => `Date,"2 Yr","10 Yr"\n12/31/${year},4.1,4.3\n01/02/${year},4.0,4.2\n`;

afterEach(() => { vi.useRealTimers(); vi.unstubAllGlobals(); });

describe("US yields in the first days of a year", () => {
  it("reach one year further back, so that a year ago can still be compared", async () => {
    vi.useFakeTimers({ toFake: ["Date"] });
    vi.setSystemTime(new Date("2031-01-02T12:00:00Z"));
    const asked: number[] = [];
    vi.stubGlobal("fetch", async (url: string) => {
      const year = Number(/(\d{4})\.csv/.exec(url)![1]);
      asked.push(year);
      return year === 2031 ? new Response("", { status: 404 }) : new Response(file(year));
    });
    const curve = await usCurve(1);
    expect(asked.sort()).toEqual([2029, 2030, 2031]);
    expect(new Set(curve.days.map((d) => new Date(d.time * 1000).getUTCFullYear()))).toEqual(new Set([2029, 2030]));
  });
});
