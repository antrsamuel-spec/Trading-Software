/**
 * Writes the Academy's Obsidian notes (D-090) from the same lesson files the app shows.
 *
 *   node scripts/academy_notes.ts          write Notes/Academy/...
 *   node scripts/academy_notes.ts --check  exit 1 if the notes are out of date (run.py test)
 *
 * Node 22.18+ runs this TypeScript file directly (type stripping). The imported modules have
 * no imports of their own, so the app and this script read the lessons identically.
 */
import { existsSync, mkdirSync, readdirSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { dirname, join, relative } from "node:path";
import { fileURLToPath } from "node:url";

import { orderedTracks, relevanceLabel, TAB_LABELS, trackLabel, TRACKS, type Track } from "../frontend/src/academy/curriculum.ts";
import { DEMO_INFO } from "../frontend/src/academy/demoInfo.ts";
import { DRILLS } from "../frontend/src/academy/drills.ts";
import { wordsIn } from "../frontend/src/academy/glossary.ts";
import { exportFigure, FIGURES } from "../frontend/src/academy/figures.ts";
import { CHART_VIEWS, inline, lessonStops, parseLesson, TOUR_INDICATORS, type Block, type ChartView, type Lesson } from "../frontend/src/academy/parse.ts";

const ROOT = join(dirname(fileURLToPath(import.meta.url)), "..");
const LESSON_DIR = join(ROOT, "frontend", "src", "academy", "lessons");
const OUT = join(ROOT, "Notes", "Academy");
const check = process.argv.includes("--check");

const INTERVAL_WORDS: Record<string, string> = {
  "1m": "1-minute", "5m": "5-minute", "15m": "15-minute", "30m": "30-minute", "1h": "1-hour", "2h": "2-hour", "4h": "4-hour", "1d": "daily",
};

// ---- load ---------------------------------------------------------------------------------
const files = readdirSync(LESSON_DIR).filter((f) => f.endsWith(".lesson")).sort();
const sources = new Map<string, string>();
const lessons: Lesson[] = files.map((f) => {
  const lesson = parseLesson(readFileSync(join(LESSON_DIR, f), "utf8"), f);
  sources.set(lesson.id, f);
  return lesson;
});
const tracks = orderedTracks();
const rank = new Map(tracks.map((t, i) => [t.id, i]));
lessons.sort((a, b) => rank.get(a.track)! - rank.get(b.track)! || a.order - b.order);
const trackById = new Map(TRACKS.map((t) => [t.id, t]));
const electives = tracks.filter((t) => t.kind === "elective");

function number(lesson: Lesson): string {
  const track = trackById.get(lesson.track)!;
  if (track.kind === "quant") return `Q${track.order}.${lesson.order}`;
  return track.kind === "core" ? `${track.order}.${lesson.order}` : `E${electives.indexOf(track) + 1}.${lesson.order}`;
}

/** Windows- and Obsidian-safe file name. */
function safe(name: string): string {
  return name.replace(/:/g, " -").replace(/\//g, "-").replace(/[?*"<>|\\]/g, "").replace(/\s+/g, " ").trim();
}

function noteName(lesson: Lesson): string {
  return safe(`AC ${number(lesson)} ${lesson.title}`);
}

function trackFolder(track: Track): string {
  if (track.kind === "quant") return safe(`Quant ${track.order} - ${track.title}`);
  return safe(track.kind === "core" ? `Phase ${track.order} - ${track.title}` : `Elective - ${track.title}`);
}

const byId = new Map([...lessons.flatMap((l) => l.aliases.map((a): [string, Lesson] => [a, l])), ...lessons.map((l): [string, Lesson] => [l.id, l])]);

// ---- Markdown conversion ------------------------------------------------------------------
/** Lesson links become wiki links; sub-headings move one level down under the step headings. */
function md(text: string): string {
  return text.split("\n").map((line) => {
    const heading = /^## (.*)$/.exec(line.trim());
    const body = heading ? `### ${heading[1]}` : line;
    return inline(body).map((tok) => {
      if (tok.t === "math") return `$${tok.v}$`;   // Obsidian renders $…$ as maths
      if (tok.t !== "link") return tok.t === "text" ? tok.v : tok.t === "b" ? `**${tok.v}**` : tok.t === "i" ? `*${tok.v}*` : `\`${tok.v}\``;
      const target = byId.get(tok.lesson);
      if (!target) throw new Error(`unknown lesson link [[${tok.lesson}]]`);
      // Inside a table row the alias pipe must be escaped, or it splits the cell.
      const pipe = body.trim().startsWith("|") ? "\\|" : "|";
      return `[[${noteName(target)}${pipe}${tok.label ?? target.title}]]`;
    }).join("");
  }).join("\n");
}

const listWords = (xs: string[]) => (xs.length < 2 ? xs.join("") : `${xs.slice(0, -1).join(", ")} and ${xs[xs.length - 1]}`);
const quote = (text: string) => text.split("\n").map((l) => (l.trim() ? `> ${l}` : ">")).join("\n");
const usedFigures = new Set<string>();

function block(b: Block, lesson: Lesson): string {
  switch (b.kind) {
    case "md": return md(b.text);
    case "figure":
      usedFigures.add(b.name);
      return `![[fig-${b.name}.svg]]\n*Figure: ${md(b.caption || FIGURES[b.name]!.title)}*`;
    case "tip": return `> [!tip] Tip\n${quote(md(b.text))}`;
    case "warn": return `> [!warning] Careful\n${quote(md(b.text))}`;
    case "drill": return `> [!question] Practice: ${DRILLS[b.name]!.title}\n> In the app this gives a new task with new numbers each time.`;
    case "deeper": return `> [!info] ${b.title}\n${quote(md(b.text))}`;
    case "exercise":
      return [`> [!example] Exercise: ${b.title}`, quote(md(b.text)), ">", "> Start from:", "> ```python", quote(b.starter), "> ```",
        "> In the app, *Run and check* runs your code in the browser and tests it. The solution:", "> ```python", quote(b.solution), "> ```"].join("\n");
    case "chart": {
      const info = DEMO_INFO[b.demo]!;
      const kind = b.type === "footprint" ? "footprint chart" : "candles";
      const extras = [b.days ? `${b.days} days of history` : "", b.gamma ? "gamma levels switched on" : ""].filter(Boolean).join(", ");
      return `> [!example] On the chart: ${info.title}\n` +
        `> **In the app:** this step's *Show on the chart* button opens **${b.symbol}** on **${INTERVAL_WORDS[b.interval]} ${kind}**` +
        `${extras ? ` (${extras})` : ""} and marks ${info.shows}. A card beside the chart reads out the actual numbers.\n>\n` +
        `${quote(md(b.text))}\n>\n` +
        `> **Without the Academy:** Chart tab → Chart: ${b.type === "footprint" ? "Footprint, then Load" : "Candles"} → Symbol ${b.symbol} → timeframe ${b.interval === "1d" ? "1D" : b.interval}` +
        `${b.gamma ? " → tick Gamma levels (estimate)" : ""}.`;
    }
    case "tour":
      if (b.run) return `> [!example] In the app: ${b.run}\n> The *Show me* button opens the Terminal tab, runs \`${b.run}\` and outlines the part described here.\n>\n${quote(md(b.text))}`;
      return `> [!example] In the app: ${TAB_LABELS[b.tab]} tab\n> The *Show me* button opens the ${TAB_LABELS[b.tab]} tab${!b.view ? "" : b.view in CHART_VIEWS ? ` (Chart: ${CHART_VIEWS[b.view as ChartView]})` : b.view in TOUR_INDICATORS ? ` (Bitcoin, with the indicator ${b.view === "expected" ? "Expected range" : "Time quarters"})` : ""} and outlines the part described here.\n>\n${quote(md(b.text))}`;
  }
}

function words(lesson: Lesson): string[] {
  const list = wordsIn(lesson.steps.flatMap((s) => s.blocks.map((b) => ("text" in b ? b.text : ""))).join("\n"), lesson);
  return list.length ? ["> [!abstract]- Words used here", ...list.map((w) => `> - **${w.word}**: ${w.meaning}`), ""] : [];
}

function lessonNote(lesson: Lesson, index: number): string {
  const track = trackById.get(lesson.track)!;
  const prev = lessons[index - 1], next = lessons[index + 1];
  const stops = lessonStops(lesson);
  const nav = [`Up: [[Academy Index]]`, prev ? `Previous: [[${noteName(prev)}|${prev.title}]]` : "", next ? `Next: [[${noteName(next)}|${next.title}]]` : ""]
    .filter(Boolean).join(" · ");
  const out: string[] = [
    "---",
    "tags: [academy, lesson]",
    `lesson: ${lesson.id}`,
    `path: ${track.kind === "core" ? "required" : track.kind === "quant" ? "quant track" : "optional"}`,
    `minutes: ${lesson.minutes}`,
    `source: frontend/src/academy/lessons/${sources.get(lesson.id)}`,
    "---",
    "",
    `# ${number(lesson)} ${lesson.title}`,
    "",
    `> **In plain words:** ${md(lesson.summary)}`,
    "",
    nav,
    "",
    "| | |",
    "|---|---|",
    `| Path | ${trackLabel(track)} · ${track.kind === "core" ? "required, in order" : track.kind === "quant" ? "quant track, in order" : `optional · ${relevanceLabel(track.relevance).toLowerCase()}`} |`,
    `| Kind | ${lesson.scope === "app" ? "A tool of this app" : "General trading knowledge"} |`,
    `| Time | about ${lesson.minutes} minutes |`,
    `| In the app | Academy (cap icon above the settings gear) → lesson ${number(lesson)}${lesson.tools.length ? ` · about the ${listWords(lesson.tools.map((t) => TAB_LABELS[t] ?? t))} tab${lesson.tools.length > 1 ? "s" : ""}` : ""} |`,
    `| Demonstrations | ${stops.filter((s) => s.stop.kind === "chart").length} on the chart, ${stops.filter((s) => s.stop.kind === "tour").length} guided tour stop(s) |`,
    "",
    "*Generated from the lesson file above; edit the lesson file, then run `node scripts/academy_notes.ts`.*",
    "",
    ...(lesson.needs.length ? [`**Learn these first:** ${listWords(lesson.needs.map((id) => `[[${noteName(byId.get(id)!)}|${byId.get(id)!.title}]]`))}`, ""] : []),
    ...(["p1", "p2"].includes(lesson.track) ? [] : words(lesson)),
    "## What you will learn",
    "",
    ...lesson.steps.map((s, i) => `${i + 1}. ${md(s.title)}`),
    lesson.quiz.length ? `${lesson.steps.length + 1}. Check yourself (${lesson.quiz.length} questions)` : "",
    "",
  ];
  lesson.steps.forEach((s, i) => {
    // A lesson that counts its own steps keeps its numbers.
    out.push(`## ${lesson.steps.some((x) => /^Step \d/.test(x.title)) ? "" : `Step ${i + 1}: `}${md(s.title)}`, "");
    for (const b of s.blocks) out.push(block(b, lesson), "");
  });
  if (lesson.quiz.length) {
    out.push("## Check yourself", "");
    lesson.quiz.forEach((q, i) => {
      out.push(`**${i + 1}. ${md(q.prompt)}**`, "");
      q.choices.forEach((c, k) => out.push(`- ${String.fromCharCode(65 + k)}. ${md(c)}`));
      out.push("", `> [!success]- Answer`, `> **${String.fromCharCode(65 + q.answer)}. ${md(q.choices[q.answer]!)}** ${md(q.explain)}`, "");
    });
  }
  out.push("---", "", nav, "");
  return out.join("\n").replace(/\n{3,}/g, "\n\n");
}

function indexNote(): string {
  const total = lessons.reduce((n, l) => n + l.minutes, 0);
  const out: string[] = [
    "---", "tags: [academy, index]", "---", "",
    "# Academy Index", "",
    "> **In plain words:** the app's built-in course: trading from the ground up and every tool in the app, step by step. " +
      "Each lesson below is written out in full here; in the app the same lessons point at real candles and footprints and walk you through each screen.",
    "",
    `Up: [[Index]] · Decision: [[D-090 The Academy - lessons in the app and in the vault|D-090]] · Plain English: [[PE-25 The Academy]]`,
    "",
    `**${lessons.length} lessons**, about ${Math.round(total / 60 * 10) / 10} hours in all. Open it in the app with the cap icon above the settings gear.`,
    "",
    "## How it is organised",
    "",
    "- **Core path**: seven required phases, learned in order. Each builds on the one before.",
    "- **Electives**: optional tracks, sorted by how relevant they are to working with this app.",
    "- Every lesson has numbered steps, diagrams, a \"Go deeper\" section where useful, demonstrations on the live chart or guided tours of the app, and a short quiz.",
    "",
    "## Core path (required, in this order)",
    "",
  ];
  for (const track of tracks) {
    if (track.kind === "quant" && tracks.find((t) => t.kind === "quant") === track) out.push("## Quant track (advanced, in order)", "");
    if (track.kind === "elective" && track === electives[0]) out.push("## Electives (optional, by relevance)", "");
    const list = lessons.filter((l) => l.track === track.id);
    out.push(`### ${trackLabel(track)}${track.kind === "elective" ? ` · ${relevanceLabel(track.relevance)}` : ""}`, "",
      `${track.blurb} ${track.why}`, "",
      "| # | Lesson | Kind | Minutes |", "|---|---|---|---|",
      ...list.map((l) => `| ${number(l)} | [[${noteName(l)}\\|${l.title}]] | ${l.scope === "app" ? "This app" : "General"} | ${l.minutes} |`), "");
  }
  out.push("## For whoever edits the lessons", "",
    "- Source: `frontend/src/academy/lessons/*.lesson` (format described at the top of `frontend/src/academy/parse.ts`).",
    "- After editing, run `node scripts/academy_notes.ts`. `python run.py test` fails if these notes are out of date.",
    "- Chart demonstrations live in `frontend/src/academy/demos.ts`, diagrams in `figures.ts`, the track list in `curriculum.ts`.", "");
  return out.join("\n");
}

// ---- write or check -----------------------------------------------------------------------
const wanted = new Map<string, string>();
lessons.forEach((l, i) => wanted.set(join(OUT, trackFolder(trackById.get(l.track)!), `${noteName(l)}.md`), lessonNote(l, i)));
wanted.set(join(OUT, "Academy Index.md"), indexNote());
for (const name of [...usedFigures].sort()) wanted.set(join(OUT, "assets", `fig-${name}.svg`), exportFigure(name));

function existing(dir: string): string[] {
  if (!existsSync(dir)) return [];
  return readdirSync(dir, { withFileTypes: true }).flatMap((e) => (e.isDirectory() ? existing(join(dir, e.name)) : [join(dir, e.name)]));
}

const stale = existing(OUT).filter((p) => !wanted.has(p));
const changed = [...wanted].filter(([p, text]) => !existsSync(p) || readFileSync(p, "utf8") !== text).map(([p]) => p);

if (check) {
  if (changed.length || stale.length) {
    console.error(`Academy notes are out of date (${changed.length} to write, ${stale.length} to remove). Run: node scripts/academy_notes.ts`);
    for (const p of [...changed, ...stale].slice(0, 10)) console.error(`  ${relative(ROOT, p)}`);
    process.exit(1);
  }
  console.log(`Academy notes up to date: ${lessons.length} lessons, ${usedFigures.size} figures.`);
} else {
  for (const p of stale) rmSync(p);
  for (const p of changed) {
    mkdirSync(dirname(p), { recursive: true });
    writeFileSync(p, wanted.get(p)!, "utf8");
  }
  console.log(`Academy notes: ${changed.length} written, ${stale.length} removed, ${wanted.size - changed.length} unchanged ` +
    `(${lessons.length} lessons, ${usedFigures.size} figures).`);
}
