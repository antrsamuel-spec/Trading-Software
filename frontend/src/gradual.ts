/** Long calculations a few milliseconds at a time, so that prices keep moving on the page meanwhile. */
import { useEffect, useMemo, useState } from "react";

/** A calculation that pauses at every `yield`. */
export type Work<T> = Generator<undefined, T>;

/** Everything at once. */
export function finish<T>(work: Work<T>): T {
  for (;;) { const step = work.next(); if (step.done) return step.value; }
}
/** With a pause for the page after every few milliseconds; null as soon as the result is no longer wanted. */
export async function inPieces<T>(work: Work<T>, wanted: () => boolean, ms = 6): Promise<T | null> {
  while (wanted()) {
    const until = performance.now() + ms;
    do { const step = work.next(); if (step.done) return step.value; } while (performance.now() < until);
    await new Promise((r) => setTimeout(r));
  }
  return null;
}

/**
 * The result of a long calculation. When `key` changes, something else is to be shown: it is worked out at once. When only
 * `inputs` changed, the last result stays until the new one is ready.
 */
export function useGradual<T>(key: string, inputs: readonly unknown[], work: () => Work<T>): T {
  const first = useMemo(() => ({ inputs, value: finish(work()) }), [key]), [newer, setNewer] = useState<{ of: unknown; value: T } | null>(null); // eslint-disable-line react-hooks/exhaustive-deps
  useEffect(() => {
    if (inputs.every((v, k) => Object.is(v, first.inputs[k]))) return;
    let wanted = true;
    void inPieces(work(), () => wanted).then((value) => { if (wanted && value !== null) setNewer({ of: first, value }); });
    return () => { wanted = false; };
  }, [first, ...inputs]); // eslint-disable-line react-hooks/exhaustive-deps
  return newer?.of === first ? newer.value : first.value;
}
