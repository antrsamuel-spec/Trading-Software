/**
 * Page side of the Academy's Python lab (D-110). Started on the first "Run and check"; a run that takes
 * longer than RUN_LIMIT_MS ends the worker (an endless loop cannot be interrupted any other way) and the
 * next run starts a new one.
 */
import type { LabMessage, LabReply } from "./labWorker";

export const RUN_LIMIT_MS = 15_000;

export interface LabResult { ok: boolean; stage: "code" | "check" | "done" | "timeout" | "engine"; message: string; stdout: string }

let worker: Worker | null = null;
let ready: Promise<void> | null = null;
let nextId = 1;
const waiting = new Map<number, (r: LabResult) => void>();

function ensure(): Promise<void> {
  if (worker && ready) return ready;
  const w = new Worker(new URL("./labWorker.ts", import.meta.url), { type: "module" });
  worker = w;
  ready = new Promise<void>((resolve, reject) => {
    w.onmessage = (e: MessageEvent<LabReply>) => {
      const m = e.data;
      if (m.type === "ready") resolve();
      else if (m.type === "failed") reject(new Error(m.error));
      else if (m.type === "result") { waiting.get(m.id)?.({ ok: m.ok, stage: m.stage, message: m.message, stdout: m.stdout }); waiting.delete(m.id); }
    };
    w.onerror = (e) => reject(new Error(e.message || "the Python lab could not start"));
  });
  w.postMessage({ type: "start", base: import.meta.env.BASE_URL } satisfies LabMessage);
  ready.catch(() => reset());
  return ready;
}

function reset(): void {
  worker?.terminate();
  worker = null;
  ready = null;
  for (const [, done] of waiting) done({ ok: false, stage: "engine", message: "The Python lab was restarted.", stdout: "" });
  waiting.clear();
}

/** True once the lab has started (the first start downloads and starts Python, a few seconds). */
export const labStarted = () => worker !== null;

export async function runExercise(code: string, check: string): Promise<LabResult> {
  try {
    await ensure();
  } catch (e) {
    return { ok: false, stage: "engine", message: `Python could not start in this browser: ${String(e)}`, stdout: "" };
  }
  const id = nextId++;
  return new Promise<LabResult>((resolve) => {
    const timer = setTimeout(() => {
      waiting.delete(id);
      reset();
      resolve({ ok: false, stage: "timeout", stdout: "",
        message: `Your code ran for more than ${RUN_LIMIT_MS / 1000} seconds and was stopped. Is there a loop that never ends?` });
    }, RUN_LIMIT_MS);
    waiting.set(id, (r) => { clearTimeout(timer); resolve(r); });
    worker!.postMessage({ type: "run", id, code, check } satisfies LabMessage);
  });
}
