/** The way in (D-138): sign in or create an account, then the app. The legal texts are open to everyone. */
import { useCallback, useEffect, useMemo, useState, type FormEvent, type ReactNode } from "react";

import { BrandMark } from "../components/Icons";
import { engineReady, startEngine } from "../engine/client";
import { LegalContext, loadLegalState, type LegalState } from "../legal/access";
import { LegalTab } from "../legal/LegalTab";
import { LegalFooter } from "../legal/Notices";
import { accountsOn, askForNewPassword, renew, setNewPassword, SHORTEST_PASSWORD, signIn, signOut, signUp, takeLink, useRecovering, useSession } from "./auth";
import { Orbit } from "./Orbit";

type Mode = "in" | "up" | "forgot";
// Read once, before React starts: the session in the address must not stay in the browser's history.
const linkProblem = accountsOn && typeof location !== "undefined" && location.hash.length > 1 ? takeLink(location.hash) : null;
if (accountsOn && typeof location !== "undefined" && /access_token|error/.test(location.hash)) history.replaceState(null, "", location.pathname + location.search);

export function AccountGate({ children }: { children: ReactNode }) {
  const session = useSession(), recovering = useRecovering();
  useEffect(() => {
    if (!accountsOn) return;
    void renew();
    const timer = window.setInterval(() => void renew(), 60_000), seen = () => { if (document.visibilityState === "visible") void renew(); };
    document.addEventListener("visibilitychange", seen);
    return () => { window.clearInterval(timer); document.removeEventListener("visibilitychange", seen); };
  }, []);
  // Signed in: the address is the plain one again (D-198).
  useEffect(() => { if (session && new URLSearchParams(location.search).has("signin")) history.replaceState(null, "", location.pathname); }, [session]);
  return !accountsOn || (session && !recovering) ? children : <Entrance recovering={recovering} />;
}

function Entrance({ recovering }: { recovering: boolean }) {
  const [info, setInfo] = useState<Pick<LegalState, "access" | "legal">>({ access: null, legal: null }), [doc, setDoc] = useState<string | null>(null);
  const refresh = useCallback(async () => setInfo(await loadLegalState()), []);
  // The engine loads while you type. It contacts nobody before the first-visit notice (D-094).
  useEffect(() => { startEngine(); void engineReady().then(refresh).catch(() => {}); }, [refresh]);
  const legal: LegalState = useMemo(() => ({ ...info, refresh, openLegal: setDoc }), [info, refresh]);
  return (
    <LegalContext.Provider value={legal}>
      <div className="gate" id="gate">
        {doc ? (
          <section className="gate-legal scroll" id="legal-panel">
            <button type="button" className="btn ghost" id="gate-back" onClick={() => setDoc(null)}>← Back to sign-in</button>
            <LegalTab doc={doc} onDoc={setDoc} />
          </section>
        ) : (
          <main className="gate-main">
            <Orbit />
            <div className="gate-brand"><BrandMark /><h1>OBRIUM</h1></div>
            {recovering ? <NewPassword /> : <SignInForm openLegal={setDoc} />}
          </main>
        )}
        <LegalFooter />
      </div>
    </LegalContext.Provider>
  );
}

/** Runs a form once at a time and shows what went wrong. */
function useForm(job: () => Promise<void>) {
  const [busy, setBusy] = useState(false), [problem, setProblem] = useState<string | null>(null);
  const submit = async (e: FormEvent) => {
    e.preventDefault();
    if (busy) return;
    setBusy(true); setProblem(null);
    try { await job(); } catch (x) { setProblem(x instanceof Error ? x.message : String(x)); } finally { setBusy(false); }
  };
  return { busy, problem, setProblem, submit };
}

