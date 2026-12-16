/** Rectangles whose areas match their values, as close to squares as possible (D-124; "squarified" treemap). */
export interface Box { x: number; y: number; w: number; h: number }

export function treemap(values: readonly number[], area: Box): Box[] {
  const out: Box[] = values.map(() => ({ x: area.x, y: area.y, w: 0, h: 0 }));
  const order = values.map((v, i) => ({ v, i })).filter((x) => x.v > 0).sort((a, b) => b.v - a.v);
  const total = order.reduce((a, x) => a + x.v, 0);
  if (!(total > 0) || !(area.w > 0) || !(area.h > 0)) return out;
  const scale = (area.w * area.h) / total;
  let { x, y, w, h } = area, from = 0;
  // The worst side ratio of a row laid along the shorter side of what is left.
  const worst = (sum: number, big: number, small: number, side: number) => Math.max((side * side * big) / (sum * sum), (sum * sum) / (side * side * small));
  while (from < order.length) {
    const side = Math.min(w, h);
    let to = from, sum = 0, ratio = Infinity;
    while (to < order.length) {
      const next = sum + order[to]!.v * scale, r = worst(next, order[from]!.v * scale, order[to]!.v * scale, side);
      if (r > ratio) break;
      sum = next; ratio = r; to++;
    }
    const thick = sum / side;
    let along = 0;
    for (let k = from; k < to; k++) {
      const long = (order[k]!.v * scale) / thick;
      out[order[k]!.i] = w >= h ? { x, y: y + along, w: thick, h: long } : { x: x + along, y, w: long, h: thick };
      along += long;
    }
    if (w >= h) { x += thick; w = Math.max(0, w - thick); } else { y += thick; h = Math.max(0, h - thick); }
    from = to;
    if (!(w > 0) || !(h > 0)) break;
  }
  return out;
}
