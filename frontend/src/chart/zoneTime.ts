/**
 * Charts whose days, months and years begin at midnight of the chosen time zone (F-102). The chart library counts days in
 * world time: with the clock on Chicago the name of a day stood at 18:00 of that same day instead of at its beginning.
 */
import { createChartEx, defaultHorzScaleBehavior, LineSeries, type DeepPartial, type IChartApi, type Mutable, type Time, type TimeChartOptions, type TimeScalePoint, type UTCTimestamp } from "lightweight-charts";

import { zoneClock, type Zone } from "../format";

const DAY = 86_400;
type Points = readonly Mutable<TimeScalePoint>[];

export class ZoneTime extends defaultHorzScaleBehavior() {
  private clock = zoneClock("UTC");
  private first: number | null = null;
  constructor(private zone: Zone) { super(); this.clock = zoneClock(zone); }

  override fillWeightsForPoints(points: Points, start: number): void {
    const time = (p: Points[number]) => p.originalTime as number;
    this.first = points.length ? time(points[0]!) : null;
    // Candles of a day or longer belong to days in world time, whatever the zone.
    if (points.every((p) => time(p) % DAY === 0)) return super.fillWeightsForPoints(points, start);
    const from = Math.max(0, start - 1);
    const local = points.slice(from).map((p) => ({ ...p, time: this.convertHorzItemToInternal((time(p) + this.clock(time(p))) as UTCTimestamp) }));
    super.fillWeightsForPoints(local, start - from);
    for (let i = start - from; i < local.length; i++) points[from + i]!.timeWeight = local[i]!.timeWeight;
  }

  /** Another zone. The chart only counts again when its points change: one before all others comes and goes, and the view stays. */
  turn(zone: Zone, chart: IChartApi): void {
    if (zone === this.zone) return;
    this.zone = zone; this.clock = zoneClock(zone);
    if (this.first === null) return;
    const extra = chart.addSeries(LineSeries, { visible: false, priceLineVisible: false, lastValueVisible: false, autoscaleInfoProvider: () => null });
    extra.setData([{ time: (this.first - 1) as UTCTimestamp, value: 0 }]);
    chart.removeSeries(extra);
  }
}

/** Like the library's createChart, with days of a time zone. */
export function zoneChart(el: HTMLElement, zone: Zone, options: DeepPartial<TimeChartOptions>): { chart: IChartApi; turn: (zone: Zone) => void } {
  const scale = new ZoneTime(zone), chart = createChartEx<Time, ZoneTime>(el, scale, { ...options, localization: { dateFormat: "dd MMM 'yy", ...options.localization } }) as unknown as IChartApi;
  return { chart, turn: (next) => scale.turn(next, chart) };
}
