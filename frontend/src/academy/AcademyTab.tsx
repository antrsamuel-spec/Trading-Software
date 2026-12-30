/**
 * The Academy (D-090): required phases and optional tracks on the home page, and a
 * step-by-step reader for each lesson with diagrams, "show on the chart" demonstrations,
 * guided tours of the tools and a short quiz.
 */
import { useEffect, useMemo, useState } from "react";

import { CapIcon } from "../components/Icons";
import { orderedTracks, relevanceLabel, TAB_LABELS, trackLabel, TRACKS, type Track } from "./curriculum";
import { DEMO_INFO } from "./demoInfo";
import { DRILLS } from "./drills";
import { ExerciseView } from "./Exercise";
import { Drill, ExamView } from "./Practice";
import { wordsIn } from "./glossary";
import { FIGURES } from "./figures";
import { useAcademyNav } from "./guide";
import { EXAMS, LESSON_BY_ID, LESSONS, lessonNumber } from "./lessons";
import { Markdown } from "./Markdown";
import { lessonStops, type Block, type Lesson } from "./parse";
import { BASICS, PATH_BY_ID, PATHS, pathSections } from "./paths";
import { choosePath, markDone, recordQuiz, recordStep, resetProgress, setBasics, useProgress, type Progress } from "./progress";

export interface AcademyRoute {
  lesson: string | null;
  step: number;
}

interface Props {
  route: AcademyRoute;
  onRoute: (route: AcademyRoute) => void;
  visible: boolean;
}

const TRACK_BY_ID = new Map(TRACKS.map((t) => [t.id, t]));

function trackIndex(track: Track): number {
  return track.kind !== "elective" ? track.order : orderedTracks().filter((t) => t.kind === "elective").indexOf(track) + 1;
}

function numberOf(lesson: Lesson): string {
  const track = TRACK_BY_ID.get(lesson.track)!;
  return lessonNumber(lesson, trackIndex(track), track.kind);
}

/** The lessons of the chosen path in their order; every lesson where no path is chosen (D-194). */
function pathLessons(progress: Progress): Lesson[] {
  const path = PATH_BY_ID.get(progress.path);
  return path ? pathSections(path, progress.basics[path.id] ?? false).flatMap((s) => s.lessons).flatMap((id) => LESSON_BY_ID.get(id) ?? []) : LESSONS;
}

/** The first lesson not done yet, in the order of the chosen path. */
export function recommended(progress: Progress): Lesson | null {
  return pathLessons(progress).find((l) => !progress.done[l.id]) ?? null;
}

function Ring({ value, total }: { value: number; total: number }) {
  const r = 22, c = 2 * Math.PI * r, share = total ? value / total : 0;
  return (
    <svg className="ac-ring" viewBox="0 0 56 56" width="56" height="56" aria-hidden="true">
      <circle cx="28" cy="28" r={r} className="ac-ring-track" />
      <circle cx="28" cy="28" r={r} className="ac-ring-fill" strokeDasharray={`${c * share} ${c}`} transform="rotate(-90 28 28)" />
      <text x="28" y="32" textAnchor="middle">{Math.round(share * 100)}%</text>
    </svg>
  );
}

function stopCount(lesson: Lesson) {
  const stops = lessonStops(lesson);
  return { charts: stops.filter((s) => s.stop.kind === "chart").length, tours: stops.filter((s) => s.stop.kind === "tour").length };
}

function LessonCard({ lesson, progress, next, onOpen, place }: { lesson: Lesson; progress: Progress; next: boolean; onOpen: () => void; /** Its number on the chosen path. */ place?: number }) {
  const done = Boolean(progress.done[lesson.id]);
  const started = progress.step[lesson.id] !== undefined;
  const { charts, tours } = stopCount(lesson);
  const quiz = progress.quiz[lesson.id];
  return (
    <button type="button" className={`ac-card${done ? " done" : ""}${next ? " next" : ""}`} id={`lesson-${lesson.id}`} onClick={onOpen}>
      <span className="ac-card-top">
        <span className="ac-num">{place ?? numberOf(lesson)}</span>
        {next && <span className="ac-tag next">Next up</span>}
        {done ? <span className="ac-check" title="Done">✓</span> : started && <span className="ac-tag">In progress</span>}
      </span>
      <span className="ac-card-title">{lesson.title}</span>
      <span className="ac-card-summary">{lesson.summary}</span>
      <span className="ac-card-meta">
        <span>{lesson.minutes} min</span>
        <span className={`ac-scope ${lesson.scope}`}>{lesson.scope === "app" ? "In this app" : "General"}</span>
        {charts > 0 && <span title="Demonstrations on the chart">◉ {charts} on chart</span>}
        {tours > 0 && <span title="Guided tours of the app">◎ {tours} tour{tours > 1 ? "s" : ""}</span>}
        {quiz && <span title="Quiz score">{quiz.correct}/{quiz.total}</span>}
      </span>
    </button>
  );
}

