/**
 * Academy lesson format (D-090). One plain-text `.lesson` file per lesson, parsed here.
 *
 * This module has no imports on purpose: the app (through Vite) and the Obsidian note
 * generator (scripts/academy_notes.ts, run directly by Node) both use it, so the in-app
 * course and the vault notes always come from the same text.
 *
 * File layout:
 *
 *   ---
 *   id: candles                 unique, lower-case
 *   track: p1                   a track id from curriculum.ts
 *   order: 3                    position inside the track
 *   title: Reading a candlestick
 *   minutes: 6
 *   scope: general              general (any market knowledge) or app (a tool of this app)
 *   tools: chart                tabs the lesson is about, comma-separated
 *   summary: One sentence.
 *   needs: aggressor, delta     optional: lessons to learn first (D-104)
 *   aliases: old-id             optional: ids of lessons merged into this one; old links keep working
 *   ---
 *
 *   # Step title               every level-1 heading starts a step
 *   Markdown text: paragraphs, - lists, 1. lists, | tables |, ## sub-headings, > quotes,
 *   **bold**, *italic*, `code`, [[other-lesson-id]] or [[other-lesson-id|label]].
 *
 *   :::figure candle            a diagram from figures.ts; the inner text is its caption
 *   :::deeper Optional title    "Go deeper" text: folded in the app, written out in the notes
 *   :::drill delta              a practice task with new numbers each time (drills.ts)
 *   :::tip / :::warn            highlighted remarks
 *   :::chart BTC 5m candle-anatomy [type=footprint] [gamma=on] [days=30]
 *                               a "Show on the chart" stop; the inner text is the guide caption
 *   :::tour backtest #bt-step-risk
 *                               a "Show me in the app" stop: opens the tab, highlights the element
 *   :::tour chart #screen-bars view=livescreen
 *                               the same, after switching the first chart to that chart type; "expected" and
 *                               "quarters" switch on that indicator, on Bitcoin
 *   :::tour terminal #gxf run=BTC+GXF+3D
 *                               runs a command in the terminal's active panel, shown alone; "#gxf" is then
 *                               the part of that page whose id is "gxf-" and the number of the panel (D-144)
 *   :::exercise some-id Title   a Python exercise run in the browser (D-110); sections inside:
 *     the task in Markdown, then ~~~starter (code the learner starts from), ~~~solution
 *     (never shown before a try) and ~~~check (assert statements; the message is the hint)
 *   :::                         closes any block
 *
 *   Maths (D-110): \( x^2 \) inline, and a paragraph of its own between $$ lines for a
 *   displayed formula. KaTeX syntax. ($ alone stays a dollar sign: lessons quote prices.)
 *
 *   # Quiz                      the last section: questions for the end of the lesson
 *   ? Question
 *   - wrong choice
 *   * right choice              exactly one per question
 *   > explanation (may span several > lines)
 */

export type Scope = "general" | "app";

export interface ChartStop {
  kind: "chart";
  symbol: string;
  interval: string;
  demo: string;
  type: "candles" | "footprint";
  gamma: boolean;
  days: number | null;
  text: string;
}

export interface TourStop {
  kind: "tour";
  tab: string;
  target: string;
  /** Chart type the first chart is switched to (chart tab only). */
  view: TourView | null;
  /** Command that opens the page the step is about (terminal only). */
  run: string | null;
  text: string;
}

/** Names of the chart types, as the Chart menu, each chart's title and the lessons write them (D-121, D-131). One place for all. */
export const CHART_VIEWS = { candles: "Candles", footprint: "Footprint", livescreen: "Orderbook", liveheat: "Heatmap", tape: "Trades" } as const;
/** What each chart type shows, in a sentence (tooltip of the chart's title). */
export const CHART_VIEW_HINTS: Record<keyof typeof CHART_VIEWS, string> = {
  candles: "Live candles with indicators and drawings",
  footprint: "The same live candles, opened into price rows of bought and sold volume",
  livescreen: "The waiting orders at each price, candles of a few seconds and the list of trades, live from Binance",
  liveheat: "How the waiting orders change over time, live from Binance (kept only while open)",
  tape: "Every trade as it happens, filtered and set up as you like, live from Binance",
};
export type ChartView = keyof typeof CHART_VIEWS;
/** The indicator that draws the recorded order book behind the candles; a tour can ask for it. */
export const BOOK_PROFILE = "Orderbook profile";
/** Indicators that a tour can switch on, each with the timeframe on which it is easy to read (D-144). */
export const TOUR_INDICATORS = { expected: "1h", quarters: "15m" } as const;
export type TourView = ChartView | "orderbook-profile" | keyof typeof TOUR_INDICATORS;

