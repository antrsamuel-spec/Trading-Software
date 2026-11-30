/** Start-up status of the in-browser engine (D-092), shown until it is ready. */
import type { EngineStatus } from "./client";

const STAGES = ["runtime", "packages", "storage", "engine"];

export function EngineBanner({ status, waitingForConsent }: { status: EngineStatus; waitingForConsent: boolean }) {
  if (status.state === "stopped") {
    return <div className="banner" id="engine-status" role="status">{status.error}</div>;
  }
  if (status.state === "failed") {
    return (
      <div className="banner" id="engine-status" role="alert">
        The research engine could not start in this browser: {status.error}. A current Chrome, Edge, Firefox or Safari is needed
        (WebAssembly and about 300 MB of free memory). Reloading the page often helps.
      </div>
    );
  }
  if (status.state === "ready") {
    return waitingForConsent ? (
      <div className="engine-banner" id="engine-status" role="status">Confirm the notice to load market data.</div>
    ) : null;
  }
  const step = Math.max(0, STAGES.indexOf(status.stage));
  return (
    <div className="engine-banner" id="engine-status" role="status">
      <span className="engine-dots">{STAGES.map((s, i) => <i key={s} className={i < step ? "done" : i === step ? "on" : ""} />)}</span>
      <b>Starting the research engine in your browser</b>
      <span className="muted">{status.detail}. The first visit downloads about 33 MB once; later visits start from the browser's cache.</span>
    </div>
  );
}