function ExamCard({ track, progress, onOpen }: { track: Track; progress: Progress; onOpen: (id: string) => void }) {
  const exam = EXAMS.get(track.id)!, best = progress.exam[track.id];
  return (
    <div className="ac-demo ac-exam-card">
      <div className="ac-demo-icon">✎</div>
      <div className="ac-demo-text">
        <b>Final test: {track.title}</b>
        <span className="muted small">{exam.questions.length + exam.drills.length} questions · 80 % to pass
          {best ? ` · best ${best.best}/${best.total}${best.passed ? " · passed ✓" : ""}` : ""}</span>
      </div>
      <button type="button" className="primary" id={`exam-${track.id}`} onClick={() => onOpen(`exam:${track.id}`)}>Take the test ▸</button>
    </div>
  );
}

function Home({ onOpen }: { onOpen: (id: string) => void }) {
  const progress = useProgress();
  const [query, setQuery] = useState("");
  const [confirmReset, setConfirmReset] = useState(false);
  const next = recommended(progress);
  const path = PATH_BY_ID.get(progress.path), basics = path ? progress.basics[path.id] : undefined;
  const mine = pathLessons(progress);
  const done = mine.filter((l) => progress.done[l.id]).length;
  const last = progress.last ? LESSON_BY_ID.get(progress.last) : undefined;
  const resume = last && !progress.done[last.id] && mine.includes(last) ? last : next;
  const q = query.trim().toLowerCase();
  const match = (l: Lesson) => !q || [l.title, l.summary, ...l.steps.map((s) => s.title)].some((t) => t.toLowerCase().includes(q));
  const tracks = orderedTracks();
  const section = (kind: "core" | "quant" | "elective") => tracks.filter((t) => t.kind === kind).map((track) => {
    const lessons = LESSONS.filter((l) => l.track === track.id);
    const shown = lessons.filter(match);
    if (!shown.length) return null;
    const finished = lessons.filter((l) => progress.done[l.id]).length;
    return (
      <section key={track.id} className={`ac-track ${kind}`} id={`track-${track.id}`}>
        <div className="ac-track-head">
          {kind !== "elective"
            ? <span className="ac-phase">{kind === "quant" ? "Quant" : "Phase"} {track.order}</span>
            : <span className="ac-relevance" title={relevanceLabel(track.relevance)}>
                {[1, 2, 3, 4, 5].map((k) => <i key={k} className={k <= track.relevance ? "on" : ""} />)}
                <span>{relevanceLabel(track.relevance)}</span>
              </span>}
          <h4>{track.title}</h4>
          <span className="ac-count">{finished}/{lessons.length}</span>
          <span className="ac-bar"><i style={{ width: `${(finished / lessons.length) * 100}%` }} /></span>
        </div>
        <p className="ac-why">{track.blurb} <span className="muted">{track.why}</span></p>
        <div className="ac-grid">
          {shown.map((l) => <LessonCard key={l.id} lesson={l} progress={progress} next={next?.id === l.id} onOpen={() => onOpen(l.id)} />)}
        </div>
        {EXAMS.has(track.id) && !q && <ExamCard track={track} progress={progress} onOpen={onOpen} />}
      </section>
    );
  });
  const total = mine.length;
  // A path: its sections in order, each lesson with its number on the way.
  let place = 0;
  const parts = path && !q ? pathSections(path, basics ?? false).map((s, i) => {
    const lessons = s.lessons.flatMap((id) => LESSON_BY_ID.get(id) ?? []), finished = lessons.filter((l) => progress.done[l.id]).length;
    return (
      <section key={s.title} className="ac-track core" id={`path-part-${i}`}>
        <div className="ac-track-head">
          <span className="ac-phase">Part {i + 1}</span>
          <h4>{s.title}</h4>
          <span className="ac-count">{finished}/{lessons.length}</span>
          <span className="ac-bar"><i style={{ width: `${(finished / lessons.length) * 100}%` }} /></span>
        </div>
        <p className="ac-why muted">{s.why}</p>
        <div className="ac-grid">{lessons.map((l) => <LessonCard key={l.id} lesson={l} place={++place} progress={progress} next={next?.id === l.id} onOpen={() => onOpen(l.id)} />)}</div>
      </section>
    );
  }) : null;
  // Final tests of the phases the path holds completely.
  const exams = path ? tracks.filter((t) => EXAMS.has(t.id) && LESSONS.filter((l) => l.track === t.id).every((l) => mine.includes(l))) : [];
  return (
    <div className="panel academy" id="academy-home">
      <nav className="ac-paths" id="ac-paths" aria-label="Your learning path">
        <div className="ac-path-choices" role="radiogroup" aria-label="Learning path">
          <b>Your path</b>
          {[{ id: "all", title: "All lessons", summary: "Everything, by phase and track." }, ...PATHS].map((p) => (
            <button key={p.id} type="button" role="radio" aria-checked={(path?.id ?? "all") === p.id} id={`path-${p.id}`} title={p.summary} onClick={() => choosePath(p.id)}>{p.title}</button>
          ))}
        </div>
        <div className="ac-path-note">
          <span className="muted small">{path ? path.summary : "Pick a path to see only the lessons that matter for it, in order. Your progress stays whichever you choose."}</span>
          {path && basics !== undefined && <button type="button" className="btn ghost" id="ac-basics-change" onClick={() => setBasics(path.id, !basics)}>{basics ? "Leave out the basics" : "Add the basics"}</button>}
        </div>
        {path && basics === undefined && (
          <div className="ac-basics-ask" id="ac-basics-ask">
            <span><b>Start with the basics?</b> Reading price and this app's charts: {BASICS.lessons.length} lessons, {BASICS.lessons.reduce((n, id) => n + (LESSON_BY_ID.get(id)?.minutes ?? 0), 0)} minutes.</span>
            <button type="button" className="primary" id="ac-basics-yes" onClick={() => setBasics(path.id, true)}>Include them</button>
            <button type="button" id="ac-basics-skip" onClick={() => setBasics(path.id, false)}>Skip them</button>
          </div>
        )}
      </nav>
      <header className="ac-hero">
        <span className="ac-hero-icon"><CapIcon size={30} /></span>
        <div className="ac-hero-text">
          <h2>Academy</h2>
          <p className="muted">Trading from the ground up, and every tool in this app, one step at a time. Lessons point at real
            candles and footprints on the chart and walk you through each screen.</p>
        </div>
        <div className="ac-hero-progress">
          <Ring value={done} total={total} />
          <div><b>{done} of {total}</b><span className="muted small">lessons done</span></div>
        </div>
        {resume && (
          <button type="button" className="primary ac-continue" id="ac-continue" onClick={() => onOpen(resume.id)}>
            {done || progress.last ? "Continue" : "Start"}: {resume.title} ▸
          </button>
        )}
      </header>
      <div className="ac-search-row">
        <input id="ac-search" type="search" placeholder="Search lessons, e.g. delta, stop, overfitting…" value={query}
          onChange={(e) => setQuery(e.target.value)} />
        <span className="muted small">{mine.reduce((n, l) => n + l.minutes, 0)} minutes {path ? "on this path" : "in all"} · progress is kept in this browser</span>
        <button type="button" id="ac-reset" className={confirmReset ? "danger" : ""}
          onClick={() => { if (confirmReset) { resetProgress(); setConfirmReset(false); } else setConfirmReset(true); }}
          onBlur={() => setConfirmReset(false)}>
          {confirmReset ? "Click again to reset" : "Reset progress"}
        </button>
      </div>
      {parts ? <>
        {parts}
        {exams.length > 0 && <><h3 className="ac-section"><span>Final tests</span><small>For the phases this path covers completely</small></h3>
          {exams.map((t) => <ExamCard key={t.id} track={t} progress={progress} onOpen={onOpen} />)}</>}
      </> : <>
        <h3 className="ac-section"><span>Core path</span><small>Required · learn in this order</small></h3>
        {section("core")}
        <h3 className="ac-section"><span>Quant track</span><small>Advanced · the mathematics and statistics of systematic trading, with Python exercises</small></h3>
        {section("quant")}
        <h3 className="ac-section"><span>Electives</span><small>Optional · sorted by relevance to this app</small></h3>
        {section("elective")}
      </>}
      {q && !LESSONS.some(match) && <p className="muted">No lesson matches "{query}".</p>}
    </div>
  );
}

