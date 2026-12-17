/** A small cap button next to a tool: opens the lesson that explains it (D-090). Icon only (D-132). */
import { CapIcon } from "../components/Icons";
import { usePid } from "../ids";
import { useAcademyNav } from "./guide";
import { LESSON_BY_ID } from "./lessons";
import { useProgress } from "./progress";

export function LearnLink({ lesson, label }: { lesson: string; label?: string }) {
  const pid = usePid();
  const nav = useAcademyNav();
  const progress = useProgress();
  const target = LESSON_BY_ID.get(lesson);
  if (!target) return null;
  const done = Boolean(progress.done[lesson]);
  return (
    <button type="button" className={`learn-link${done ? " done" : ""}`} id={pid(`learn-${lesson}`)}
      title={`Academy: ${target.title}${done ? " (done)" : ""}`} onClick={() => nav.openLesson(lesson)}>
      <CapIcon size={13} />
      {label && <span className="sr-only">{label}</span>}
    </button>
  );
}
