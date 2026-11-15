import type { SeriesMarker, Time, UTCTimestamp } from "lightweight-charts";

import type { ObservedRoll, RollRecord } from "../api";
import { palette } from "../theme";

const ROLL_COLOR = palette.orange;

function firstBarAtOrAfter(times: readonly number[], seconds: number): number | null {
  for (const t of times) if (t >= seconds) return t;
  return null;
}

/** Arrow markers for platform rolls and for Yahoo's own (artificial) roll jumps. */
export function rollMarkers(
  times: readonly number[],
  rolls: readonly RollRecord[],
  observed: readonly ObservedRoll[],
): SeriesMarker<Time>[] {
  const markers: SeriesMarker<Time>[] = [];
  for (const roll of rolls) {
    const time = firstBarAtOrAfter(times, Date.parse(roll.switch_at_utc) / 1000);
    if (time === null) continue;
    const sign = roll.adjustment_points >= 0 ? "+" : "";
    markers.push({
      time: time as UTCTimestamp,
      position: "aboveBar",
      color: ROLL_COLOR,
      shape: "arrowDown",
      text: `Roll ${roll.from_contract}→${roll.to_contract} (adj ${sign}${roll.adjustment_points})`,
    });
  }
  for (const roll of observed) {
    const time = firstBarAtOrAfter(times, Date.parse(roll.first_bar_utc) / 1000);
    if (time === null) continue;
    markers.push({
      time: time as UTCTimestamp,
      position: "aboveBar",
      color: ROLL_COLOR,
      shape: "arrowDown",
      text: `Yahoo roll ${roll.from_contract}→${roll.to_contract}: ~${roll.approx_gap_points} pt jump is NOT a real move`,
    });
  }
  return markers.sort((a, b) => (a.time as number) - (b.time as number));
}
