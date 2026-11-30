// Element ids inside a chart of the multi-chart layout (D-097). The first chart keeps the plain ids that
// scripts/ui_check.mjs and the Academy tours use ("chart", "readout", "symbol" ...); the others get "c2-", "c3-" ...
import { createContext, useContext } from "react";

export const IdPrefix = createContext("");

/** `pid("readout")` -> "readout" in the first chart, "c2-readout" in the second. */
export function usePid(): (name: string) => string {
  const prefix = useContext(IdPrefix);
  return (name: string) => prefix + name;
}
