/** Named templates of a settings box (D-181). */
import { afterEach, describe, expect, it, vi } from "vitest";

import { kindOf, removeTemplate, saveTemplate, templatesFor, TEMPLATES_KEY } from "./chart/templates";
import { tapeModel } from "./chart/tapeSettings";
import { stageModel } from "./chart/stage";

const storage = () => { const kept = new Map<string, string>(); vi.stubGlobal("localStorage", { getItem: (k: string) => kept.get(k) ?? null, setItem: (k: string, v: string) => { kept.set(k, v); } }); return kept; };
afterEach(() => vi.unstubAllGlobals());

describe("settings templates", () => {
  it("keeps what was saved for one kind of box, apart from the others", () => {
    storage();
    saveTemplate(tapeModel, "Large only", { "tape.min": 50000 });
    expect(templatesFor(tapeModel)).toEqual([["Large only", { "tape.min": 50000 }]]);
    expect(templatesFor(stageModel)).toEqual([]);
    expect(kindOf(tapeModel)).not.toBe(kindOf(stageModel));
  });
  it("replaces one of the same name, removes it, and keeps no more than twenty", () => {
    storage();
    saveTemplate(tapeModel, "a", { "tape.min": 500 });
    saveTemplate(tapeModel, "  a  ", { "tape.min": 1000 });
    expect(templatesFor(tapeModel)).toEqual([["a", { "tape.min": 1000 }]]);
    removeTemplate(tapeModel, "a");
    expect(templatesFor(tapeModel)).toEqual([]);
    for (let i = 0; i < 25; i++) saveTemplate(tapeModel, `t${i}`, {});
    expect(templatesFor(tapeModel)).toHaveLength(20);
    saveTemplate(tapeModel, "   ", {});
    expect(templatesFor(tapeModel)).toHaveLength(20);
  });
  it("drops what does not fit, and survives a broken record", () => {
    const kept = storage();
    kept.set(TEMPLATES_KEY, JSON.stringify({ [kindOf(tapeModel)]: { x: { "tape.min": -4, "tape.merge": "7", other: true }, y: "junk" } }));
    expect(templatesFor(tapeModel)).toEqual([["x", {}], ["y", {}]]);
    kept.set(TEMPLATES_KEY, "{broken");
    expect(templatesFor(tapeModel)).toEqual([]);
  });
});