function Figure({ name, caption }: { name: string; caption: string }) {
  const figure = FIGURES[name];
  if (!figure) return null;
  return (
    <figure className="figure">
      {/* Our own static SVG text from figures.ts, never user input. */}
      <div className="figure-art" dangerouslySetInnerHTML={{ __html: figure.svg }} />
      <figcaption>{caption || figure.title}</figcaption>
    </figure>
  );
}

function BlockView({ block, lesson, stopIndex }: { block: Block; lesson: Lesson; stopIndex: number }) {
  const nav = useAcademyNav();
  switch (block.kind) {
    case "md": return <Markdown text={block.text} />;
    case "figure": return <Figure name={block.name} caption={block.caption} />;
    case "tip": return <div className="ac-callout tip"><b>Tip</b><Markdown text={block.text} /></div>;
    case "warn": return <div className="ac-callout warn"><b>Careful</b><Markdown text={block.text} /></div>;
    case "drill": return <Drill name={block.name} title={DRILLS[block.name]?.title ?? block.name} />;
    case "exercise": return <ExerciseView exercise={block} />;
    case "deeper":
      return (
        <details className="ac-deeper">
          <summary>{block.title}</summary>
          <Markdown text={block.text} />
        </details>
      );
    case "chart": {
      const info = DEMO_INFO[block.demo];
      return (
        <div className="ac-demo">
          <div className="ac-demo-icon">◉</div>
          <div className="ac-demo-text">
            <b>On the chart · {info?.title ?? block.demo}</b>
            <span className="muted small">{block.symbol} · {block.interval}{block.type === "footprint" ? " · footprint" : ""} — shows {info?.shows ?? "a demonstration"}.</span>
          </div>
          <button type="button" className="primary" id={`ac-show-${stopIndex}`} onClick={() => nav.startGuide(lesson.id, stopIndex)}>
            Show on the chart ▸
          </button>
        </div>
      );
    }
    case "tour":
      return (
        <div className="ac-demo tour">
          <div className="ac-demo-icon">◎</div>
          <div className="ac-demo-text">
            <b>In the app · {block.run ? <>Desktop, <kbd>{block.run}</kbd></> : TAB_LABELS[block.tab] ?? block.tab}</b>
            <span className="muted small">Opens the {block.run ? "page" : "tab"} and highlights the part this step is about.</span>
          </div>
          <button type="button" id={`ac-show-${stopIndex}`} onClick={() => nav.startGuide(lesson.id, stopIndex)}>Show me ▸</button>
        </div>
      );
  }
}