export type Stop = ChartStop | TourStop;

export type Block =
  | { kind: "md"; text: string }
  | { kind: "figure"; name: string; caption: string }
  | { kind: "deeper"; title: string; text: string }
  | { kind: "tip"; text: string }
  | { kind: "warn"; text: string }
  | { kind: "drill"; name: string }
  | Exercise
  | Stop;

export interface Exercise {
  kind: "exercise";
  id: string;
  title: string;
  /** The task, Markdown */
  text: string;
  starter: string;
  solution: string;
  check: string;
}

export interface Step {
  title: string;
  blocks: Block[];
}

export interface Question {
  prompt: string;
  choices: string[];
  answer: number;
  explain: string;
}

export interface Lesson {
  id: string;
  track: string;
  order: number;
  title: string;
  minutes: number;
  scope: Scope;
  tools: string[];
  summary: string;
  needs: string[];
  aliases: string[];
  steps: Step[];
  quiz: Question[];
}

export class LessonFormatError extends Error {}

const REQUIRED = ["id", "track", "order", "title", "minutes", "scope", "summary"] as const;
const INTERVALS = ["1m", "5m", "15m", "30m", "1h", "2h", "4h", "1d"];

function fail(file: string, line: number, message: string): never {
  throw new LessonFormatError(`${file}, line ${line}: ${message}`);
}

function frontmatter(lines: string[], file: string): { meta: Record<string, string>; next: number } {
  if (lines[0]?.trim() !== "---") fail(file, 1, "a lesson starts with a --- line");
  const meta: Record<string, string> = {};
  for (let i = 1; i < lines.length; i++) {
    const line = lines[i]!;
    if (line.trim() === "---") return { meta, next: i + 1 };
    if (!line.trim()) continue;
    const at = line.indexOf(":");
    if (at < 1) fail(file, i + 1, `expected "key: value", got "${line}"`);
    meta[line.slice(0, at).trim()] = line.slice(at + 1).trim();
  }
  return fail(file, lines.length, "the front matter is not closed with ---");
}

function options(args: string[]): Record<string, string> {
  const out: Record<string, string> = {};
  for (const a of args) {
    const at = a.indexOf("=");
    if (at > 0) out[a.slice(0, at)] = a.slice(at + 1);
  }
  return out;
}

function trimBlock(text: string[]): string {
  const out = [...text];
  while (out.length && !out[0]!.trim()) out.shift();
  while (out.length && !out[out.length - 1]!.trim()) out.pop();
  return out.join("\n");
}

