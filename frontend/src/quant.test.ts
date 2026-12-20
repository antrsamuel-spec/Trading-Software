import katex from "katex";
import { describe, expect, it } from "vitest";

import { DRILLS, normCdf } from "./academy/drills";
import { EXAMS, LESSONS } from "./academy/lessons";
import { inline, mdBlocks, parseLesson, type Exercise } from "./academy/parse";

const round2 = (x: number) => Number(x.toFixed(2));

/** Every piece of Markdown in a lesson: step text, callouts, deeper notes, exercise tasks, quiz. */
function texts(): { where: string; text: string }[] {
  const out: { where: string; text: string }[] = [];
  for (const l of LESSONS) {
    for (const s of l.steps) for (const b of s.blocks) if ("text" in b && b.kind !== "chart" && b.kind !== "tour") out.push({ where: `${l.id} / ${s.title}`, text: b.text });
    for (const q of l.quiz) out.push({ where: `${l.id} / quiz`, text: [q.prompt, q.explain, ...q.choices].join("\n") });
  }
  return out;
}

function formulas(): { where: string; tex: string; display: boolean }[] {
  const out: { where: string; tex: string; display: boolean }[] = [];
  for (const { where, text } of texts()) {
    for (const node of mdBlocks(text)) {
      if (node.t === "math") { out.push({ where, tex: node.tex, display: true }); continue; }
      const parts = node.t === "table" ? [...node.head, ...node.rows.flat()] : node.t === "ul" || node.t === "ol" ? node.items : "text" in node ? [node.text] : [];
      for (const p of parts) for (const tok of inline(p)) if (tok.t === "math") out.push({ where, tex: tok.v, display: false });
    }
  }
  return out;
}

