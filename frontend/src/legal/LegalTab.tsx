/**
 * The Legal tab (D-091): imprint, terms, risk and no-advice, hypothetical performance, privacy
 * policy, browser storage, data sources, licences, trademarks, accessibility and owner access.
 */
import { useEffect, useMemo, useState } from "react";

import { api, accessCode } from "../api";
import { Markdown, MarkdownLinks, type LinkTarget } from "../academy/Markdown";
import { ScalesIcon } from "../components/Icons";
import { clearAccessCode, clearSiteStorage, isRestricted, saveAccessCode, STORAGE_KEYS, useLegal } from "./access";
import { LEGAL_BY_ID, LEGAL_DOCS, placeholderValues } from "./docs";
import { fill } from "./texts";

interface Props {
  doc: string;
  onDoc: (id: string) => void;
}

const FIELD_NAMES: Record<string, string> = { name: "name", address: "postal address", email: "email", country: "country" };

function OwnerAccess() {
  const { access, refresh } = useLegal();
  const [code, setCode] = useState("");
  const [status, setStatus] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const signedIn = Boolean(accessCode());
  const signIn = async () => {
    setBusy(true);
    setStatus(null);
    const previous = accessCode();
    saveAccessCode(code);
    try {
      const result = await api.access();
      if (result.owner) {
        setStatus("Signed in as the owner on this browser.");
        setCode("");
      } else {
        if (previous) saveAccessCode(previous); else clearAccessCode();
        setStatus("That code is not correct.");
      }
    } catch (e) {
      if (previous) saveAccessCode(previous); else clearAccessCode();
      setStatus(e instanceof Error ? e.message : String(e));
    } finally {
      setBusy(false);
      await refresh();
    }
  };
  return (
    <div className="lg-owner" id="lg-owner">
      <dl className="lg-status">
        <div><dt>The server sees you as</dt><dd id="lg-whoami">{access ? (access.remote ? (access.owner ? "the owner, on the public site" : "a public visitor") : "the owner, on this computer") : "…"}</dd></div>
        <div><dt>Reason</dt><dd>{access?.reason ?? "…"}</dd></div>
        <div><dt>Public visitors can see</dt><dd>{access?.public_sources.length ? access.public_sources.join(", ") : "no licensed market data"}</dd></div>
      </dl>
      {access?.remote && !access.owner && (
        <div className="lg-signin">
          <input id="lg-code" type="password" autoComplete="current-password" placeholder="Owner access code" value={code}
            onChange={(e) => setCode(e.target.value)} onKeyDown={(e) => { if (e.key === "Enter" && code.trim()) void signIn(); }} />
          <button type="button" className="primary" id="lg-signin" disabled={busy || !code.trim()} onClick={() => void signIn()}>Sign in</button>
        </div>
      )}
      {signedIn && (
        <button type="button" id="lg-signout" onClick={async () => { clearAccessCode(); setStatus("Signed out."); await refresh(); }}>
          Sign out on this browser
        </button>
      )}
      {!access?.remote && <p className="muted small">You are on the computer that runs the app, so you already have full access. The code is only needed on the public address.</p>}
      {status && <p className="lg-msg" id="lg-msg">{status}</p>}
    </div>
  );
}

function StorageTools() {
  const [done, setDone] = useState(false);
  const stored = STORAGE_KEYS.filter((k) => { try { return localStorage.getItem(k) !== null; } catch { return false; } });
  return (
    <div className="lg-tools">
      <span className="muted small">Stored in this browser right now: {stored.length ? stored.map((k) => <code key={k}>{k}</code>) : "nothing"}</span>
      <button type="button" id="lg-clear-storage" onClick={() => { clearSiteStorage(); setDone(true); }}>Clear all data stored by this site</button>
      {done && <span className="small" id="lg-cleared">Cleared. Reload the page to start fresh.</span>}
    </div>
  );
}

export function LegalTab({ doc, onDoc }: Props) {
  const { legal, access } = useLegal();
  const current = LEGAL_BY_ID.get(doc) ?? LEGAL_DOCS[0]!;
  const values = useMemo(() => placeholderValues(legal), [legal]);
  const links: LinkTarget = useMemo(() => ({ open: onDoc, label: (id) => LEGAL_BY_ID.get(id)?.title }), [onDoc]);
  useEffect(() => { document.getElementById("legal-panel")?.scrollTo({ top: 0 }); }, [doc]);
  const showReminder = legal && !legal.complete && !isRestricted(access);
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
          Only you see this: the imprint and privacy policy are missing your {legal!.missing.map((m) => FIELD_NAMES[m] ?? m).join(", ")}.
          Fill them in in <code>config/legal.toml</code> and restart the app before sharing the public address.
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
          {current.id === "storage" && <StorageTools />}
          {current.id === "owner" && <OwnerAccess />}
        </article>
      </div>
    </div>
  );
}