function makeBlock(header: string, inner: string[], file: string, line: number): Block {
  const [name, ...args] = header.split(/\s+/);
  const text = trimBlock(inner);
  switch (name) {
    case "figure":
      if (!args[0]) fail(file, line, ":::figure needs a figure name");
      return { kind: "figure", name: args[0], caption: text };
    case "drill":
      if (!args[0]) fail(file, line, ":::drill needs a name");
      return { kind: "drill", name: args[0] };
    case "deeper":
      return { kind: "deeper", title: args.join(" ") || "Go deeper", text };
    case "exercise": {
      const [id, ...title] = args;
      if (!id || !/^[a-z0-9-]+$/.test(id)) fail(file, line, ":::exercise needs a lower-case id");
      const parts: Record<string, string[]> = { text: [] };
      let into = "text";
      for (const l of inner) {
        const marker = /^~~~\s*(\w*)\s*$/.exec(l);
        if (marker) { into = marker[1] || "end"; parts[into] = []; continue; }
        parts[into]!.push(l);
      }
      for (const need of ["starter", "solution", "check"]) {
        if (!parts[need] || !trimBlock(parts[need]!)) fail(file, line, `:::exercise ${id} needs a ~~~${need} section`);
      }
      const code = (lines: string[]) => trimBlock(lines);
      return { kind: "exercise", id, title: title.join(" ") || "Exercise", text: trimBlock(parts.text!),
        starter: code(parts.starter!), solution: code(parts.solution!), check: code(parts.check!) };
    }
    case "tip":
      return { kind: "tip", text };
    case "warn":
      return { kind: "warn", text };
    case "chart": {
      const [symbol, interval, demo, ...rest] = args;
      if (!symbol || !interval || !demo) fail(file, line, ":::chart needs a symbol, an interval and a demo name");
      if (!INTERVALS.includes(interval)) fail(file, line, `unknown interval ${interval}`);
      const o = options(rest);
      const type = o.type === "footprint" ? "footprint" : "candles";
      const days = o.days ? Number(o.days) : null;
      if (days !== null && !(days > 0)) fail(file, line, "days= must be a positive number");
      if (!text) fail(file, line, ":::chart needs a caption for the guide");
      return { kind: "chart", symbol, interval, demo, type, gamma: o.gamma === "on", days, text };
    }
    case "tour": {
      const [tab, target, ...rest] = args;
      if (!tab || !target) fail(file, line, ":::tour needs a tab and a CSS selector");
      if (!text) fail(file, line, ":::tour needs a caption for the guide");
      const view = options(rest).view ?? null, run = options(rest).run?.replaceAll("+", " ") ?? null;
      if (run !== null && (tab !== "terminal" || !/^#[a-z-]+$/.test(target))) fail(file, line, "run= needs the terminal and a plain id");
      if (view !== null && (tab !== "chart" || !(view in CHART_VIEWS || view in TOUR_INDICATORS || view === "orderbook-profile"))) fail(file, line, `unknown view ${view}`);
      return { kind: "tour", tab, target, view: view as TourView | null, run, text };
    }
    default:
      return fail(file, line, `unknown block :::${name}`);
  }
}

/** The element a tour is about. In the terminal, the parts of a page carry the number of their panel. */
export const tourTarget = (stop: TourStop, panel: number): string => (stop.run === null ? stop.target : `${stop.target}-${panel}`);

function parseQuiz(lines: string[], start: number, file: string): Question[] {
  const questions: Question[] = [];
  let current: { prompt: string; choices: string[]; answer: number; explain: string[]; line: number } | null = null;
  const finish = () => {
    if (!current) return;
    if (current.choices.length < 2) fail(file, current.line, "a question needs at least two choices");
    if (current.answer < 0) fail(file, current.line, "mark the right choice with *");
    if (!current.explain.length) fail(file, current.line, "add an explanation with >");
    questions.push({ prompt: current.prompt, choices: current.choices, answer: current.answer, explain: current.explain.join(" ") });
    current = null;
  };
  lines.forEach((raw, k) => {
    const line = raw.trim();
    const n = start + k + 1;
    if (!line) return;
    if (line.startsWith("? ")) {
      finish();
      current = { prompt: line.slice(2).trim(), choices: [], answer: -1, explain: [], line: n };
      return;
    }
    if (!current) return fail(file, n, "quiz lines must follow a ? question");
    if (line.startsWith("- ")) current.choices.push(line.slice(2).trim());
    else if (line.startsWith("* ")) {
      if (current.answer >= 0) fail(file, n, "only one right choice per question");
      current.answer = current.choices.length;
      current.choices.push(line.slice(2).trim());
    } else if (line.startsWith(">")) current.explain.push(line.slice(1).trim());
    else fail(file, n, `unexpected quiz line "${line}"`);
  });
  finish();
  return questions;
}

const names = (text: string | undefined) => (text ?? "").split(",").map((t) => t.trim()).filter(Boolean);

/** A course's final test (D-104): front matter (track, drills) and quiz questions. */
export interface Exam {
  track: string;
  drills: string[];
  questions: Question[];
}

export function parseExam(source: string, file = "exam"): Exam {
  const lines = source.replace(/\r\n?/g, "\n").split("\n");
  const { meta, next } = frontmatter(lines, file);
  if (!meta.track) fail(file, 1, 'front matter needs "track"');
  return { track: meta.track, drills: names(meta.drills), questions: parseQuiz(lines.slice(next), next, file) };
}

export function parseLesson(source: string, file = "lesson"): Lesson {
  const lines = source.replace(/\r\n?/g, "\n").split("\n");
  const { meta, next } = frontmatter(lines, file);
  for (const key of REQUIRED) if (!meta[key]) fail(file, 1, `front matter needs "${key}"`);
  if (meta.scope !== "general" && meta.scope !== "app") fail(file, 1, "scope must be general or app");
  const steps: Step[] = [];
  let quiz: Question[] = [];
  let step: Step | null = null;
  let buffer: string[] = [];
  const flush = () => {
    const text = trimBlock(buffer);
    if (text && step) step.blocks.push({ kind: "md", text });
    else if (text) fail(file, next + 1, "text before the first # step heading");
    buffer = [];
  };
  for (let i = next; i < lines.length; i++) {
    const line = lines[i]!;
    if (/^# /.test(line)) {
      flush();
      const title = line.slice(2).trim();
      if (title.toLowerCase() === "quiz") {
        quiz = parseQuiz(lines.slice(i + 1), i + 1, file);
        break;
      }
      step = { title, blocks: [] };
      steps.push(step);
      continue;
    }
    const open = /^:::(\w.*)$/.exec(line.trim());
    if (open) {
      flush();
      if (!step) fail(file, i + 1, "a block before the first # step heading");
      const inner: string[] = [];
      let j = i + 1;
      while (j < lines.length && lines[j]!.trim() !== ":::") inner.push(lines[j++]!);
      if (j >= lines.length) fail(file, i + 1, `:::${open[1]} is not closed with :::`);
      step.blocks.push(makeBlock(open[1]!.trim(), inner, file, i + 1));
      i = j;
      continue;
    }
    buffer.push(line);
  }
  flush();
  if (!steps.length) fail(file, 1, "a lesson needs at least one # step");
  const order = Number(meta.order);
  const minutes = Number(meta.minutes);
  if (!Number.isFinite(order) || !Number.isFinite(minutes)) fail(file, 1, "order and minutes must be numbers");
  return {
    id: meta.id!,
    track: meta.track!,
    order,
    title: meta.title!,
    minutes,
    scope: meta.scope as Scope,
    tools: names(meta.tools),
    summary: meta.summary!,
    needs: names(meta.needs),
    aliases: names(meta.aliases),
    steps,
    quiz,
  };
}

/** Every chart and tour stop of a lesson, in reading order, with the step it belongs to. */
export function lessonStops(lesson: Lesson): { stop: Stop; step: number }[] {
  const out: { stop: Stop; step: number }[] = [];
  lesson.steps.forEach((s, step) => {
    for (const b of s.blocks) if (b.kind === "chart" || b.kind === "tour") out.push({ stop: b, step });
  });
  return out;
}

// ---- Markdown subset ------------------------------------------------------------------

export type MdNode =
  | { t: "p"; text: string }
  | { t: "h"; text: string }
  | { t: "ul"; items: string[] }
  | { t: "ol"; items: string[] }
  | { t: "table"; head: string[]; rows: string[][] }
  | { t: "quote"; text: string }
  | { t: "math"; tex: string };

const cells = (line: string) => line.trim().replace(/^\|/, "").replace(/\|$/, "").split(/\|(?![^[\]]*\]\])/).map((c) => c.trim()); // not the | inside [[id|label]]

