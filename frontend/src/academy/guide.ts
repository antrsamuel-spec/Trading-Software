/** Academy navigation (D-090): which lesson is open, and the guide that drives the app. */
import { createContext, useContext } from "react";

import type { ChartStop } from "./parse";

/** A chart demonstration handed to the Chart tab; `key` changes once per demonstration. */
export interface DemoRequest {
  stop: ChartStop;
  key: string;
}

export interface AcademyNav {
  /** Open a lesson (at a step) in the Academy tab. */
  openLesson(id: string, step?: number): void;
  /** Start the in-app guide at one of a lesson's chart or tour stops. */
  startGuide(id: string, stop: number): void;
}

export const AcademyNavContext = createContext<AcademyNav>({ openLesson() {}, startGuide() {} });

export function useAcademyNav(): AcademyNav {
  return useContext(AcademyNavContext);
}
