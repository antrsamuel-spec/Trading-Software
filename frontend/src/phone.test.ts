import { describe, expect, it } from "vitest";

import { swipeOf, turn } from "./terminal/phone";

describe("one window at a time on a phone", () => {
  it("goes to the next or the one before, round and round", () => {
    expect(turn([0, 2, 3], 2, 1)).toBe(3);
    expect(turn([0, 2, 3], 3, 1)).toBe(0);
    expect(turn([0, 2, 3], 0, -1)).toBe(3);
    expect(turn([4], 4, 1)).toBe(4);
    expect(turn([0, 2], 9, 1)).toBe(0);
  });
  it("reads a sideways drag as a swipe, and leaves scrolling and taps alone", () => {
    expect(swipeOf(-80, 10)).toBe(1);
    expect(swipeOf(80, -10)).toBe(-1);
    expect(swipeOf(30, 0)).toBe(0);
    expect(swipeOf(80, 60)).toBe(0);
  });
});
