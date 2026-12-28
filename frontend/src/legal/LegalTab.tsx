/**
 * The Legal tab (D-091, D-094): imprint, terms, risk and no-advice, hypothetical performance,
 * privacy policy, browser storage, data sources, licences, trademarks and accessibility.
 */
import { Fragment, useEffect, useMemo, useState } from "react";

import { Markdown, MarkdownLinks, type LinkTarget } from "../academy/Markdown";
import { ScalesIcon } from "../components/Icons";
import { clearSiteStorage, STORAGE_KEYS, useLegal } from "./access";
import { clearErrors, errorExport, errors, ERRORS_CHANGED } from "../errorLog";
import { LEGAL_BY_ID, LEGAL_DOCS, placeholderValues } from "./docs";
import { fill } from "./texts";

interface Props {
  doc: string;
  onDoc: (id: string) => void;
}

const FIELD_NAMES: Record<string, string> = { name: "name", address: "postal address", email: "email", country: "country" };

/** The operator's own computer (run.py or a dev server): the only place the reminder belongs. */
export function onOwnComputer(hostname = typeof location === "undefined" ? "" : location.hostname): boolean {
  return ["localhost", "127.0.0.1", "[::1]", "::1"].includes(hostname);
}

function StorageTools() {
  const [done, setDone] = useState<"ok" | "partly" | null>(null);
  const stored = STORAGE_KEYS.filter((k) => { try { return localStorage.getItem(k) !== null; } catch { return false; } });
  return (
    <div className="lg-tools">
      <span className="muted small">Settings stored in this browser right now: {stored.length ? stored.map((k) => <Fragment key={k}><code>{k}</code>{" "}</Fragment>) : "none"}</span>
      <button type="button" id="lg-clear-storage" onClick={() => { void clearSiteStorage().then((ok) => setDone(ok ? "ok" : "partly")); }}>
        Clear all data stored by this site
      </button>
      {done === "ok" && <span className="small" id="lg-cleared">Cleared, including downloaded prices and saved strategies. Reload the page to start fresh.</span>}
      {done === "partly" && <span className="small" id="lg-cleared">Settings cleared, but the browser did not delete the engine's data yet. Close other tabs of this site, then use your browser's "Clear site data".</span>}
    </div>
  );
}

/** The log of what went wrong (OBRIUM item 30): it stays here until it is exported or cleared. */
function ErrorLog() {
  const [list, setList] = useState(errors);
  useEffect(() => {
    const again = () => setList(errors());
    window.addEventListener(ERRORS_CHANGED, again);
    again();
    return () => window.removeEventListener(ERRORS_CHANGED, again);
  }, []);
  const save = () => {
    const url = URL.createObjectURL(new Blob([errorExport()], { type: "application/json" })), a = document.createElement("a");
    a.href = url;
    a.download = `OBRIUM_errors-${new Date().toISOString().slice(0, 10)}.json`;
    a.click();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
  };
  return (
    <div className="lg-tools" id="lg-errors">
      <span className="muted small">Error log: {list.length ? `${list.length} kept, newest: ${list[0]!.where}, ${list[0]!.message}` : "nothing has been noted."}</span>
      <button type="button" id="lg-errors-save" disabled={!list.length} onClick={save}>Export error log</button>
      <button type="button" id="lg-errors-clear" disabled={!list.length} onClick={clearErrors}>Empty the error log</button>
    </div>
  );
}

export function LegalTab({ doc, onDoc }: Props) {
  const { legal } = useLegal();
  const current = LEGAL_BY_ID.get(doc) ?? LEGAL_DOCS[0]!;
  const values = useMemo(() => placeholderValues(legal), [legal]);
  const links: LinkTarget = useMemo(() => ({ open: onDoc, label: (id) => LEGAL_BY_ID.get(id)?.title }), [onDoc]);
  useEffect(() => { document.getElementById("legal-panel")?.scrollTo({ top: 0 }); }, [doc]);
  const showReminder = legal && !legal.complete && onOwnComputer();
  return (
    <div className="panel legal" id="legal-page">
      <header className="lg-head">
        <span className="lg-icon"><ScalesIcon size={26} /></span>
        <div>
          <h2>Legal</h2>
          <p className="muted">Imprint, terms, privacy and the limits of everything shown here.
            {legal?.versions.updated ? ` Last updated ${legal.versions.updated}.` : ""}</p>
        </div>
      </header>
      {showReminder && (
        <div className="banner" id="lg-reminder" role="status">
          Shown only on your own computer: the imprint and privacy policy are missing your {legal!.missing.map((m) => FIELD_NAMES[m] ?? m).join(", ")}.
          Before sharing the site, set <code>IMPRINT_NAME</code>, <code>IMPRINT_ADDRESS</code>, <code>IMPRINT_COUNTRY</code>, <code>IMPRINT_EMAIL</code> and <code>IMPRINT_RESPONSIBLE</code> in Vercel (or the private <code>.env</code> file) and redeploy. Do not write them into the repository: it is public.
        </div>
      )}
      <div className="lg-layout">
        <nav className="lg-nav" aria-label="Legal texts">
          {LEGAL_DOCS.map((d) => (
            <button key={d.id} type="button" id={`lg-doc-${d.id}`} aria-current={d.id === current.id ? "page" : undefined} onClick={() => onDoc(d.id)}>
              {d.title}
            </button>
          ))}
        </nav>
        <article className="lg-doc" id="lg-doc" data-doc={current.id}>
          <h3>{current.title}</h3>
          <p className="lg-summary">{current.summary}</p>
          <MarkdownLinks.Provider value={links}>
            <Markdown text={fill(current.body, values)} className="md lg-md" />
          </MarkdownLinks.Provider>
          {current.id === "storage" && <><StorageTools /><ErrorLog /></>}
        </article>
      </div>
    </div>
  );
}
