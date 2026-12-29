/** A window's settings and status line (D-193): a page hands its controls to the drawer behind the gear at the bottom left, and its status to the line beside it. */
import { createContext, useContext, type HTMLAttributes, type ReactNode } from "react";
import { createPortal } from "react-dom";

export interface WindowSlots { tools: HTMLElement | null; status: HTMLElement | null }
/** Null outside a window of the desktop: the controls then stay where they are written. */
export const WindowContext = createContext<WindowSlots | null>(null);
export const useWindowSlots = (): WindowSlots | null => useContext(WindowContext);

interface Props extends HTMLAttributes<HTMLDivElement> {
  /** What must stay in sight: whether prices are live, how old the data is, what a colour means. */
  info?: ReactNode;
}

export function WindowTools({ info, className = "", children, ...rest }: Props) {
  const slots = useWindowSlots(), name = `term-tools ${className}`.trim();
  if (!slots) return <div className={name} {...rest}>{children}{info}</div>;
  return (
    <>
      {slots.tools && createPortal(<div className={name} {...rest}>{children}</div>, slots.tools)}
      {slots.status && info && createPortal(info, slots.status)}
    </>
  );
}
