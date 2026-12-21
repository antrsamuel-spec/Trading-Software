// Turns Natural Earth country shapes (world-atlas TopoJSON, ISC; the shapes are public domain) into the small file the
// News globe draws (D-140): node scripts/world_map.mjs <countries-50m.json> [tolerance in degrees]
import { readFileSync, writeFileSync } from "node:fs";

const [source, tol = "0.06"] = process.argv.slice(2);
const topo = JSON.parse(readFileSync(source, "utf8"));
const [sx, sy] = topo.transform.scale, [tx, ty] = topo.transform.translate;
// Arcs are stored as quantised steps from the previous point.
const arcs = topo.arcs.map((arc) => { let x = 0, y = 0; return arc.map(([dx, dy]) => [(x += dx) * sx + tx, (y += dy) * sy + ty]); });
const arc = (i) => (i >= 0 ? arcs[i] : arcs[~i].slice().reverse());
const ring = (ids) => ids.flatMap((i, k) => (k ? arc(i).slice(1) : arc(i)));
// Fewer points where the line hardly bends (Douglas-Peucker), so the file stays small.
function simplify(points, t) {
  if (points.length < 5) return points;
  const keep = new Uint8Array(points.length); keep[0] = keep[points.length - 1] = 1;
  const stack = [[0, points.length - 1]];
  while (stack.length) {
    const [a, b] = stack.pop(); const [ax, ay] = points[a], [bx, by] = points[b];
    let worst = -1, far = 0;
    for (let i = a + 1; i < b; i++) {
      // A closed ring starts and ends on the same point: there the distance to that point counts.
      const [px, py] = points[i], dx = bx - ax, dy = by - ay, len = Math.hypot(dx, dy);
      const d = len ? Math.abs(dx * (ay - py) - dy * (ax - px)) / len : Math.hypot(px - ax, py - ay);
      if (d > far) { far = d; worst = i; }
    }
    if (far > t) { keep[worst] = 1; stack.push([a, worst], [worst, b]); }
  }
  return points.filter((_, i) => keep[i]);
}
// Shapes that cross the 180th meridian (Russia, Fiji) jump from +180 to -180. Continuous longitudes instead (they may pass
// 180); the globe draws every shape a second time one world to the left or right.
function unwrap(points) {
  const out = [points[0]];
  for (let i = 1; i < points.length; i++) {
    let [x, y] = points[i]; const px = out[i - 1][0];
    while (x - px > 180) x -= 360;
    while (x - px < -180) x += 360;
    out.push([x, y]);
  }
  return out;
}
// A shape that goes once around a pole (Antarctica) is closed through that pole, or its flat drawing would be inside out.
function closeAroundPole(points) {
  const first = points[0], last = points[points.length - 1];
  if (Math.abs(last[0] - first[0]) < 180) return points;
  const pole = points.reduce((n, p) => n + p[1], 0) < 0 ? -90 : 90;
  return [...points, [last[0], pole], [first[0], pole], first];
}
const countries = [];
for (const g of topo.objects.countries.geometries) {
  const polys = g.type === "Polygon" ? [g.arcs] : g.type === "MultiPolygon" ? g.arcs : [];
  const rings = [];
  for (const poly of polys) for (const r of poly) {
    const pts = closeAroundPole(unwrap(simplify(ring(r), Number(tol))));
    if (pts.length >= 4) rings.push(pts.flatMap(([x, y]) => [Math.round(x * 100), Math.round(y * 100)]));
  }
  if (rings.length) countries.push({ id: g.id ?? "", name: g.properties?.name ?? "", rings });
}
writeFileSync("frontend/src/news/world.json", JSON.stringify({ source: "Natural Earth via world-atlas 2.0.2", countries }));
console.log(`${countries.length} countries, ${countries.reduce((n, c) => n + c.rings.reduce((m, r) => m + r.length / 2, 0), 0)} points`);
