/** The start page (D-138): choose where to go. The cards lean towards the pointer in 3D (D-140). */
import type { PointerEvent } from "react";

import { calm } from "../chart/glide";
import { BrandMark, ICONS } from "../components/Icons";
import { greeting } from "../theme";
import { signOut, useSession } from "./auth";
import { Orbit } from "./Orbit";
import { PLACES, type Place } from "./places";

/** Turns a card up to 9 degrees towards the pointer and moves its light with it. */
function lean(e: PointerEvent<HTMLButtonElement>): void {
  if (calm()) return;
  const el = e.currentTarget, box = el.getBoundingClientRect();
  const x = (e.clientX - box.left) / box.width, y = (e.clientY - box.top) / box.height;
  el.style.setProperty("--ry", `${((x - 0.5) * 18).toFixed(2)}deg`);
  el.style.setProperty("--rx", `${((0.5 - y) * 14).toFixed(2)}deg`);
  el.style.setProperty("--gx", `${(x * 100).toFixed(1)}%`);
  el.style.setProperty("--gy", `${(y * 100).toFixed(1)}%`);
}
function rest(e: PointerEvent<HTMLButtonElement>): void {
  for (const v of ["--rx", "--ry", "--gx", "--gy"]) e.currentTarget.style.removeProperty(v);
}

export function StartPage({ name, onGo, onAppearance }: { name?: string; onGo: (place: Place) => void; onAppearance: () => void }) {
  const session = useSession();
  return (
    <section className="start" id="start" aria-labelledby="start-title">
      <Orbit />
      <div className="start-brand"><BrandMark /><b>OBRIUM</b></div>
      <h1 id="start-title">{greeting(name)}</h1>
      <div className="start-places">
        {PLACES.map((p) => (
          <button key={p.id} type="button" id={`go-${p.id}`} onClick={() => onGo(p.id)} onPointerMove={lean} onPointerLeave={rest}>
            <i className="start-emblem">{ICONS[p.id]}</i>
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
