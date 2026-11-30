// Small picture of a chart layout for the layout picker (D-097). Colours come from CSS (currentColor).
import type { SplitNode } from "../chart/layouts";

interface Box { x: number; y: number; w: number; h: number }

/** The rectangle of every cell of a layout inside `box`, split evenly. */
export function layoutBoxes(node: SplitNode, box: Box): Box[] {
  if ("cell" in node) return [box];
  const n = node.children.length;
  return node.children.flatMap((child, i) => layoutBoxes(child, node.dir === "row"
    ? { x: box.x + (box.w / n) * i, y: box.y, w: box.w / n, h: box.h }
    : { x: box.x, y: box.y + (box.h / n) * i, w: box.w, h: box.h / n }));
}

export function LayoutIcon({ node }: { node: SplitNode }) {
  const boxes = layoutBoxes(node, { x: 1, y: 1, w: 22, h: 16 });
  return (
    <svg width="24" height="18" viewBox="0 0 24 18" aria-hidden="true">
      {boxes.map((b, i) => (
        <rect key={i} x={b.x + 0.75} y={b.y + 0.75} width={Math.max(1, b.w - 1.5)} height={Math.max(1, b.h - 1.5)} rx="1.5"
          fill="none" stroke="currentColor" strokeWidth="1.3" />
      ))}
    </svg>
  );
}
