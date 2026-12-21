/** Shows the whole history of a small chart, and keeps showing it when the chart gets a new size (D-142): the chart library
 * keeps the bar width instead, which left half of an enlarged panel empty. Stops once somebody zooms or moves the chart. */
import type { IChartApi } from "lightweight-charts";

export function keepFitted(chart: IChartApi, el: HTMLElement): { fit: () => void; stop: () => void } {
  let own = false;
  const fit = () => { own = false; chart.timeScale().fitContent(); };
  const touched = () => { own = true; };
  const resized = () => { if (!own) chart.timeScale().fitContent(); };
  el.addEventListener("wheel", touched, { passive: true });
  el.addEventListener("pointerdown", touched);
  chart.timeScale().subscribeSizeChange(resized);
  return { fit, stop: () => { el.removeEventListener("wheel", touched); el.removeEventListener("pointerdown", touched); } };
}
