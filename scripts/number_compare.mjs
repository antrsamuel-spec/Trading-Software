/** How the number check (scripts/number_check.mjs) reads a figure off the screen and judges it against the exchange's. */

const UNIT = { K: 1e3, M: 1e6, B: 1e9, T: 1e12 };

/** The figure in a shown text, and the size of one step of its last digit (what rounding may hide). */
export function shown(text) {
  const m = /([+\-−])?\s*\$?\s*(\d[\d,]*)(?:\.(\d+))?\s*([KMBT])?\s*(%)?/.exec(String(text));
  if (!m) return null;
  const [, sign, whole, part = "", unit, percent] = m, scale = (UNIT[unit] ?? 1) / (percent ? 100 : 1);
  const value = Number(`${whole.replaceAll(",", "")}${part ? `.${part}` : ""}`) * scale * (sign && sign !== "+" ? -1 : 1);
  const tidy = (x) => Number(x.toPrecision(12));
  return { value: tidy(value), step: tidy(10 ** -part.length * scale) };
}

/** Whether the shown text is the reference figure, within a share of it (rel) or a fixed amount (abs), plus rounding. */
export function agrees(text, reference, { rel = 0, abs = 0 }) {
  const s = shown(text);
  if (!s || typeof reference !== "number" || !Number.isFinite(reference)) return false;
  return Math.abs(s.value - reference) <= rel * Math.abs(reference) + abs + s.step / 2;
}

/** For proving that the check can fail: the reference of the named figure is made wrong on purpose. */
export const spoil = (name, reference, wrong) => (name !== wrong ? reference : name === "funding" || name === "change" ? reference + 0.02 : reference * 1.01);