/** Block structure of a Markdown chunk (only the subset the lessons use). */
export function mdBlocks(text: string): MdNode[] {
  const out: MdNode[] = [];
  const lines = text.split("\n");
  let i = 0;
  while (i < lines.length) {
    const line = lines[i]!;
    const trimmed = line.trim();
    if (!trimmed) { i++; continue; }
    if (trimmed.startsWith("## ")) { out.push({ t: "h", text: trimmed.slice(3).trim() }); i++; continue; }
    if (trimmed.startsWith("$$")) {
      // A displayed formula: from a line starting with $$ to the line ending with $$.
      const parts: string[] = [];
      let rest = trimmed.slice(2);
      while (true) {
        if (rest.trimEnd().endsWith("$$")) { parts.push(rest.trimEnd().slice(0, -2)); i++; break; }
        parts.push(rest);
        i++;
        if (i >= lines.length) break;
        rest = lines[i]!.trim();
      }
      out.push({ t: "math", tex: parts.join("\n").trim() });
      continue;
    }
    if (trimmed.startsWith("|")) {
      const rows: string[][] = [];
      while (i < lines.length && lines[i]!.trim().startsWith("|")) {
        const row = lines[i]!.trim();
        if (!/^\|[\s:|-]+\|$/.test(row)) rows.push(cells(row));
        i++;
      }
      out.push({ t: "table", head: rows[0] ?? [], rows: rows.slice(1) });
      continue;
    }
    const bullet = /^[-*] /.test(trimmed);
    const number = /^\d+\. /.test(trimmed);
    if (bullet || number) {
      const items: string[] = [];
      while (i < lines.length) {
        const l = lines[i]!;
        const t = l.trim();
        if (bullet ? /^[-*] /.test(t) : /^\d+\. /.test(t)) items.push(t.replace(/^([-*]|\d+\.) /, ""));
        else if (t && /^\s{2,}/.test(l) && items.length) items[items.length - 1] += " " + t;
        else break;
        i++;
      }
      out.push(bullet ? { t: "ul", items } : { t: "ol", items });
      continue;
    }
    if (trimmed.startsWith(">")) {
      const parts: string[] = [];
      while (i < lines.length && lines[i]!.trim().startsWith(">")) parts.push(lines[i++]!.trim().replace(/^>\s?/, ""));
      out.push({ t: "quote", text: parts.join(" ") });
      continue;
    }
    const parts: string[] = [];
    while (i < lines.length && lines[i]!.trim() && !/^(## |\||[-*] |\d+\. |>)/.test(lines[i]!.trim())) parts.push(lines[i++]!.trim());
    out.push({ t: "p", text: parts.join(" ") });
  }
  return out;
}

export type InlineToken =
  | { t: "text" | "b" | "i" | "code" | "math"; v: string }
  | { t: "link"; lesson: string; label: string | null };

/** Inline formatting: **bold**, *italic*, `code`, [[lesson-id|label]]. */
export function inline(text: string): InlineToken[] {
  const out: InlineToken[] = [];
  const pattern = /(\\\(.+?\\\)|\*\*[^*]+\*\*|\*[^*\s][^*]*\*|`[^`]+`|\[\[[^\]]+\]\])/g;
  let last = 0;
  for (const m of text.matchAll(pattern)) {
    if (m.index! > last) out.push({ t: "text", v: text.slice(last, m.index) });
    const s = m[0];
    if (s.startsWith("\\(")) out.push({ t: "math", v: s.slice(2, -2).trim() });
    else if (s.startsWith("**")) out.push({ t: "b", v: s.slice(2, -2) });
    else if (s.startsWith("`")) out.push({ t: "code", v: s.slice(1, -1) });
    else if (s.startsWith("[[")) {
      const [lesson, label] = s.slice(2, -2).split("|");
      out.push({ t: "link", lesson: lesson!.trim(), label: label?.trim() ?? null });
    } else out.push({ t: "i", v: s.slice(1, -1) });
    last = m.index! + s.length;
  }
  if (last < text.length) out.push({ t: "text", v: text.slice(last) });
  return out;
}

/** Every [[lesson-id]] link in a lesson, for the link check. */
export function lessonLinks(lesson: Lesson): string[] {
  const texts: string[] = [lesson.summary];
  for (const s of lesson.steps) for (const b of s.blocks) if ("text" in b) texts.push(b.text);
  for (const q of lesson.quiz) texts.push(q.prompt, q.explain, ...q.choices);
  return texts.flatMap((t) => inline(t).flatMap((tok) => (tok.t === "link" ? [tok.lesson] : [])));
}
