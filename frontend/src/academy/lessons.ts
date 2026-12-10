/** Every lesson, parsed from the .lesson files next to this module (D-090). */
import { sortLessons } from "./curriculum";
import { parseExam, parseLesson, type Exam, type Lesson } from "./parse";

const files = import.meta.glob("./lessons/*.lesson", { query: "?raw", import: "default", eager: true }) as Record<string, string>;

export const LESSONS: Lesson[] = sortLessons(Object.entries(files).map(([path, text]) => parseLesson(text, path)));

export const LESSON_BY_ID: Map<string, Lesson> = new Map(
  // Ids of merged lessons still lead to the lesson that replaced them.
  [...LESSONS.flatMap((l) => l.aliases.map((a): [string, Lesson] => [a, l])), ...LESSONS.map((l): [string, Lesson] => [l.id, l])]);

const examFiles = import.meta.glob("./exams/*.exam", { query: "?raw", import: "default", eager: true }) as Record<string, string>;

/** Final tests by track id (D-104). */
export const EXAMS: Map<string, Exam> = new Map(Object.entries(examFiles).map(([path, text]) => {
  const exam = parseExam(text, path);
  return [exam.track, exam];
}));

/** Lesson number as shown on the cards: phase.lesson for core tracks, Q.lesson for the quant track, E.lesson for electives. */
export function lessonNumber(lesson: Lesson, trackIndex: number, kind: "core" | "quant" | "elective"): string {
  return kind === "core" ? `${trackIndex}.${lesson.order}` : `${kind === "quant" ? "Q" : "E"}${trackIndex}.${lesson.order}`;
}
