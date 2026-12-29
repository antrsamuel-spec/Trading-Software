/**
 * A button with a panel of settings under it (D-131). The panel hangs on the page, not in the chart, so a small chart
 * cannot cut it off. With `keep` its content stays in the page while closed, so a tour or another part can reach it.
 */
import { useCallback, useEffect, useLayoutEffect, useRef, useState, type ReactNode } from "react";
import { createPortal } from "react-dom";

/** Sent to a panel: it opens (Academy tours point at settings inside it). */
export const SHOW = "pop:show";

interface Props {
  id: string;
  panelId: string;
  label: ReactNode;
  name: string;
  title?: string;
  keep?: boolean;
  visible?: boolean;
  /** As a function it is handed the way to close the panel. */
  children: ReactNode | ((close: () => void) => ReactNode);
}

export function Pop({ id, panelId, label, name, title, keep = false, visible = true, children }: Props) {
  const button = useRef<HTMLButtonElement>(null), panel = useRef<HTMLDivElement>(null);
  const [open, setOpen] = useState(false), [at, setAt] = useState({ left: 0, top: 0, height: 400 });
  const place = useCallback(() => {
    const b = button.current?.getBoundingClientRect();
    if (!b) return;
    // Below the button; inside the window also when the button is near its right or lower edge.
    const width = panel.current?.offsetWidth ?? 340, tall = panel.current?.scrollHeight ?? 300, below = innerHeight - b.bottom - 14;
    const top = below < Math.min(tall, 260) ? Math.max(8, innerHeight - tall - 10) : b.bottom + 6;
    const next = { left: Math.max(8, Math.min(b.left, innerWidth - width - 8)), top, height: innerHeight - top - 8 };
    setAt((was) => (was.left === next.left && was.top === next.top && was.height === next.height ? was : next));
  }, []);

  useEffect(() => {
    const el = panel.current, show = () => setOpen(true);
    el?.addEventListener(SHOW, show);
    return () => el?.removeEventListener(SHOW, show);
  }, [open, keep]);
  useEffect(() => { if (!visible) setOpen(false); }, [visible]);
  useLayoutEffect(() => { if (open) place(); }, [open, place]);
  useEffect(() => {
    if (!open) return;
    const away = (e: PointerEvent) => {
      const t = e.target as Element;
      if (!panel.current?.contains(t) && !button.current?.contains(t) && !t.closest?.("#guide-card")) setOpen(false);
    };
    const key = (e: KeyboardEvent) => { if (e.key === "Escape") { setOpen(false); button.current?.focus(); } };
    const resize = new ResizeObserver(place);
    if (panel.current) resize.observe(panel.current);
    document.addEventListener("pointerdown", away);
    document.addEventListener("keydown", key);
    window.addEventListener("resize", place);
    return () => {
      resize.disconnect();
      document.removeEventListener("pointerdown", away);
      document.removeEventListener("keydown", key);
      window.removeEventListener("resize", place);
    };
  }, [open, place]);

  return (
    <>
      <button ref={button} type="button" id={id} className="btn ghost pop-button" aria-expanded={open} aria-haspopup="dialog" title={title} onClick={() => setOpen(!open)}>{label}</button>
      {(open || keep) && createPortal(
        <div ref={panel} id={panelId} className="pop" role="dialog" aria-label={name} hidden={!open}
          style={{ left: at.left, top: at.top, maxHeight: at.height }}>{typeof children === "function" ? children(() => setOpen(false)) : children}</div>,
        document.body,
      )}
    </>
  );
}
