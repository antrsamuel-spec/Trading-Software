/**
 * How long to wait after the n-th failure in a row (ms), wherever the app asks a source again by itself: one minute, then three
 * times as long. null: the usual next time (`every`, 0 = none) comes sooner, or it has been tried often enough.
 */
export function nextTry(failures: number, every = 0): number | null {
  const wait = 60_000 * 3 ** (failures - 1);
  return wait < (every || 60 * 60_000) ? wait : null;
}
