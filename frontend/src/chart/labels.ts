/** Names beside points without covering each other (D-145). A name that finds no room is left out; its point still answers the pointer. */
export interface Labelled { id: string; x: number; y: number; text: string }
export interface Placed extends Labelled { anchor: "start" | "middle" | "end" }
interface Box { left: number; right: number; top: number; bottom: number }
const cross = (a: Box, b: Box) => a.left < b.right && b.left < a.right && a.top < b.bottom && b.top < a.bottom;

/** Points are tried in the given order: the first ones get a name more easily. */
export function placeLabels(points: readonly Labelled[], room: Box, size = 11): Placed[] {
  const taken: Box[] = points.map((p) => ({ left: p.x - 5, right: p.x + 5, top: p.y - 5, bottom: p.y + 5 })), out: Placed[] = [];
  points.forEach((p, i) => {
    const w = p.text.length * size * 0.62, h = size;
    const tries: [number, number, Placed["anchor"]][] = [[p.x + 8, p.y + h * 0.35, "start"], [p.x - 8, p.y + h * 0.35, "end"], [p.x, p.y - 8, "middle"], [p.x, p.y + h + 6, "middle"], [p.x + 8, p.y - 8, "start"], [p.x + 8, p.y + h + 4, "start"]];
    for (const [x, y, anchor] of tries) {
      const left = anchor === "start" ? x : anchor === "end" ? x - w : x - w / 2, box = { left, right: left + w, top: y - h * 0.85, bottom: y + h * 0.2 };
      if (box.left < room.left || box.right > room.right || box.top < room.top || box.bottom > room.bottom || taken.some((t, k) => k !== i && cross(t, box))) continue;
      taken.push(box);
      out.push({ ...p, x, y, anchor });
      return;
    }
  });
  return out;
}