function Password({ id, label, value, onChange, fresh }: { id: string; label: string; value: string; onChange: (v: string) => void; fresh: boolean }) {
  const [shown, setShown] = useState(false);
  return (
    <div className="gate-field">
      <label htmlFor={id}>{label}</label>
      <span className="gate-password">
        <input id={id} type={shown ? "text" : "password"} required value={value} minLength={fresh ? SHORTEST_PASSWORD : undefined} maxLength={72} autoComplete={fresh ? "new-password" : "current-password"} onChange={(e) => onChange(e.target.value)} />
        <button type="button" className="ac-link" aria-label={shown ? "Hide the password" : "Show the password"} onClick={() => setShown(!shown)}>{shown ? "Hide" : "Show"}</button>
      </span>
      {fresh && <span className="muted small">At least {SHORTEST_PASSWORD} characters.</span>}
    </div>
  );
}

function SignInForm({ openLegal }: { openLegal: (id: string) => void }) {
  const [mode, setMode] = useState<Mode>("in"), [email, setEmail] = useState(""), [password, setPassword] = useState(""), [sent, setSent] = useState<string | null>(null);
  const { busy, problem, setProblem, submit } = useForm(async () => {
    setSent(null);
    if (mode === "in") await signIn(email, password);
    else if (mode === "up") { if (await signUp(email, password) === "confirm") setSent(`We sent an email to ${email.trim()}. Open the link in it to finish. Nothing there after a few minutes? Look in the spam folder, or sign in if you already have an account.`); }
    else { await askForNewPassword(email); setSent(`If there is an account for ${email.trim()}, an email with a link is on its way.`); }
  });
  const turn = (m: Mode) => { setMode(m); setProblem(null); setSent(null); };
  return (
    <form className="gate-card" id="gate-form" data-mode={mode} onSubmit={(e) => void submit(e)}>
      {mode === "forgot" ? <h2>New password</h2> : (
        <div className="gate-modes" role="group" aria-label="Sign in or create an account">
          <button type="button" id="gate-mode-in" aria-pressed={mode === "in"} onClick={() => turn("in")}>Sign in</button>
          <button type="button" id="gate-mode-up" aria-pressed={mode === "up"} onClick={() => turn("up")}>Create account</button>
        </div>
      )}
      {linkProblem && !problem && !sent && <p className="gate-problem" role="alert">{linkProblem}</p>}
      <div className="gate-field">
        <label htmlFor="gate-email">Email</label>
        <input id="gate-email" type="email" required autoFocus autoComplete="email" value={email} onChange={(e) => setEmail(e.target.value)} />
      </div>
      {mode !== "forgot" && <Password id="gate-password" label="Password" value={password} onChange={setPassword} fresh={mode === "up"} />}
      {problem && <p className="gate-problem" id="gate-problem" role="alert">{problem}</p>}
      {sent && <p className="gate-sent" id="gate-sent" role="status">{sent}</p>}
      <button type="submit" className="primary" id="gate-go" disabled={busy}>{busy ? "One moment…" : mode === "in" ? "Sign in" : mode === "up" ? "Create account" : "Send the link"}</button>
      {mode === "in" && <button type="button" className="ac-link" id="gate-forgot" onClick={() => turn("forgot")}>Forgot your password?</button>}
      {mode === "forgot" && <button type="button" className="ac-link" onClick={() => turn("in")}>Back to sign-in</button>}
      {mode === "up" && <p className="muted small">By creating an account you accept the <button type="button" className="ac-link" onClick={() => openLegal("terms")}>terms of use</button>. The <button type="button" className="ac-link" onClick={() => openLegal("privacy")}>privacy policy</button> says what is stored.</p>}
    </form>
  );
}

function NewPassword() {
  const [password, setPassword] = useState("");
  const { busy, problem, submit } = useForm(() => setNewPassword(password));
  return (
    <form className="gate-card" id="gate-new" onSubmit={(e) => void submit(e)}>
      <h2>Choose a new password</h2>
      <Password id="gate-new-password" label="New password" value={password} onChange={setPassword} fresh />
      {problem && <p className="gate-problem" role="alert">{problem}</p>}
      <button type="submit" className="primary" disabled={busy}>{busy ? "One moment…" : "Save and continue"}</button>
      <button type="button" className="ac-link" onClick={() => void signOut()}>Cancel</button>
    </form>
  );
}
