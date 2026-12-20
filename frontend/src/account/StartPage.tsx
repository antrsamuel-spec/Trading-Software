/** The start page (D-138): choose where to go. */
import { ICONS } from "../components/Icons";
import { signOut, useSession } from "./auth";
import { PLACES, type Place } from "./places";

export function StartPage({ onGo, onAppearance }: { onGo: (place: Place) => void; onAppearance: () => void }) {
  const session = useSession();
  return (
    <section className="start" id="start" aria-labelledby="start-title">
      <h1 id="start-title">Where do you want to go?</h1>
      <div className="start-places">
        {PLACES.map((p) => (
          <button key={p.id} type="button" id={`go-${p.id}`} onClick={() => onGo(p.id)}>
            {ICONS[p.id]}
            <b>{p.label}</b>
            <span>{p.text}</span>
          </button>
        ))}
      </div>
      <p className="start-foot muted">
        {session && <span id="start-account">Signed in{session.email && <> as <b>{session.email}</b></>}</span>}
        <button type="button" className="ac-link" onClick={onAppearance}>Appearance</button>
        {session && <button type="button" className="ac-link" id="sign-out" onClick={() => void signOut()}>Sign out</button>}
      </p>
    </section>
  );
}