function Quiz({ lesson, onNext }: { lesson: Lesson; onNext: () => void }) {
  const [answers, setAnswers] = useState<Record<number, number>>({});
  const progress = useProgress();
  const count = Object.keys(answers).length;
  const correct = lesson.quiz.filter((q, i) => answers[i] === q.answer).length;
  const finished = count === lesson.quiz.length;
  useEffect(() => {
    if (!finished) return;
    recordQuiz(lesson.id, correct, lesson.quiz.length);
    markDone(lesson.id);
  }, [finished, correct, lesson.id, lesson.quiz.length]);
  const previous = progress.quiz[lesson.id];
  return (
    <div className="ac-quiz" id="ac-quiz">
      {previous && !count && <p className="muted small">Last time: {previous.correct} of {previous.total} right.</p>}
      {lesson.quiz.map((q, i) => {
        const chosen = answers[i];
        return (
          <div key={i} className="ac-question" id={`ac-q-${i}`}>
            <p className="ac-prompt"><span>{i + 1}</span>{q.prompt}</p>
            <div className="ac-choices">
              {q.choices.map((c, k) => {
                const state = chosen === undefined ? "" : k === q.answer ? "right" : k === chosen ? "wrong" : "dim";
                return (
                  <button key={k} type="button" className={`ac-choice ${state}`} disabled={chosen !== undefined}
                    id={`ac-q-${i}-${k}`} onClick={() => setAnswers((a) => ({ ...a, [i]: k }))}>
                    {c}
                  </button>
                );
              })}
            </div>
            {chosen !== undefined && (
              <div className={`ac-explain ${chosen === q.answer ? "right" : "wrong"}`}>
                <b>{chosen === q.answer ? "Right." : "Not quite."}</b> <Markdown text={q.explain} className="md inline" />
              </div>
            )}
          </div>
        );
      })}
      {finished && (
        <div className="ac-result" id="ac-result">
          <b>{correct} of {lesson.quiz.length} right.</b>
          <span className="muted">{correct === lesson.quiz.length ? "Lesson complete." : "Lesson marked as done; read the explanations above for the ones you missed."}</span>
          <button type="button" onClick={() => setAnswers({})}>Try again</button>
          <button type="button" className="primary" id="ac-next-lesson" onClick={onNext}>Next lesson ▸</button>
        </div>
      )}
    </div>
  );
}