describe("quant track formulas and exercises (D-110)", () => {
  it("every formula in every lesson renders without a KaTeX error", () => {
    const all = formulas();
    expect(all.length).toBeGreaterThan(150);
    for (const f of all) {
      expect(() => katex.renderToString(f.tex, { displayMode: f.display, throwOnError: true, strict: "error" }), `${f.where}: ${f.tex}`).not.toThrow();
    }
  });

  it("parses inline and displayed maths, and leaves dollar prices alone", () => {
    expect(inline("costs $50 and $60")).toEqual([{ t: "text", v: "costs $50 and $60" }]);
    expect(inline("is \\( x^2 \\) here")).toEqual([{ t: "text", v: "is " }, { t: "math", v: "x^2" }, { t: "text", v: " here" }]);
    expect(mdBlocks("$$ a + b $$")).toEqual([{ t: "math", tex: "a + b" }]);
    expect(mdBlocks("$$\n\\frac{1}{2}\n$$\nafter")).toEqual([{ t: "math", tex: "\\frac{1}{2}" }, { t: "p", text: "after" }]);
  });

  it("parses an exercise block and rejects one without checks", () => {
    const src = (body: string) => `---\nid: x\ntrack: q1\norder: 1\ntitle: T\nminutes: 1\nscope: general\nsummary: S\n---\n# Step\n:::exercise ex-one My task\nDo it.\n${body}\n:::\n`;
    const lesson = parseLesson(src("~~~starter\n# comment, not a step\nx = 1\n~~~solution\nx = 2\n~~~check\nassert x == 2, \"x should be 2\""));
    const ex = lesson.steps[0]!.blocks[0] as Exercise;
    expect(ex).toMatchObject({ kind: "exercise", id: "ex-one", title: "My task", text: "Do it.", starter: "# comment, not a step\nx = 1", solution: "x = 2" });
    expect(lesson.steps).toHaveLength(1);
    expect(() => parseLesson(src("~~~starter\nx = 1\n~~~solution\nx = 2"))).toThrow(/~~~check/);
  });

  it("the quant track has ten lessons with exercises, a final test, and working drills", () => {
    const q1 = LESSONS.filter((l) => l.track === "q1");
    expect(q1).toHaveLength(10);
    const exercises = q1.flatMap((l) => l.steps.flatMap((s) => s.blocks.filter((b) => b.kind === "exercise")));
    expect(exercises.length).toBeGreaterThanOrEqual(18);
    for (const l of q1) expect(l.quiz.length, l.id).toBeGreaterThanOrEqual(5);
    const exam = EXAMS.get("q1")!;
    expect(exam.questions.length + exam.drills.length).toBeGreaterThanOrEqual(25);
    // Drills give sensible numbers: Kelly is 0 without an edge, the log return of no move is 0.
    const fixed = (v: number) => () => v;
    expect(DRILLS.kelly!.make(fixed(0)).answer).toBe(0);                  // p = 45 %, b = 0.8: no edge
    expect(DRILLS["log-return"]!.make(fixed(0)).answer).toBe(Math.round(Math.log(30 / 50) * 1e4) / 1e4);  // 50 → round(50 × 0.6)
  });

  it("Quant 2 has ten lessons, exercises, a final test and correct drills (D-111)", () => {
    const q2 = LESSONS.filter((l) => l.track === "q2");
    expect(q2).toHaveLength(10);
    expect(q2.flatMap((l) => l.steps.flatMap((s) => s.blocks.filter((b) => b.kind === "exercise"))).length).toBeGreaterThanOrEqual(18);
    for (const l of q2) expect(l.quiz.length, l.id).toBeGreaterThanOrEqual(5);
    const exam = EXAMS.get("q2")!;
    expect(exam.questions.length + exam.drills.length).toBeGreaterThanOrEqual(25);
    for (const d of exam.drills) expect(DRILLS[d], d).toBeDefined();
    const fixed = (v: number) => () => v;
    // Known values: t = 1.0 gives p = 31.7 %; normCdf matches the table at 1.96.
    expect(DRILLS["p-value"]!.make(fixed(0)).answer).toBe(31.7);
    expect(Math.abs(normCdf(1.96) - 0.975)).toBeLessThan(1e-4);
    expect(normCdf(0)).toBeCloseTo(0.5, 7);
    expect(DRILLS.bonferroni!.make(fixed(0)).answer).toBe(0.5);           // 5 % ÷ 10
    expect(DRILLS.beta!.make(fixed(0)).answer).toBe(0.2);                 // 0.2 × 30 ÷ 30
    expect(DRILLS.shrink!.make(fixed(0)).answer).toBe(round2(0.09 / 1.09)); // SR 1, 1 year, prior spread 0.3
    expect(DRILLS["sample-size"]!.make(fixed(0)).answer).toBe(Math.round(7.84 * (0.8 / 0.05) ** 2));
  });

  it("Quant 3 has ten lessons, exercises, a final test and correct drills (D-112)", () => {
    const q3 = LESSONS.filter((l) => l.track === "q3");
    expect(q3).toHaveLength(10);
    expect(q3.flatMap((l) => l.steps.flatMap((s) => s.blocks.filter((b) => b.kind === "exercise"))).length).toBeGreaterThanOrEqual(18);
    for (const l of q3) expect(l.quiz.length, l.id).toBeGreaterThanOrEqual(5);
    const exam = EXAMS.get("q3")!;
    expect(exam.questions.length + exam.drills.length).toBeGreaterThanOrEqual(25);
    for (const d of exam.drills) expect(DRILLS[d], d).toBeDefined();
    const fixed = (v: number) => () => v;
    expect(DRILLS["half-life"]!.make(fixed(0)).answer).toBe(1);                // φ = 0.5: one step
    expect(DRILLS["ar-forecast"]!.make(fixed(0)).answer).toBe(1.5);            // 0 + 0.5 × 3
    expect(DRILLS["ewma-update"]!.make(fixed(0)).answer).toBe(round2(0.9 * 1 + 0.1 * 64));  // r = −8
    expect(DRILLS["garch-long-run"]!.make(fixed(0)).answer).toBe(1);           // long-run variance 1 %²
    expect(DRILLS["garch-forecast"]!.make(fixed(0)).answer).toBe(round2(2 + 0.9 * 4));
    expect(DRILLS["vol-scale"]!.make(fixed(0)).answer).toBe(2.6);                // 1 % × √7
  });

  it("Quant 4 has ten lessons, exercises, a final test and correct drills (D-113)", () => {
    const q4 = LESSONS.filter((l) => l.track === "q4");
    expect(q4).toHaveLength(10);
    expect(q4.flatMap((l) => l.steps.flatMap((s) => s.blocks.filter((b) => b.kind === "exercise"))).length).toBeGreaterThanOrEqual(18);
    for (const l of q4) expect(l.quiz.length, l.id).toBeGreaterThanOrEqual(5);
    const exam = EXAMS.get("q4")!;
    expect(exam.questions.length + exam.drills.length).toBeGreaterThanOrEqual(25);
    for (const d of exam.drills) expect(DRILLS[d], d).toBeDefined();
    const fixed = (v: number) => () => v;
    expect(DRILLS["gbm-median"]!.make(fixed(0)).answer).toBe(-2);             // 0 − 0.2² / 2
    expect(DRILLS["put-call-parity"]!.make(fixed(0)).answer).toBe(5);         // 5 − 80 + 80
    expect(DRILLS["risk-neutral"]!.make(fixed(0)).answer).toBe(0.5);          // u = 1.05, d = 0.95
    expect(DRILLS["delta-hedge"]!.make(fixed(0)).answer).toBe(0.2);           // 2 × 0.10
    expect(DRILLS["funding-annual"]!.make(fixed(0)).answer).toBe(round2(0.005 * 3 * 365));
  });

  it.each([["q1", 31], ["q2", 31], ["q3", 30], ["q4", 29]])("%s uses the deeper format: worked steps, hand problems, three exercises per lesson (D-115 to D-118)", (track, minEx) => {
    const ls = LESSONS.filter((l) => l.track === track);
    expect(ls).toHaveLength(10);
    expect(ls.flatMap((l) => l.steps.flatMap((s) => s.blocks.filter((b) => b.kind === "exercise"))).length).toBeGreaterThanOrEqual(minEx);
    for (const l of ls) {
      expect(l.minutes, `${l.id}: study time`).toBeGreaterThanOrEqual(45);
      expect(l.steps.some((s) => s.title === "Putting it together"), `${l.id}: worked example`).toBe(true);
      expect(l.steps.some((s) => s.title === "Work it by hand"), `${l.id}: hand problems`).toBe(true);
    }
  });

  it("Quant 8 has seven lessons on documented edges, with evidence, exercises, a final test and correct drills (D-133)", () => {
    const q8 = LESSONS.filter((l) => l.track === "q8");
    expect(q8.map((l) => l.id)).toEqual(["q-trend", "q-carry", "q-xs-momentum", "q-breadth", "q-two-legs", "q-margin-sim", "q-locked-rules"]);
    expect(q8.flatMap((l) => l.steps.flatMap((s) => s.blocks.filter((b) => b.kind === "exercise"))).length).toBeGreaterThanOrEqual(21);
    for (const l of q8) {
      expect(l.quiz.length, l.id).toBeGreaterThanOrEqual(5);
      expect(l.minutes, `${l.id}: study time`).toBeGreaterThanOrEqual(45);
      expect(l.steps.some((s) => s.title === "Putting it together"), `${l.id}: worked example`).toBe(true);
      expect(l.steps.some((s) => s.title === "Work it by hand"), `${l.id}: hand problems`).toBe(true);
    }
    const exam = EXAMS.get("q8")!;
    expect(exam.questions.length + exam.drills.length).toBeGreaterThanOrEqual(25);
    const fixed = (v: number) => () => v;
    expect(DRILLS["custody-loss"]!.make(fixed(0)).answer).toBe(0.06);        // 20 % × 1 % × 30 %
    expect(DRILLS["tax-reserve"]!.make(fixed(0)).answer).toBe(131.88);       // 500 × 26.375 %
    expect(DRILLS["vol-weight"]!.make(fixed(0)).answer).toBe(20);            // 10 ÷ 50
    expect(DRILLS["carry-days"]!.make(fixed(0)).answer).toBe(5.3);           // 0.08 ÷ 0.015
    expect(DRILLS["turnover-cost"]!.make(fixed(0)).answer).toBe(0.21);       // 0.2 × 0.02 × 52
    expect(DRILLS["short-liquidation"]!.make(fixed(0)).answer).toBe(149.25); // 150 ÷ 1.005
  });

  it("Quant 7 has ten deeper lessons with hand problems, exercises, a final test and correct drills (D-120)", () => {
    const q7 = LESSONS.filter((l) => l.track === "q7");
    expect(q7).toHaveLength(10);
    expect(q7.flatMap((l) => l.steps.flatMap((s) => s.blocks.filter((b) => b.kind === "exercise"))).length).toBeGreaterThanOrEqual(29);
    for (const l of q7) {
      expect(l.quiz.length, l.id).toBeGreaterThanOrEqual(5);
      expect(l.minutes, `${l.id}: study time`).toBeGreaterThanOrEqual(45);
      expect(l.steps.some((s) => s.title === "Putting it together"), `${l.id}: worked example`).toBe(true);
      expect(l.steps.some((s) => s.title === "Work it by hand"), `${l.id}: hand problems`).toBe(true);
    }
    const exam = EXAMS.get("q7")!;
    expect(exam.questions.length + exam.drills.length).toBeGreaterThanOrEqual(25);
    for (const d of exam.drills) expect(DRILLS[d], d).toBeDefined();
    const fixed = (v: number) => () => v;
    expect(DRILLS["roll-spread"]!.make(fixed(0)).answer).toBe(0.2);          // covariance −0.01
    expect(DRILLS["sqrt-impact"]!.make(fixed(0)).answer).toBe(0.1);          // 2 % × √0.0025
    expect(DRILLS["kyle-impact"]!.make(fixed(0)).answer).toBe(0.5);          // 0.01 × 50
    expect(DRILLS["gm-spread"]!.make(fixed(0)).answer).toBe(0.2);            // 0.1 × 2
    expect(DRILLS["reservation-price"]!.make(fixed(0)).answer).toBe(100.5);  // 100 − (−5) × 0.1 × 1
    expect(DRILLS["min-sharpe"]!.make(fixed(0)).answer).toBe(25);            // (2 / 0.4)²
  });

  it("Quant 6 has ten deeper lessons with hand problems, exercises, a final test and correct drills (D-119)", () => {
    const q6 = LESSONS.filter((l) => l.track === "q6");
    expect(q6).toHaveLength(10);
    expect(q6.flatMap((l) => l.steps.flatMap((s) => s.blocks.filter((b) => b.kind === "exercise"))).length).toBeGreaterThanOrEqual(29);
    for (const l of q6) {
      expect(l.quiz.length, l.id).toBeGreaterThanOrEqual(5);
      expect(l.minutes, `${l.id}: study time`).toBeGreaterThanOrEqual(45);
      expect(l.steps.some((s) => s.title === "Putting it together"), `${l.id}: worked example`).toBe(true);
      expect(l.steps.some((s) => s.title === "Work it by hand"), `${l.id}: hand problems`).toBe(true);
    }
    const exam = EXAMS.get("q6")!;
    expect(exam.questions.length + exam.drills.length).toBeGreaterThanOrEqual(25);
    for (const d of exam.drills) expect(DRILLS[d], d).toBeDefined();
    const fixed = (v: number) => () => v;
    expect(DRILLS["ridge-1d"]!.make(fixed(0)).answer).toBe(Number((10 / 60).toFixed(3)));      // Σxy 10, Σx² 50, λ 10
    expect(DRILLS.precision!.make(fixed(0)).answer).toBe(66.7);                     // 10 of 15
    expect(DRILLS["fundamental-law"]!.make(fixed(0)).answer).toBe(0.02);            // 0.01 × √4
    expect(DRILLS["corr-distance"]!.make(fixed(0)).answer).toBe(Number(Math.sqrt(3.8).toFixed(3))); // ρ = −0.9
    expect(DRILLS["ic-tstat"]!.make(fixed(0)).answer).toBe(round2(0.01 * Math.sqrt(198 / 0.9999)));
  });

  it("Quant 5 has ten deeper lessons with hand problems, exercises, a final test and correct drills (D-114)", () => {
    const q5 = LESSONS.filter((l) => l.track === "q5");
    expect(q5).toHaveLength(10);
    expect(q5.flatMap((l) => l.steps.flatMap((s) => s.blocks.filter((b) => b.kind === "exercise"))).length).toBeGreaterThanOrEqual(28);
    for (const l of q5) {
      expect(l.quiz.length, l.id).toBeGreaterThanOrEqual(5);
      expect(l.minutes, `${l.id}: study time`).toBeGreaterThanOrEqual(45);
      expect(l.steps.some((s) => s.title === "Work it by hand"), `${l.id}: hand problems`).toBe(true);
    }
    const exam = EXAMS.get("q5")!;
    expect(exam.questions.length + exam.drills.length).toBeGreaterThanOrEqual(25);
    for (const d of exam.drills) expect(DRILLS[d], d).toBeDefined();
    const fixed = (v: number) => () => v;
    expect(DRILLS.diversification!.make(fixed(0)).answer).toBe(14.1);        // 20 % × √(1/2), ρ = 0
    expect(DRILLS["inverse-vol"]!.make(fixed(0)).answer).toBe(50);           // 10 % and 10 %
    expect(DRILLS["kelly-growth"]!.make(fixed(0)).answer).toBe(1.25);        // 0.05 / 0.2²
    expect(DRILLS["hedge-size"]!.make(fixed(0)).answer).toBe(5000);          // 10,000 × 0.5
    expect(DRILLS["sharpe-annual"]!.make(fixed(0)).answer).toBe(round2(0.01 / 0.5 * Math.sqrt(365)));
  });
});
