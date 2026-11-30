// Resizable split layout (Phase 14, D-097): drag a divider to resize the charts on either side;
// double-click it to share the space equally again. Works with mouse, pen and touch (pointer events).
import { useRef, type ReactNode } from "react";

import { dragShares, sharesFor, type SplitNode } from "../chart/layouts";

interface Props {
  node: SplitNode;
  path?: string;
  sizes: Record<string, number[]>;
  onSizes: (path: string, shares: number[] | null) => void;
  renderCell: (cell: number) => ReactNode;
}

export function SplitView({ node, path = "", sizes, onSizes, renderCell }: Props) {
  const box = useRef<HTMLDivElement>(null);
  if ("cell" in node) return <>{renderCell(node.cell)}</>;
  const shares = sharesFor(sizes[path], node.children.length);
  const row = node.dir === "row";

  const startDrag = (i: number) => (e: React.PointerEvent<HTMLDivElement>) => {
    const el = box.current;
    if (!el) return;
    e.preventDefault();
    const handle = e.currentTarget;
    handle.setPointerCapture(e.pointerId);
    const rect = el.getBoundingClientRect();
    const total = row ? rect.width : rect.height;
    const origin = row ? e.clientX : e.clientY;
    const begin = shares;
    handle.classList.add("dragging");
    const move = (ev: PointerEvent) => {
      const delta = ((row ? ev.clientX : ev.clientY) - origin) / Math.max(total, 1);
      onSizes(path, dragShares(begin, i, delta));
    };
    const up = () => {
      handle.classList.remove("dragging");
      handle.removeEventListener("pointermove", move);
      handle.removeEventListener("pointerup", up);
      handle.removeEventListener("pointercancel", up);
    };
    handle.addEventListener("pointermove", move);
    handle.addEventListener("pointerup", up);
    handle.addEventListener("pointercancel", up);
  };

  return (
    <div ref={box} className={`split split-${node.dir}`} data-path={path || "root"}>
      {node.children.map((child, i) => (
        <div key={i} className="split-item" style={{ flexGrow: shares[i], flexBasis: 0 }}>
          <SplitView node={child} path={path ? `${path}.${i}` : String(i)} sizes={sizes} onSizes={onSizes} renderCell={renderCell} />
          {i < node.children.length - 1 && (
            <div className={`split-handle split-handle-${node.dir}`} role="separator" aria-orientation={row ? "vertical" : "horizontal"}
              title="Drag to resize; double-click to share the space equally" data-split={`${path || "root"}:${i}`}
              onPointerDown={startDrag(i)} onDoubleClick={() => onSizes(path, null)} />
          )}
        </div>
      ))}
    </div>
  );
}