function LessonView({ lesson, step, onRoute }: { lesson: Lesson; step: number; onRoute: (r: AcademyRoute) => void }) {
  const progress = useProgress();
  const finalIndex = lesson.steps.length; // the quiz, or the finish page
  const index = Math.min(Math.max(0, step), finalIndex);
  const stops = useMemo(() => lessonStops(lesson), [lesson]);
  const track = TRACK_BY_ID.get(lesson.track)!;
  // On a path, "next" is the next lesson of the path; a lesson from elsewhere leads on as usual.
  const path = PATH_BY_ID.get(progress.path), mine = pathLessons(progress), at = mine.indexOf(lesson);
  const nextLesson = at >= 0 ? mine[at + 1] : LESSONS[LESSONS.indexOf(lesson) + 1];
  const done = Boolean(progress.done[lesson.id]);
  useEffect(() => recordStep(lesson.id, index), [lesson.id, index]);
  const go = (s: number) => onRoute({ lesson: lesson.id, step: s });
  const openNext = () => onRoute(nextLesson ? { lesson: nextLesson.id, step: 0 } : { lesson: null, step: 0 });
  const current = lesson.steps[index];
  const words = useMemo(() => ["p1", "p2"].includes(lesson.track) ? [] : wordsIn(lesson.steps.flatMap((s) => s.blocks.map((b) => ("text" in b ? b.text : ""))).join("\n"), lesson), [lesson]);
  const needs = lesson.needs.flatMap((id) => LESSON_BY_ID.get(id) ?? []);
  let stopCursor = stops.findIndex((s) => s.step === index);
  return (
    <div className="panel academy lesson" id="academy-lesson" data-lesson={lesson.id}>
      <div className="ac-crumbs">
        <button type="button" id="ac-home" onClick={() => onRoute({ lesson: null, step: 0 })}>◂ Academy</button>
        <span className="muted">{path && at >= 0 ? `${path.title} · lesson ${at + 1} of ${mine.length}` : <>{trackLabel(track)}{track.kind === "elective" ? ` · optional · ${relevanceLabel(track.relevance).toLowerCase()}` : track.kind === "quant" ? " · quant track" : " · required"}</>}</span>
      </div>
      <div className="ac-lesson">
        <aside className="ac-outline">
          <span className="ac-num">{numberOf(lesson)}</span>
          <h3>{lesson.title}</h3>
          <p className="muted small">{lesson.summary}</p>
          <p className="ac-outline-meta">
            <span>{lesson.minutes} min</span>
            <span className={`ac-scope ${lesson.scope}`}>{lesson.scope === "app" ? "In this app" : "General"}</span>
            {done && <span className="ac-check">✓ done</span>}
          </p>
          {needs.length > 0 && (
            <div className="ac-needs" id="ac-needs">
              <b className="small">Learn these first</b>
              {needs.map((n) => (
                <button key={n.id} type="button" className={progress.done[n.id] ? "seen" : ""} onClick={() => onRoute({ lesson: n.id, step: 0 })}>
                  {progress.done[n.id] ? "✓" : "○"} {n.title}
                </button>
              ))}
            </div>
          )}
          {words.length > 0 && (
            <details className="ac-words" id="ac-words">
              <summary>Words used here ({words.length})</summary>
              <dl>{words.map((w) => <div key={w.word}><dt>{w.word}</dt><dd>{w.meaning}</dd></div>)}</dl>
            </details>
          )}
          <ol>
            {lesson.steps.map((s, i) => (
              <li key={i}>
                <button type="button" aria-current={i === index ? "step" : undefined} className={i < index ? "seen" : ""}
                  id={`ac-step-${i}`} onClick={() => go(i)}>{s.title}</button>
              </li>
            ))}
            <li>
              <button type="button" aria-current={index === finalIndex ? "step" : undefined} id="ac-step-quiz" onClick={() => go(finalIndex)}>
                {lesson.quiz.length ? "Check yourself" : "Finish"}
              </button>
            </li>
          </ol>
        </aside>
        <article className="ac-step" id="ac-step">
          <div className="ac-step-head">
            <span>{index < finalIndex ? `Step ${index + 1} of ${lesson.steps.length}` : lesson.quiz.length ? "Quiz" : "Finish"}</span>
            <span className="ac-dots">
              {[...lesson.steps, null].map((_, i) => <i key={i} className={i === index ? "on" : i < index ? "seen" : ""} />)}
            </span>
          </div>
          {current ? (
            <>
              <h2>{current.title}</h2>
              {current.blocks.map((b, k) => {
                const isStop = b.kind === "chart" || b.kind === "tour";
                const id = isStop ? stopCursor++ : -1;
                return <BlockView key={`${index}-${k}`} block={b} lesson={lesson} stopIndex={id} />;
              })}
            </>
          ) : (
            <>
              <h2>{lesson.quiz.length ? "Check yourself" : "Finish"}</h2>
              {lesson.quiz.length ? <Quiz key={lesson.id} lesson={lesson} onNext={openNext} /> : (
                <div className="ac-result">
                  <button type="button" className="primary" id="ac-finish" onClick={() => { markDone(lesson.id); openNext(); }}>
                    Mark as done{nextLesson ? " and continue ▸" : ""}
                  </button>
                </div>
              )}
            </>
          )}
          <nav className="ac-step-nav">
            <button type="button" id="ac-prev" disabled={index === 0} onClick={() => go(index - 1)}>◂ Previous</button>
            {index < finalIndex
              ? <button type="button" className="primary" id="ac-next" onClick={() => go(index + 1)}>
                  {index + 1 === finalIndex ? (lesson.quiz.length ? "Check yourself ▸" : "Finish ▸") : "Next ▸"}
                </button>
              : nextLesson && <button type="button" id="ac-skip" onClick={openNext}>Next lesson: {nextLesson.title} ▸</button>}
          </nav>
        </article>
      </div>
    </div>
  );
}

