/** Every lesson, parsed from the .lesson files next to this module (D-090). */
import { sortLessons } from "./curriculum";
import { parseLesson, type Lesson } from "./parse";

const files = import.meta.glob("./lessons/*.lesson", { query: "?raw", import: "default", eager: true }) as Record<string, string>;

export const LESSONS: Lesson[] = sortLessons(Object.entries(files).map(([path, text]) => parseLesson(text, path)));

export const LESSON_BY_ID: Map<string, Lesson> = new Map(LESSONS.map((l) => [l.id, l]));

/** Lesson number as shown on the cards: phase.lesson for core tracks, E.lesson for electives. */
export function lessonNumber(lesson: Lesson, trackIndex: number, core: boolean): string {
  return core ? `${trackIndex}.${lesson.order}` : `E${trackIndex}.${lesson.order}`;
}
