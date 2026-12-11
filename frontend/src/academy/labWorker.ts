/// <reference lib="webworker" />
/**
 * The Academy's Python lab (D-110): a second, small Pyodide that runs exercise code. Kept apart from the
 * research engine so that a learner's endless loop can be stopped (the page ends this worker) without
 * touching the charts. Uses the Pyodide files the site already serves; numpy only, pandas on demand.
 * Nothing is stored and nothing leaves the browser.
 */
declare const self: DedicatedWorkerGlobalScope;

interface Pyodide {
  loadPackage(names: string[], options?: { messageCallback?: (m: string) => void }): Promise<void>;
  runPythonAsync(code: string): Promise<unknown>;
  globals: { get(name: string): (...args: unknown[]) => string };
}

export type LabMessage = { type: "start"; base: string } | { type: "run"; id: number; code: string; check: string };
export type LabReply =
  | { type: "ready" }
  | { type: "failed"; error: string }
  | { type: "result"; id: number; ok: boolean; stage: "code" | "check" | "done"; message: string; stdout: string };

let py: Pyodide | null = null;
let pandas = false;
const post = (m: LabReply) => self.postMessage(m);

// Runs the learner's code, then the checks, in one fresh namespace. Only lines of the learner's code are
// reported in an error; the check's assertion message is the hint.
const RUNNER = `
import io, json, sys, traceback

def lab_run(code, check):
    ns = {"__name__": "__main__"}
    out = io.StringIO()
    old = sys.stdout
    sys.stdout = out
    result = {"ok": False, "stage": "code", "message": ""}
    try:
        try:
            exec(compile(code, "<your code>", "exec"), ns)
        except Exception as e:
            frames = [f for f in traceback.extract_tb(e.__traceback__) if f.filename == "<your code>"]
            where = f" (line {frames[-1].lineno})" if frames else ""
            result["message"] = f"{type(e).__name__}{where}: {e}"
            return json.dumps({**result, "stdout": out.getvalue()})
        result["stage"] = "check"
        try:
            exec(compile(check, "<check>", "exec"), ns)
        except AssertionError as e:
            result["message"] = str(e) or "A check failed."
            return json.dumps({**result, "stdout": out.getvalue()})
        except Exception as e:
            frames = [f for f in traceback.extract_tb(e.__traceback__) if f.filename == "<your code>"]
            where = f" in your code, line {frames[-1].lineno}" if frames else ""
            result["message"] = f"While checking{where}: {type(e).__name__}: {e}"
            return json.dumps({**result, "stdout": out.getvalue()})
        return json.dumps({"ok": True, "stage": "done", "message": "All checks passed.", "stdout": out.getvalue()})
    finally:
        sys.stdout = old
`;

async function start(base: string): Promise<void> {
  const url = new URL(`${base}pyodide/`, self.location.origin).href;
  const mod = (await import(/* @vite-ignore */ `${url}pyodide.mjs`)) as { loadPyodide: (o: object) => Promise<Pyodide> };
  py = await mod.loadPyodide({ indexURL: url });
  await py.loadPackage(["numpy"], { messageCallback: () => {} });
  await py.runPythonAsync(RUNNER);
}

self.onmessage = async (event: MessageEvent<LabMessage>) => {
  const msg = event.data;
  if (msg.type === "start") {
    try { await start(msg.base); post({ type: "ready" }); } catch (e) { post({ type: "failed", error: String(e) }); }
    return;
  }
  if (!py) return;
  if (!pandas && /\bpandas\b/.test(msg.code + msg.check)) {
    await py.loadPackage(["pandas"], { messageCallback: () => {} });
    pandas = true;
  }
  const raw = py.globals.get("lab_run")(msg.code, msg.check);
  const r = JSON.parse(raw) as { ok: boolean; stage: "code" | "check" | "done"; message: string; stdout: string };
  post({ type: "result", id: msg.id, ...r });
};
