/** Shows the whole history of a small chart, and keeps showing it when the chart gets a new size (D-142): the chart library
 * keeps the bar width instead, which left half of an enlarged panel empty. Stops once somebody zooms or moves the chart. */
import type { IChartApi } from "lightweight-charts";

/** Pixels left free at both ends: the names of the first and the last date are centred on them and would be cut off. */
const ROOM = 22;

export function keepFitted(chart: IChartApi, el: HTMLElement): { fit: () => void; stop: () => void } {
  let own = false;
  const all = () => {
    const scale = chart.timeScale(), wide = scale.width() - 2 * ROOM, n = new Set(chart.panes().flatMap((p) => p.getSeries()).flatMap((s) => s.data().map((d) => d.time))).size;
    // More points than the library can show at its smallest width: the room, counted in points, would push the line out of view.
    if (n < 2 || wide < 4 * ROOM || wide / n < scale.options().minBarSpacing) { scale.fitContent(); return; }
    const more = n * ROOM / wide;
    scale.setVisibleLogicalRange({ from: -0.5 - more, to: n - 0.5 + more });
  };
  const fit = () => { own = false; all(); };
  const touched = () => { own = true; };
  const resized = () => { if (!own) all(); };
  el.addEventListener("wheel", touched, { passive: true });
  el.addEventListener("pointerdown", touched);
  chart.timeScale().subscribeSizeChange(resized);
  return { fit, stop: () => { el.removeEventListener("wheel", touched); el.removeEventListener("pointerdown", touched); } };
}
