import { MismatchDirection, type ISeriesApi, type SeriesType, type Time } from "lightweight-charts";

/**
 * `series.update` throws "Cannot update oldest data" when the point is older than the series' newest point,
 * which happens when a live update races a redraw (an indicator added or changed). Uncaught, that error
 * blanked the whole page (F-076). Older points are skipped: the redraw already holds them.
 */
export function safeUpdate<T extends SeriesType>(series: ISeriesApi<T>, point: Parameters<ISeriesApi<T>["update"]>[0]): boolean {
  const newest = series.dataByIndex(Number.MAX_SAFE_INTEGER, MismatchDirection.NearestLeft);
  if (newest && (newest.time as number) > ((point as { time: Time }).time as number)) return false;
  try {
    series.update(point);
    return true;
  } catch {
    return false;   // the series was removed in between
  }
}