export function AcademyTab({ route, onRoute, visible }: Props) {
  const lesson = route.lesson ? LESSON_BY_ID.get(route.lesson) : undefined;
  // Arrow keys move between steps while a lesson is open (not while typing).
  useEffect(() => {
    if (!visible || !lesson) return;
    const onKey = (e: KeyboardEvent) => {
      const el = e.target as HTMLElement | null;
      if (el && (el.tagName === "INPUT" || el.tagName === "SELECT" || el.tagName === "TEXTAREA")) return;
      if (e.key === "ArrowRight") onRoute({ lesson: lesson.id, step: Math.min(route.step + 1, lesson.steps.length) });
      if (e.key === "ArrowLeft") onRoute({ lesson: lesson.id, step: Math.max(route.step - 1, 0) });
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [visible, lesson, route.step, onRoute]);
  // Each new page starts at the top.
  useEffect(() => {
    document.getElementById("academy-panel")?.scrollTo({ top: 0 });
  }, [route.lesson, route.step]);
  const examTrack = route.lesson?.startsWith("exam:") ? TRACK_BY_ID.get(route.lesson.slice(5)) : undefined;
  const exam = examTrack && EXAMS.get(examTrack.id);
  if (examTrack && exam) return <ExamView key={examTrack.id} track={examTrack} exam={exam} onHome={() => onRoute({ lesson: null, step: 0 })} />;
  return lesson ? <LessonView lesson={lesson} step={route.step} onRoute={onRoute} />
    : <Home onOpen={(id) => onRoute({ lesson: id, step: 0 })} />;
}
