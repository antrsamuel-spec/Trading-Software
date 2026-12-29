/** The strip at the bottom of a window (D-193): the gear that opens the window's settings, and the page's status beside it. */
import { useEffect, useState } from "react";

interface Props { i: number; tools: HTMLElement | null; setTools: (el: HTMLElement | null) => void; setStatus: (el: HTMLElement | null) => void }

export function WindowFoot({ i, tools, setTools, setStatus }: Props) {
  const [open, setOpen] = useState(false);
  // A lesson or a key that needs a control in the drawer asks for it to open (the same event as for a small panel).
  useEffect(() => {
    if (!tools) return;
    const show = () => setOpen(true);
    tools.addEventListener("pop:show", show);
    return () => tools.removeEventListener("pop:show", show);
  }, [tools]);
  // Closed by a click in the window outside it, or Escape. A list or panel opened from it lies on the page and leaves it open.
  useEffect(() => {
    const own = tools?.closest(".term-panel");
    if (!open || !tools || !own) return;
    const away = (e: Event) => {
      const at = e.target as Element;
      if (own.contains(at) && !at.closest(".term-foot, .window-drawer")) setOpen(false);
    };
    const key = (e: KeyboardEvent) => { if (e.key === "Escape" && own.contains(e.target as Node)) setOpen(false); };
    document.addEventListener("pointerdown", away, true);
    document.addEventListener("keydown", key);
    return () => { document.removeEventListener("pointerdown", away, true); document.removeEventListener("keydown", key); };
  }, [open, tools]);

  return (
    <>
      <footer className="term-foot">
        <button type="button" className="term-gear" id={`win-gear-${i + 1}`} aria-expanded={open} aria-controls={`win-drawer-${i + 1}`} title="Settings of this window" onClick={() => setOpen(!open)}>
          <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden="true">
            <circle cx="12" cy="12" r="3.2" />
            <path d="M12 2v3M12 19v3M2 12h3M19 12h3M4.9 4.9 7 7M17 17l2.1 2.1M19.1 4.9 17 7M7 17l-2.1 2.1" />
          </svg>
          <span>Settings</span>
        </button>
        <span className="term-status" ref={setStatus} />
      </footer>
      <div ref={setTools} id={`win-drawer-${i + 1}`} className="pop window-drawer" role="dialog" aria-label={`Settings of window ${i + 1}`} hidden={!open} />
    </>
  );
}
