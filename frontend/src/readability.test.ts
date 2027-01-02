/** Brief item 34: nothing under 12 px, and text that can be read (WCAG AA, 4.5 to 1) in every theme. */
import { describe, expect, it } from "vitest";

import { cssVariables, PRESETS } from "./theme";

const sheets = Object.entries(import.meta.glob<string>("./**/*.css", { query: "?raw", import: "default", eager: true })).map(([f, css]) => ({ f: f.slice(2), css }));
const lines = sheets.flatMap(({ f, css }) => css.split("\n").map((text, i) => ({ at: `${f}:${i + 1}`, text })));

function contrast(a: string, b: string): number {
  const light = (hex: string) => {
    const [r, g, bl] = [1, 3, 5].map((i) => { const v = parseInt(hex.slice(i, i + 2), 16) / 255; return v <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4; });
    return 0.2126 * r! + 0.7152 * g! + 0.0722 * bl!;
  };
  const [hi, lo] = [light(a), light(b)].sort((x, y) => y - x);
  return (hi! + 0.05) / (lo! + 0.05);
}

describe("text size", () => {
  it("reads every stylesheet", () => {
    expect(sheets.map((s) => s.f).sort()).toEqual(["academy/academy.css", "account/account.css", "legal/legal.css", "styles.css", "welcome/welcome.css"]);
    expect(lines.length).toBeGreaterThan(1500);
  });
  it("is never set below 12 px", () => {
    const small = lines.filter((l) => [...l.text.matchAll(/(?:font-size:\s*|font:\s*(?:[a-z0-9]+\s+)*?)(\d+(?:\.\d+)?)px/g)].some((m) => Number(m[1]) < 12));
    expect(small.map((l) => l.at)).toEqual([]);
  });
  it("is never a share of its surroundings that could fall below that", () => {
    expect(lines.filter((l) => /font-size:\s*(0?\.\d+em|\d\d%|smaller|x-small|xx-small)/.test(l.text)).map((l) => l.at)).toEqual([]);
  });
});

describe("contrast", () => {
  it("does not write words in the faint colour, which is for lines and marks", () => {
    expect(lines.filter((l) => /(^|[;{\s])color:\s*var\(--faint\)/.test(l.text) && !l.text.includes(":disabled")).map((l) => l.at)).toEqual([]);
  });
  for (const theme of PRESETS) {
    it(`${theme.label}: text, quiet text, gains, losses and the accent reach 4.5 to 1`, () => {
      const c = theme.colors, poor: string[] = [];
      for (const ink of ["text", "muted", "accent", "up", "down"] as const)
        for (const ground of ["bg", "surface", "raised"] as const) {
          const ratio = contrast(c[ink], c[ground]);
          if (ratio < 4.5) poor.push(`${ink} on ${ground} ${ratio.toFixed(2)}`);
        }
      expect(poor).toEqual([]);
    });
    it(`${theme.label}: writing on the accent colour reaches it too`, () => {
      const vars = cssVariables(theme.colors);
      expect(contrast(vars["--on-accent"]!, theme.colors.accent)).toBeGreaterThanOrEqual(4.5);
    });
  }
});
