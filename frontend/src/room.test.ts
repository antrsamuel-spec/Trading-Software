import { describe, expect, it } from "vitest";

import { fitHeight } from "./chart/useRoom";

describe("the height of a large drawing in a panel (D-144)", () => {
  it("is the wanted one with plenty of room, lower in a small panel and higher in a tall one", () => {
    expect(fitHeight(620, 50, 460)).toBe(460);
    expect(fitHeight(390, 50, 460)).toBe(322);
    expect(fitHeight(390, 50, 460, 46)).toBe(276);
    expect(fitHeight(1100, 50, 460)).toBe(682);
  });
  it("never becomes too low to read", () => expect(fitHeight(180, 50, 460)).toBe(230));
});
