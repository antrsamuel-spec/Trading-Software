/** The Academy's learning paths (D-194). */
import { describe, expect, it } from "vitest";

import { LESSONS, LESSON_BY_ID } from "./academy/lessons";
import { BASICS, PATHS, pathSections } from "./academy/paths";

describe("learning paths", () => {
  it("name only lessons that exist, by the id they have now", () => {
    const ids = new Set(LESSONS.map((l) => l.id));
    const wrong = [BASICS, ...PATHS.flatMap((p) => p.sections)].flatMap((s) => s.lessons).filter((id) => !ids.has(id));
    expect(wrong).toEqual([]);
    expect(LESSON_BY_ID.size).toBeGreaterThanOrEqual(ids.size);
  });
  it("show no lesson twice, with the basics or without", () => {
    for (const path of PATHS) for (const basics of [true, false]) {
      const all = pathSections(path, basics).flatMap((s) => s.lessons);
      expect(new Set(all).size, path.id).toBe(all.length);
    }
  });
  it("put the basics first where wanted and leave them out where skipped", () => {
    const day = PATHS[0]!;
    expect(pathSections(day, true)[0]!.title).toBe(BASICS.title);
    const without = pathSections(day, false).flatMap((s) => s.lessons);
    expect(BASICS.lessons.filter((id) => without.includes(id))).toEqual([]);
  });
  it("leave out what will not matter for them", () => {
    const all = (id: string) => pathSections(PATHS.find((p) => p.id === id)!, true).flatMap((s) => s.lessons);
    expect(all("day").filter((id) => id.startsWith("q-"))).toEqual([]);
    expect(all("swing")).not.toContain("tape-mastery");
    expect(all("system").length).toBeGreaterThan(all("day").length);
  });
});
