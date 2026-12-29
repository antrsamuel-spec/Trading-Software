import { describe, expect, it } from "vitest";

import type { Bar, FootprintBar, SymbolInfo } from "./api";
import { orderedTracks, shownOn, sortLessons, TAB_LABELS, TRACKS } from "./academy/curriculum";
import { DEMO_INFO } from "./academy/demoInfo";
import { ASSET_TICKERS, nameOf } from "./assets";
import { atr, CANDLE_DEMOS, ema, FOOTPRINT_DEMOS, imbalanceRuns, rsi, sma, tradingDays } from "./academy/demos";
import { DRILLS, isRight, readNumber } from "./academy/drills";
import { GLOSSARY, wordsIn } from "./academy/glossary";
import { exportFigure, FIGURES } from "./academy/figures";
import { EXAMS, LESSON_BY_ID, LESSONS } from "./academy/lessons";
import { parseCommand } from "./terminal/command";
import { inline, lessonLinks, lessonStops, LessonFormatError, mdBlocks, parseLesson, tourTarget, type TourStop } from "./academy/parse";

const components = import.meta.glob(["./components/*.tsx", "./terminal/*.tsx"], { query: "?raw", import: "default", eager: true }) as Record<string, string>;
const allSource = Object.values(components).join("\n");

describe("academy lessons", () => {
  it("looks for a tour's target where it stands: charts and tools are windows of the desktop", () => {
    for (const tab of ["chart", "terminal", "news", "research", "backtest", "portfolio"]) expect(shownOn(tab), tab).toBe("terminal");
    expect([shownOn("appearance"), shownOn("academy")]).toEqual(["appearance", "academy"]);
  });

  it("there are lessons in every track, with unique ids and orders", () => {
    expect(LESSONS.length).toBeGreaterThanOrEqual(40);
    expect(new Set(LESSONS.map((l) => l.id)).size).toBe(LESSONS.length);
    for (const t of TRACKS) {
      const orders = LESSONS.filter((l) => l.track === t.id).map((l) => l.order);
      expect(orders.length, t.id).toBeGreaterThan(0);
      expect(new Set(orders).size, t.id).toBe(orders.length);
    }
    for (const l of LESSONS) expect(TRACKS.some((t) => t.id === l.track), l.id).toBe(true);
  });

  it("every lesson has steps and a quiz with one right answer each", () => {
    for (const l of LESSONS) {
      expect(l.steps.length, l.id).toBeGreaterThanOrEqual(3);
      expect(l.quiz.length, l.id).toBeGreaterThanOrEqual(3);
      for (const q of l.quiz) {
        expect(q.answer, `${l.id}: ${q.prompt}`).toBeGreaterThanOrEqual(0);
        expect(q.answer).toBeLessThan(q.choices.length);
        expect(q.explain.length).toBeGreaterThan(10);
      }
    }
  });

  it("every lesson link, figure and demonstration exists", () => {
    for (const l of LESSONS) {
      for (const id of lessonLinks(l)) expect(LESSON_BY_ID.has(id), `${l.id} links to ${id}`).toBe(true);
      for (const s of l.steps) for (const b of s.blocks) if (b.kind === "figure") expect(FIGURES[b.name], `${l.id}: figure ${b.name}`).toBeDefined();
      for (const { stop } of lessonStops(l)) {
        if (stop.kind === "chart") {
          const info = DEMO_INFO[stop.demo];
          expect(info, `${l.id}: demo ${stop.demo}`).toBeDefined();
          expect(info!.chart, `${l.id}: ${stop.demo} chart type`).toBe(stop.type);
          // Crypto-only version (D-093): demonstrations use the two coins every visitor can load quickly.
          expect(["BTC", "ETH"], `${l.id}: ${stop.symbol}`).toContain(stop.symbol);
          if (stop.type === "footprint") {
            expect(stop.interval).not.toBe("1d");
          }
        } else {
          expect(TAB_LABELS[stop.tab], `${l.id}: tab ${stop.tab}`).toBeDefined();
          expect(stop.tab).not.toBe("academy");
          if (stop.run !== null) {
            // A page of the terminal (D-144): the command must be understood, and the page must have that part.
            const p = parseCommand(stop.run, MARKETS);
            expect(p.ok && "command" in p && p.command.fn && !p.command.fn.tab, `${l.id}: ${stop.run}`).toBeTruthy();
            expect(allSource.includes(`\`${stop.target.slice(1)}-\${i}\``), `${l.id}: ${stop.target} not found in the terminal`).toBe(true);
            continue;
          }
          // Tour targets are element ids the check script also relies on: they must exist in a component.
          const id = stop.target.replace(/^#/, "");
          expect(allSource.includes(`"${id}"`) || allSource.includes(`("${id}")`), `${l.id}: ${stop.target} not found in components`).toBe(true);
        }
      }
    }
  });

  it("every described demonstration has an implementation and the other way round", () => {
    const implemented = new Set([...Object.keys(CANDLE_DEMOS), ...Object.keys(FOOTPRINT_DEMOS)]);
    expect(new Set(Object.keys(DEMO_INFO))).toEqual(implemented);
    for (const [id, info] of Object.entries(DEMO_INFO)) {
      expect(info.chart === "footprint" ? FOOTPRINT_DEMOS[id] : CANDLE_DEMOS[id], id).toBeDefined();
    }
  });

  it("core phases come first in order, then electives by relevance", () => {
    const ordered = orderedTracks();
    const core = ordered.filter((t) => t.kind === "core");
    expect(ordered.slice(0, core.length)).toEqual(core);
    expect(core.map((t) => t.order)).toEqual([1, 2, 3, 4, 5, 6, 7]);
    const rel = ordered.filter((t) => t.kind === "elective").map((t) => t.relevance);
    expect([...rel].sort((a, b) => b - a)).toEqual(rel);
    expect(sortLessons(LESSONS)[0]!.track).toBe("p1");
  });
});

describe("courses (D-104)", () => {
  it("lessons to learn first exist and come earlier; merged ids lead to their new lesson", () => {
    for (const l of LESSONS) for (const id of l.needs) {
      const other = LESSON_BY_ID.get(id);
      expect(other, `${l.id} needs ${id}`).toBeDefined();
      expect(LESSONS.indexOf(other!), `${l.id} needs ${id}`).toBeLessThan(LESSONS.indexOf(l));
    }
    const ids = new Set(LESSONS.map((l) => l.id));
    for (const l of LESSONS) for (const a of l.aliases) expect(ids.has(a), a).toBe(false);
    expect(LESSON_BY_ID.get("heatmap")!.id).toBe("heatmap-buttons");
    for (const [old, now] of [["footprint-app", "footprint-buttons"], ["lab-mastery", "signal-lab"], ["proof-buttons", "overfitting"], ["positioning-mastery", "positioning"]] as const) {
      expect(LESSON_BY_ID.get(old)!.id).toBe(now);
    }
  });
  it("no question, table row or long sentence is used in two lessons of phases 3 to 7", () => {
    const prompts = LESSONS.flatMap((l) => l.quiz.map((q) => q.prompt));
    expect(new Set(prompts).size).toBe(prompts.length);
    const seen = new Map<string, string>();
    for (const l of LESSONS.filter((x) => /^p[3-7]$/.test(x.track))) {
      for (const s of l.steps) for (const b of s.blocks) {
        if (!("text" in b)) continue;
        for (const line of b.text.split("\n").map((x) => x.trim()).filter((x) => x.length > 40)) {
          expect(seen.get(line) ?? l.id, line).toBe(l.id);
          seen.set(line, l.id);
        }
      }
    }
  });
  it("final tests are long, use distinct questions and cover practice tasks that exist", () => {
    for (const t of ["p3", "p4", "p5", "p6", "p7"]) expect(EXAMS.has(t), t).toBe(true);
    for (const [track, exam] of EXAMS) {
      expect(TRACKS.some((t) => t.id === track), track).toBe(true);
      expect(exam.questions.length + exam.drills.length).toBeGreaterThanOrEqual(25);
      expect(new Set(exam.questions.map((q) => q.prompt)).size).toBe(exam.questions.length);
      for (const q of exam.questions) expect(new Set(q.choices).size).toBe(q.choices.length);
      for (const d of exam.drills) expect(DRILLS[d], d).toBeDefined();
    }
    for (const l of LESSONS) for (const s of l.steps) for (const b of s.blocks) if (b.kind === "drill") expect(DRILLS[b.name], `${l.id}: ${b.name}`).toBeDefined();
  });
  it("practice answers are numbers, accept themselves and reject others", () => {
    let seed = 7;
    const rnd = () => ((seed = (seed * 16807) % 2147483647) / 2147483647);
    for (const [id, d] of Object.entries(DRILLS)) for (let k = 0; k < 300; k++) {
      const t = d.make(rnd);
      expect(Number.isFinite(t.answer), id).toBe(true);
      expect(t.answer, `${id}: -0`).not.toBe(-0);
      expect(`${t.prompt}${t.how}`, id).not.toMatch(/NaN|undefined|Infinity/);
      expect(isRight(t, String(t.answer)), id).toBe(true);
      expect(isRight(t, String(t.answer + 5)), id).toBe(false);
      expect(t.prompt, id).not.toMatch(/\d\.\d{6}/);
    }
    expect(readNumber("−1,5 %")).toBe(-1.5);
    expect(readNumber("$60")).toBe(60);
    expect(readNumber("1,400 thousand $")).toBe(1400);
    expect(readNumber("-0,125")).toBe(-0.125);
    expect(readNumber("abc")).toBeNull();
    expect(readNumber("")).toBeNull();
  });
  it("practice answers match hand calculations", () => {
    const zero = () => 0;   // the smallest number everywhere
    expect(DRILLS["walk-book"]!.make(zero).answer).toBe(200.8);           // (2×200 + 2×201 + 1×202) ÷ 5
    expect(DRILLS.queue!.make(zero).answer).toBe(16);                     // 20 − 5 + 1
    expect(DRILLS.refill!.make(zero).answer).toBe(20);                    // 5 − 5 + 20
    expect(DRILLS["after-cost"]!.make(zero).answer).toBe(-0.11);          // 0.45×0.1 − 0.55×0.1 − 0.1
    expect(DRILLS.imbalance!.make(zero).answer).toBe(5);
    expect(DRILLS["round-trip"]!.make(zero).answer).toBe(2.02);           // 0.1 × (20 + 0.2)
    expect(DRILLS["position-size"]!.make(zero).answer).toBe(0.083);       // 25 ÷ 300
    expect(DRILLS.liquidation!.make(zero).answer).toBe(24.5);             // 100 ÷ 4 − 0.5
    expect(DRILLS.expectancy!.make(zero).answer).toBe(-16);               // 0.3×40 − 0.7×40
    expect(DRILLS.breakeven!.make(zero).answer).toBe(40);                 // 240 ÷ 600
    expect(DRILLS.streak!.make(zero).answer).toBe(6.4);                   // 0.4³
    expect(DRILLS["t-stat"]!.make(zero).answer).toBe(0.2);                // 0.04 ÷ 1 × 5
    expect(DRILLS["partial-exit"]!.make(zero).answer).toBe(-45);          // 30 − 75
    expect(DRILLS["true-range"]!.make(zero).answer).toBe(1);
    expect(DRILLS["gamma-hedge"]!.make(zero).answer).toBe(-20);           // gamma −20, price −1 %: firms sell along with it
    expect(DRILLS["option-payout"]!.make(zero).answer).toBe(200);         // 100 × 1 + 100 × 1, thousand dollars
    expect(DRILLS["vanna-hedge"]!.make(zero).answer).toBe(1);             // −1 × −1
    expect(DRILLS["charm-wait"]!.make(zero).answer).toBe(30);             // 1000 × 0.03
    expect(DRILLS["premium-score"]!.make(zero).answer).toBe(50);
    expect(DRILLS["day-move"]!.make(zero).answer).toBe(1.6);              // 30 ÷ 19.1
    expect(DRILLS["adds-up"]!.make(zero).answer).toBe(-0.18);             // 3 % of −6
    expect(DRILLS["yearly-pace"]!.make(zero).answer).toBe(1.2);
    expect(DRILLS["curve-gap"]!.make(zero).answer).toBe(0);
    expect(DRILLS["priced-in"]!.make(zero).answer).toBe(1.5);
    expect(DRILLS["later-rate"]!.make(zero).answer).toBe(2.4);            // 2 × 2.7 − 3.0
    expect(DRILLS["meeting-odds"]!.make(zero).answer).toBe(4);            // 0.01 ÷ 0.25
    expect(DRILLS["against-usual"]!.make(zero).answer).toBe(-11.8);       // 335 ÷ 380 − 1
    expect(DRILLS["other-currency"]!.make(zero).answer).toBe(-5.5);       // 0.94 ÷ 0.995 − 1
    expect(DRILLS.detour!.make(zero).answer).toBe(9.1);                   // 2400 ÷ 11 ÷ 24
  });
  it("glossary words point at lessons that exist", () => {
    for (const t of GLOSSARY) expect(LESSON_BY_ID.has(t.lesson), t.word).toBe(true);
    expect(new Set(GLOSSARY.map((t) => t.word)).size).toBe(GLOSSARY.length);
  });
  it("a word with two meanings is explained with the one of the lesson (D-144)", () => {
    const words = (id: string) => { const l = LESSON_BY_ID.get(id)!; return wordsIn(l.steps.flatMap((s) => s.blocks.map((b) => ("text" in b ? b.text : ""))).join("\n"), l).map((t) => t.word); };
    expect(words("strike-map")).toEqual(expect.arrayContaining(["Delta of an option", "Strike", "Expiry", "Vanna"]));
    expect(words("strike-map")).not.toContain("Delta");
    expect(words("gamma")).not.toContain("Delta");
    expect(words("footprint-reading")).toContain("Delta");
    expect(words("footprint-reading")).not.toContain("Delta of an option");
    expect(words("q-leverage-growth")).not.toContain("Delta");              // only a formula with Δ
    expect(words("yield-curve")).toEqual(expect.arrayContaining(["Key rate", "Yield"]));
  });
});

describe("lesson format", () => {
  const minimal = `---\nid: x\ntrack: p1\norder: 1\ntitle: T\nminutes: 3\nscope: general\nsummary: S\n---\n`;
  it("parses steps, blocks and the quiz", () => {
    const l = parseLesson(minimal + "# One\nText **bold**.\n\n:::chart ES 5m tick-ruler days=20\nCaption\n:::\n\n:::tour backtest #bt-run\nHere\n:::\n# Quiz\n? Q\n- a\n* b\n> because\n");
    expect(l.steps).toHaveLength(1);
    expect(l.steps[0]!.blocks.map((b) => b.kind)).toEqual(["md", "chart", "tour"]);
    const chart = l.steps[0]!.blocks[1]!;
    expect(chart).toMatchObject({ kind: "chart", symbol: "ES", interval: "5m", demo: "tick-ruler", days: 20, type: "candles", gamma: false });
    expect(l.quiz[0]).toEqual({ prompt: "Q", choices: ["a", "b"], answer: 1, explain: "because" });
  });
  it("reads the chart type a tour stop needs, and rejects unknown ones (D-103)", () => {
    const tour = (args: string) => parseLesson(minimal + `# One\n:::tour ${args}\nHere\n:::\n`).steps[0]!.blocks[0]!;
    expect(tour("chart #screen-bars view=livescreen")).toMatchObject({ kind: "tour", target: "#screen-bars", view: "livescreen" });
    expect(tour("backtest #bt-run")).toMatchObject({ view: null });
    expect(() => tour("chart #x view=nothing")).toThrow(/unknown view/);
    expect(() => tour("backtest #x view=candles")).toThrow(/unknown view/);
  });
  it("reads the page a tour opens in the terminal (D-144)", () => {
    const tour = (args: string) => parseLesson(minimal + `# One\n:::tour ${args}\nHere\n:::\n`).steps[0]!.blocks[0]! as TourStop;
    expect(tour("terminal #gxf-play run=BTC+GXF+3D")).toMatchObject({ run: "BTC GXF 3D", target: "#gxf-play" });
    expect(tourTarget(tour("terminal #gxf-play run=BTC+GXF+3D"), 2)).toBe("#gxf-play-2");
    expect(tourTarget(tour("terminal #command-line"), 2)).toBe("#command-line");
    expect(() => tour("chart #x run=BTC+GEX")).toThrow(/run=/);
  });
  it("rejects broken lessons with the file and line", () => {
    expect(() => parseLesson(minimal + "# One\n:::chart ES 5m\nx\n:::\n", "bad.lesson")).toThrow(LessonFormatError);
    expect(() => parseLesson(minimal + "# One\n:::deeper\nnever closed\n", "bad.lesson")).toThrow(/bad.lesson, line \d+/);
    expect(() => parseLesson(minimal + "# One\nx\n# Quiz\n? Q\n- a\n- b\n> e\n")).toThrow(/right choice/);
    expect(() => parseLesson(minimal.replace("scope: general", "scope: other") + "# One\nx\n")).toThrow(/scope/);
  });
  it("renders the Markdown subset", () => {
    const blocks = mdBlocks("## Head\nPara one\ncontinues.\n\n- a\n- b\n  more\n\n1. x\n2. y\n\n| A | B |\n|---|---|\n| 1 | 2 |\n\n> quote");
    expect(blocks.map((b) => b.t)).toEqual(["h", "p", "ul", "ol", "table", "quote"]);
    expect(blocks[2]).toEqual({ t: "ul", items: ["a", "b more"] });
    expect(blocks[4]).toEqual({ t: "table", head: ["A", "B"], rows: [["1", "2"]] });
    expect(inline("A **b** *c* `d` [[e|f]] [[g]]")).toEqual([
      { t: "text", v: "A " }, { t: "b", v: "b" }, { t: "text", v: " " }, { t: "i", v: "c" }, { t: "text", v: " " },
      { t: "code", v: "d" }, { t: "text", v: " " }, { t: "link", lesson: "e", label: "f" }, { t: "text", v: " " }, { t: "link", lesson: "g", label: null },
    ]);
  });
  it("figures export with fixed colours for the vault", () => {
    for (const name of Object.keys(FIGURES)) {
      const svg = exportFigure(name);
      expect(svg.startsWith("<svg"), name).toBe(true);
      expect(svg).toContain("<style>");
      expect(svg.trim().endsWith("</svg>")).toBe(true);
    }
  });
});

// ---- demonstrations on synthetic data -------------------------------------------------------

const ES: SymbolInfo = {
  symbol: "ES", name: "E-mini S&P 500", exchange: "CME", tick_size: 0.25, tick_value: 12.5, point_value: 50, sources: ["yfinance"],
  default_source: "yfinance", quantity_step: 1, commission_model: "per_contract", commission_rate_per_side: 0, has_trade_data: false,
  footprint_row_size: null, always_open: false, tags: [],
};
const BTC: SymbolInfo = { ...ES, symbol: "BTC", name: "Bitcoin", tick_size: 0.1, tick_value: 0.1, point_value: 1, quantity_step: 0.001,
  commission_model: "percent", commission_rate_per_side: 0.0005, has_trade_data: true, footprint_row_size: 10, always_open: true };
// The two coins of the lessons, and every share, metal and currency the app knows by name (D-145).
const MARKETS: SymbolInfo[] = [BTC, { ...BTC, symbol: "ETH", name: "Ether" },
  ...ASSET_TICKERS.map((s) => ({ ...BTC, symbol: s, base_asset: s, name: nameOf(s), underlying: "EQUITY" }))];

/** Deterministic CME-like 15-minute bars over five trading days: sessions, a daily break, waves. */
function cmeBars(): Bar[] {
  const bars: Bar[] = [];
  let price = 6000;
  let seed = 3;
  const rnd = () => ((seed = (seed * 16807) % 2147483647) / 2147483647);
  // Trading day starts 17:00 CT = 23:00 UTC (CST, UTC-6), runs 23 hours.
  const start = Date.UTC(2026, 10, 15, 23, 0) / 1000;
  for (let d = 0; d < 5; d++) {
    for (let k = 0; k < 92; k++) {
      const t = start + d * 86400 + k * 900;
      const minutesCt = ((Math.floor(t / 60) - 6 * 60) % 1440 + 1440) % 1440;
      const session = minutesCt >= 510 && minutesCt < 900 ? "rth" : "eth";
      const drift = Math.sin((d * 92 + k) / 15) * 3 + (rnd() - 0.5) * 6;
      const open = price, close = Math.round((price + drift) * 4) / 4;
      const high = Math.max(open, close) + Math.round(rnd() * 8) / 4, low = Math.min(open, close) - Math.round(rnd() * 8) / 4;
      bars.push({ time: t, open, high, low, close, volume: Math.round(1000 + rnd() * 4000 + (session === "rth" ? 6000 : 0)), session, provisional: false });
      price = close;
    }
  }
  return bars;
}

describe("chart demonstrations", () => {
  const bars = cmeBars();
  const execution = { commission_per_contract_per_side: 3.5, commission_rate_per_side: null, slippage_ticks: 1, initial_capital: 100_000, close_at_end: true };

  it("every candle demo finds something in realistic data, on bars that exist", () => {
    const times = new Set(bars.map((b) => b.time));
    for (const [id, demo] of Object.entries(CANDLE_DEMOS)) {
      if (id === "rolls" || id === "hour-in-5m") continue; // need roll records / sub-hour bars: tested below
      const r = demo({ bars, symbol: ES, interval: "15m", zone: "UTC", execution, rolls: [], observed: [] });
      expect(r.ok, `${id}: ${r.notes.join(" ")}`).toBe(true);
      expect(r.notes.length, id).toBeGreaterThan(0);
      for (const m of r.annotations.markers) expect(times.has(m.time), `${id} marker`).toBe(true);
      for (const n of r.notes) expect(n, id).not.toMatch(/NaN|undefined|Infinity/);
    }
  });

  it("the hour demo rebuilds an hour candle from its parts", () => {
    const r = CANDLE_DEMOS["hour-in-5m"]!({ bars, symbol: ES, interval: "15m", zone: "UTC" });
    expect(r.ok).toBe(true);
    const band = r.annotations.bands[0]!;
    const inside = bars.filter((b) => b.time >= band.from && b.time <= band.to);
    expect(inside).toHaveLength(4);
    expect(r.annotations.lines[0]!.price).toBe(Math.max(...inside.map((b) => b.high)));
    expect(CANDLE_DEMOS["hour-in-5m"]!({ bars, symbol: ES, interval: "1h", zone: "UTC" }).ok).toBe(false);
  });

  it("costs match the standard fees: $32 per ES round trip", () => {
    const r = CANDLE_DEMOS["cost-ruler"]!({ bars, symbol: ES, interval: "15m", zone: "UTC", execution });
    expect(r.notes[0]).toContain("$32.00");
    expect(r.notes[1]).toContain("0.64 points");
  });

  it("sizing never risks more than the budget, and skips when one contract is too much", () => {
    const r = CANDLE_DEMOS.sizing!({ bars, symbol: ES, interval: "15m", zone: "UTC", execution });
    const qty = Number(/→ (\d+) contract/.exec(r.notes[1]!)?.[1]);
    const lines = r.annotations.lines;
    const risk = (lines[0]!.price - lines[1]!.price) * 50;
    expect(qty * risk).toBeLessThanOrEqual(1000);
    expect((qty + 1) * risk).toBeGreaterThan(1000);
    const small = CANDLE_DEMOS.sizing!({ bars, symbol: ES, interval: "15m", zone: "UTC", execution: { ...execution, initial_capital: 1000 } });
    expect(small.notes[1]).toContain("skip");
  });

  it("crypto has no sessions: the day demos use the UTC day instead (D-093)", () => {
    const crypto = bars.map((b) => ({ ...b, session: "continuous" as const }));
    const day = CANDLE_DEMOS.sessions!({ bars: crypto, symbol: BTC, interval: "15m", zone: "UTC" });
    expect(day.ok).toBe(true);
    expect(day.notes[0]).toContain("UTC day");
    const band = day.annotations.bands[0]!;
    expect(new Date(band.from * 1000).getUTCHours()).toBe(0);              // the day starts at 00:00 UTC
    const or = CANDLE_DEMOS["opening-range"]!({ bars: crypto, symbol: BTC, interval: "15m", zone: "UTC" });
    expect(or.ok).toBe(true);
    expect(new Date(or.annotations.bands[0]!.from * 1000).getUTCHours()).toBe(0);
  });

  it("rolls are found from the roll records", () => {
    const at = new Date(bars[200]!.time * 1000).toISOString();
    const r = CANDLE_DEMOS.rolls!({ bars, symbol: ES, interval: "15m", zone: "UTC", rolls: [], observed: [
      { provider_symbol: "ES=F", first_bar_utc: at, from_contract: "ESZ6", to_contract: "ESH7", approx_gap_points: 60, evidence: "" }] });
    expect(r.ok).toBe(true);
    expect(r.annotations.bands[0]!.from).toBe(bars[200]!.time);
    expect(CANDLE_DEMOS.rolls!({ bars, symbol: ES, interval: "15m", zone: "UTC", rolls: [], observed: [] }).ok).toBe(false);
  });

  it("the swing demo reads the latest high and low, not any of the last two", () => {
    const path = (points: number[]) => {
      const xs: number[] = [];
      for (let k = 1; k < points.length; k++) for (let s = 0; s < 5; s++) xs.push(points[k - 1]! + ((points[k]! - points[k - 1]!) * s) / 5);
      xs.push(points[points.length - 1]!);
      return xs.map((p, i): Bar => ({ time: 1_800_000_000 + i * 3600, open: p, high: p + 1, low: p - 1, close: p, volume: 1, session: "continuous", provisional: false }));
    };
    const mixed = CANDLE_DEMOS.swings!({ bars: path([5, 10, 0, 12, -2, 4]), symbol: BTC, interval: "1h", zone: "UTC" });
    expect(mixed.notes[1]).toContain("disagree");
    const up = CANDLE_DEMOS.swings!({ bars: path([5, 10, 0, 12, 2, 8]), symbol: BTC, interval: "1h", zone: "UTC" });
    expect(up.notes[1]).toContain("an uptrend");
    expect(up.annotations.markers.map((m) => m.text)).toEqual(["SH", "SL", "HH", "HL"]);
  });

  it("CME trading days split at the daily break, crypto days at midnight UTC", () => {
    expect(tradingDays(bars, "15m", false)).toHaveLength(5);
    const crypto = Array.from({ length: 200 }, (_, i) => ({ time: Date.UTC(2026, 0, 1, 12) / 1000 + i * 900 }));
    expect(tradingDays(crypto, "15m", true)).toHaveLength(3);
  });
});

describe("indicator helpers", () => {
  it("compute the textbook values", () => {
    expect(sma([1, 2, 3, 4], 2)).toEqual([null, 1.5, 2.5, 3.5]);
    const e = ema([1, 2, 3, 4], 2);
    expect(e[1]).toBe(1.5);
    expect(e[2]).toBeCloseTo(1.5 * (1 / 3) + 3 * (2 / 3));
    expect(rsi([1, 2, 3, 4, 5], 2)[4]).toBe(100);
    const a = atr([{ high: 2, low: 1, close: 1.5 }, { high: 3, low: 2, close: 2.5 }], 2);
    expect(a[1]).toBe((1 + 1.5) / 2);
  });
  it("never use future values", () => {
    const base = Array.from({ length: 60 }, (_, i) => 100 + Math.sin(i / 3) * 5);
    const changed = [...base.slice(0, 40), ...base.slice(40).map((v) => v * 3)];
    for (const f of [(x: number[]) => sma(x, 10), (x: number[]) => ema(x, 10), (x: number[]) => rsi(x, 14)]) {
      expect(f(changed).slice(0, 40)).toEqual(f(base).slice(0, 40));
    }
  });
});

describe("footprint demonstrations", () => {
  const level = (price: number, bid: number, ask: number) => ({ price, bid, ask, unknown: 0, delta: ask - bid, total: bid + ask });
  // The diagram's bar: three adjacent buy imbalances (15 ≥ 3×4, 38 ≥ 3×9, 41 ≥ 3×12).
  const bar: FootprintBar = {
    time: 1_700_000_000, open: 99, high: 101.5, low: 98.5, close: 101, volume: 228, bid: 80, ask: 148, unknown: 0, delta: 68,
    cumulative_delta: 68, poc: 99, trades: 300, complete: true, exact: true,
    levels: [level(98.5, 18, 6), level(99, 35, 28), level(99.5, 12, 20), level(100, 9, 41), level(100.5, 4, 38), level(101, 2, 15)],
  };

  it("finds the stacked buy imbalance exactly as the diagram explains it", () => {
    expect(imbalanceRuns(bar, 0.5)).toEqual([{ side: "buy", low: 100, high: 101.5 }]);
  });
  it("an empty row breaks a stack", () => {
    const gap = { ...bar, levels: bar.levels.filter((l) => l.price !== 100.5) };
    expect(imbalanceRuns(gap, 0.5)).toEqual([]);
  });
  it("every footprint demo reads a bar without errors", () => {
    const second = { ...bar, time: bar.time + 300, delta: -40, cumulative_delta: 28, close: 99.2, poc: 101 };
    for (const [id, demo] of Object.entries(FOOTPRINT_DEMOS)) {
      const r = demo({ bars: [bar, second, { ...bar, time: bar.time + 600 }], rowSize: 0.5, symbol: BTC, zone: "UTC" });
      expect(r.ok, id).toBe(id !== "fp-absorption");   // that one needs twelve candles
      for (const n of r.notes) expect(n, id).not.toMatch(/NaN|undefined/);
    }
    const calm = Array.from({ length: 14 }, (_, i) => ({ ...bar, time: bar.time + 300 * i })), low = bar.levels[bar.levels.length - 1]!, heavy = { ...low, bid: low.bid * 9 + 90, ask: 1 };
    const found = FOOTPRINT_DEMOS["fp-absorption"]!({ bars: [...calm, { ...bar, time: bar.time + 300 * 14, close: bar.high, levels: [...bar.levels.slice(0, -1), heavy] }, { ...bar, time: bar.time + 300 * 15, low: bar.low - 5 }], rowSize: 0.5, symbol: BTC, zone: "UTC" });
    expect(found.ok).toBe(true);
    expect(found.annotations.markers).toHaveLength(1);
    expect(found.notes.join(" ")).toMatch(/sold at the low.*went beyond that low 1 candle later.*0 of 1 still hold/);
    expect(FOOTPRINT_DEMOS["fp-anatomy"]!({ bars: [], rowSize: 1, zone: "UTC" }).ok).toBe(false);
  });
});
