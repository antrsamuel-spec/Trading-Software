import { beforeEach, describe, expect, it } from "vitest";

import { addRow, brokenAt, canonical, chain, combinations, currentQuestion, fingerprint, question, questions, requiredT, setTried, setupRule, sha256, sharpeT, startQuestion, trialLog, triedWith, TRIALS_KEY, type Row } from "./trials";

const store = new Map<string, string>();
let full = false;
(globalThis as unknown as { localStorage: unknown }).localStorage = {
  getItem: (k: string) => store.get(k) ?? null, removeItem: (k: string) => store.delete(k),
  setItem: (k: string, v: string) => { if (full) throw new Error("full"); store.set(k, v); },
};
beforeEach(() => { full = false; store.clear(); store.set(TRIALS_KEY, "[]"); question(); });

const setup = { strategy: "sma_crossover", params: { fast: 10, slow: 30 }, selection: { symbol: "BTCUSDT", interval: "5m", days: 20 }, risk: null };

describe("research log", () => {
  it("computes SHA-256 exactly, for every padding length", async () => {
    const real = async (x: string) => [...new Uint8Array(await crypto.subtle.digest("SHA-256", new TextEncoder().encode(x)))].map((b) => b.toString(16).padStart(2, "0")).join("");
    for (const t of ["", "abc", "Grüße €", "x".repeat(1000)]) expect(sha256(t)).toBe(await real(t));
    for (let n = 50; n < 130; n++) expect(sha256("a".repeat(n))).toBe(await real("a".repeat(n)));
    expect(fingerprint({ a: 1 })).toBe("015abd7f5cc5"); // the same as in lesson 8.7
  });

  it("gives the same fingerprint to the same rule only", () => {
    expect(canonical({ b: 1, a: [2, null], c: null })).toBe('{"a":[2,null],"b":1}');
    const a = fingerprint(setupRule(setup));
    expect(fingerprint(setupRule({ ...setup, params: { slow: 30, fast: 10 }, selection: { ...setup.selection, days: 90 } as never }))).toBe(a);
    for (const other of [{ ...setup, params: { fast: 11, slow: 30 } }, { ...setup, selection: { symbol: "ETHUSDT", interval: "5m" } }, { ...setup, risk: { stop_mode: "atr" } as never }]) {
      expect(fingerprint(setupRule(other))).not.toBe(a);
    }
    expect(fingerprint(setupRule(setup, "v2"))).not.toBe(a);
    // The optimizer names risk settings "risk.x": the same rule as one typed into the risk form.
    const risk = { stop_mode: "atr", target_value: 2 } as never;
    expect(fingerprint(setupRule({ ...setup, risk, params: { ...setup.params, "risk.target_value": 3 } }))).toBe(fingerprint(setupRule({ ...setup, risk: { stop_mode: "atr", target_value: 3 } as never })));
  });

  it("raises the bar like the engine does", () => {
    for (const [n, t] of [[1, 1.95996], [5, 2.57583], [20, 3.02334], [100, 3.48076], [1000, 4.05563], [100000, 5.02631]] as const) expect(requiredT(n)).toBeCloseTo(t, 4);
    expect(sharpeT(1, "2025-01-01T00:00:00Z", "2029-01-01T00:00:00Z")).toBeCloseTo(2, 2);
    expect(sharpeT(null, "2025-01-01", "2026-01-01")).toBeNull();
  });

  it("counts different rules once and starts again with a new question", () => {
    expect(question().tried).toBe(0);
    addRow("backtest", "one", ["a"]);
    addRow("backtest", "again", ["a"]);
    addRow("optimize", "grid", ["a", "b", "c"]);
    expect(question().tried).toBe(3);
    expect(triedWith(question(), ["c"])).toBe(3);
    expect(triedWith(question(), ["d"])).toBe(4);
    setTried(10);
    addRow("signal", "s", ["d"]);
    expect(question().tried).toBe(11);
    setTried(2); // never below what the log knows
    expect(question().tried).toBe(4);
    addRow("lock", "l", ["e"]);
    expect(question().tried).toBe(5); // counts from the lock
    expect(question().lock?.rules).toEqual(["e"]);
    startQuestion("");
    expect([question().name, question().tried, question().lock]).toEqual(["Question 2", 0, null]);
    expect(questions(trialLog())[0]!.tried).toBe(5); // the old question stays in the log
    expect(brokenAt(trialLog())).toBeNull();
  });

  it("shows a removed or changed row", () => {
    let log: Row[] = [];
    for (const x of ["a", "b", "c"]) log = chain(log, { at: 1, kind: "backtest", text: x, rules: [x], n: 0 });
    expect(brokenAt(log)).toBeNull();
    expect(brokenAt(log.filter((_, i) => i !== 0))).toBe(0);
    expect(brokenAt(log.map((r, i) => (i === 1 ? { ...r, text: "z" } : r)))).toBe(1);
  });

  it("takes over the old counter, survives a full or broken store", () => {
    store.clear(); store.set("research.trials", "8");
    expect(question().tried).toBe(7);
    expect(store.has("research.trials")).toBe(false);
    full = true;
    addRow("backtest", "x", ["q"]);
    expect(question().tried).toBe(8); // still counted while the page is open
    full = false;
    store.set(TRIALS_KEY, "{broken");
    expect(question().tried).toBe(0);
    expect(currentQuestion([]).name).toBe("Question 1");
  });

  it("lists every combination of a grid", () => {
    expect(combinations({ a: [1, 2], b: [3] })).toEqual([{ a: 1, b: 3 }, { a: 2, b: 3 }]);
  });
});
