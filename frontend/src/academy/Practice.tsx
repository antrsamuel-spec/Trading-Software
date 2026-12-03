/** Practice tasks and final tests (D-104). Task numbers are new each time; answers are calculated. */
import { useState } from "react";

import type { Track } from "./curriculum";
import { DRILLS, isRight, readNumber, type Task } from "./drills";
import { Markdown } from "./Markdown";
import type { Exam } from "./parse";
import { recordExam, useProgress } from "./progress";

export function Drill({ name, title }: { name: string; title: string }) {
  const [task, setTask] = useState<Task>(() => DRILLS[name]!.make(Math.random));
  const [text, setText] = useState("");
  const [shown, setShown] = useState(false);
  const [score, setScore] = useState({ right: 0, total: 0 });
  const valid = readNumber(text) !== null;
  const right = isRight(task, text);
  const answer = () => {
    if (shown || !valid) return;
    setShown(true);
    setScore((s) => ({ right: s.right + (right ? 1 : 0), total: s.total + 1 }));
  };
  const again = () => { setTask(DRILLS[name]!.make(Math.random)); setText(""); setShown(false); };
  return (
    <div className="ac-drill" id={`drill-${name}`}>
      <b>Practice · {title}</b>
      <p>{task.prompt}</p>
      <form className="ac-drill-row" onSubmit={(e) => { e.preventDefault(); answer(); }}>
        <input aria-label="Your answer" inputMode="text" autoComplete="off" value={text} disabled={shown} onChange={(e) => setText(e.target.value)} />
        <span className="muted">{task.unit}</span>
        {!shown ? <button type="submit" disabled={!valid}>Check</button>
          : <button type="button" className="primary" onClick={again}>New numbers ▸</button>}
        {score.total > 0 && <span className="muted small">{score.right} of {score.total} right</span>}
      </form>
      {shown && <div className={`ac-explain ${right ? "right" : "wrong"}`}><b>{right ? "Right." : "Not quite."}</b> {task.how}</div>}
    </div>
  );
}

function shuffled<T>(items: T[]): T[] {
  const out = [...items];
  for (let i = out.length - 1; i > 0; i--) {
    const k = Math.floor(Math.random() * (i + 1));
    [out[i], out[k]] = [out[k]!, out[i]!];
  }
  return out;
}

type Item =
  | { kind: "choice"; prompt: string; choices: string[]; answer: string; explain: string }
  | { kind: "task"; task: Task };

function makeItems(exam: Exam): Item[] {
  return shuffled<Item>([
    ...exam.questions.map((q): Item => ({ kind: "choice", prompt: q.prompt, choices: shuffled(q.choices), answer: q.choices[q.answer]!, explain: q.explain })),
    ...exam.drills.map((d): Item => ({ kind: "task", task: DRILLS[d]!.make(Math.random) })),
  ]);
}

const itemRight = (item: Item, given: string | undefined) =>
  given !== undefined && (item.kind === "choice" ? given === item.answer : isRight(item.task, given));

export function ExamView({ track, exam, onHome }: { track: Track; exam: Exam; onHome: () => void }) {
  const [items, setItems] = useState(() => makeItems(exam));
  const [given, setGiven] = useState<Record<number, string>>({});
  const [done, setDone] = useState(false);
  const best = useProgress().exam[track.id];
  const answered = items.filter((it, i) => (it.kind === "choice" ? given[i] !== undefined : readNumber(given[i] ?? "") !== null)).length;
  const correct = items.filter((it, i) => itemRight(it, given[i])).length;
  const pass = correct / items.length >= 0.8;
  const finish = () => {
    setDone(true);
    recordExam(track.id, correct, items.length);
    document.getElementById("academy-panel")?.scrollTo({ top: 0 });
  };
  const restart = () => { setItems(makeItems(exam)); setGiven({}); setDone(false); };
  return (
    <div className="panel academy ac-exam" id="academy-exam" data-track={track.id}>
      <div className="ac-crumbs"><button type="button" id="ac-home" onClick={onHome}>◂ Academy</button>
        <span className="muted">Final test · 80 % to pass{best ? ` · best so far ${best.best}/${best.total}` : ""}</span></div>
      <h2>Final test: {track.title}</h2>
      <p className="muted">Answers are shown at the end. Keep notes closed: the test should show what you can do alone.
        The order and the numbers change each time.</p>
      {done && (
        <div className="ac-result" id="exam-result">
          <b>{correct} of {items.length} right. {pass ? "Passed." : "Not passed yet."}</b>
          <span className="muted">{pass ? "You know this topic's material. Whether an idea makes money is a separate question that only testing answers."
            : "Read the explanations below, go back to those lessons and try again."}</span>
          <button type="button" id="exam-again" onClick={restart}>Try again</button>
        </div>
      )}
      <div className="ac-quiz">
        {items.map((it, i) => {
          const right = itemRight(it, given[i]);
          return (
            <div key={i} className="ac-question" id={`exam-q-${i}`}>
              <p className="ac-prompt"><span>{i + 1}</span>{it.kind === "choice" ? it.prompt : it.task.prompt}</p>
              {it.kind === "choice" ? (
                <div className="ac-choices">
                  {it.choices.map((c) => (
                    <button key={c} type="button" disabled={done} aria-pressed={given[i] === c}
                      className={`ac-choice ${done ? (c === it.answer ? "right" : c === given[i] ? "wrong" : "dim") : given[i] === c ? "picked" : ""}`}
                      onClick={() => setGiven((g) => ({ ...g, [i]: c }))}>{c}</button>
                  ))}
                </div>
              ) : (
                <div className="ac-drill-row">
                  <input aria-label="Your answer" autoComplete="off" disabled={done} value={given[i] ?? ""} onChange={(e) => setGiven((g) => ({ ...g, [i]: e.target.value }))} />
                  <span className="muted">{it.task.unit}</span>
                </div>
              )}
              {done && (
                <div className={`ac-explain ${right ? "right" : "wrong"}`}><b>{right ? "Right." : "Not quite."}</b>{" "}
                  {it.kind === "choice" ? <Markdown text={it.explain} className="md inline" /> : it.task.how}</div>
              )}
            </div>
          );
        })}
      </div>
      {!done && (
        <div className="ac-result">
          <span className="muted">{answered} of {items.length} answered</span>
          <button type="button" className="primary" id="exam-finish" disabled={answered < items.length} onClick={finish}>Finish the test</button>
        </div>
      )}
    </div>
  );
}
