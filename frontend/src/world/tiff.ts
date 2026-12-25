/** Reads a part of a large satellite picture (D-144). Sentinel-2 pictures lie in open storage as "cloud optimised" TIFF files
 * of about 280 MB: tiles plus smaller copies. Only the tiles that are needed are asked for. Knows exactly this kind of file:
 * 8 bits, three colours, deflate, horizontal differences. */
export interface Level { width: number; height: number; tile: number; offsets: number[]; sizes: number[] }
type Range = (from: number, to: number) => Promise<ArrayBuffer>;

const SIZES: Record<number, number> = { 1: 1, 2: 1, 3: 2, 4: 4, 12: 8, 16: 8 };
const HEAD = 65_536;

/** The sizes the file holds, largest first. */
export async function readLevels(range: Range): Promise<Level[]> {
  const head = await range(0, HEAD - 1), v = new DataView(head);
  const little = v.getUint16(0) === 0x4949;
  if ((!little && v.getUint16(0) !== 0x4d4d) || v.getUint16(2, little) !== 42) throw new Error("This picture has a format the app does not know.");
  const levels: Level[] = [];
  for (let at = v.getUint32(4, little); at && at + 2 <= v.byteLength;) {
    const n = v.getUint16(at, little), tags = new Map<number, number[]>();
    if (at + 2 + n * 12 + 4 > v.byteLength) break;
    for (let i = 0; i < n; i++) {
      const p = at + 2 + i * 12, tag = v.getUint16(p, little), type = v.getUint16(p + 2, little), count = v.getUint32(p + 4, little), size = SIZES[type];
      if (!size || (type !== 3 && type !== 4)) continue;
      const from = size * count <= 4 ? p + 8 : v.getUint32(p + 8, little);
      if (from + size * count > v.byteLength) throw new Error("This picture has a longer list of parts than expected.");
      tags.set(tag, Array.from({ length: count }, (_, k) => (type === 3 ? v.getUint16(from + k * 2, little) : v.getUint32(from + k * 4, little))));
    }
    const one = (tag: number) => tags.get(tag)?.[0] ?? 0, tile = one(322);
    if (tile && one(259) === 8 && one(317) === 2 && one(277) === 3 && one(258) === 8 && one(323) === tile) levels.push({ width: one(256), height: one(257), tile, offsets: tags.get(324) ?? [], sizes: tags.get(325) ?? [] });
    at = v.getUint32(at + 2 + n * 12, little);
  }
  if (!levels.length) throw new Error("This picture has a format the app does not know.");
  return levels;
}

/** Unpacks one tile into red, green, blue bytes. */
export async function unpack(packed: ArrayBuffer, tile: number): Promise<Uint8Array> {
  const px = new Uint8Array(await new Response(new Blob([packed]).stream().pipeThrough(new DecompressionStream("deflate"))).arrayBuffer());
  if (px.length !== tile * tile * 3) throw new Error("A part of the picture is damaged.");
  // Each pixel is stored as the difference from its left neighbour.
  for (let y = 0; y < tile; y++) for (let i = y * tile * 3 + 3, end = (y + 1) * tile * 3; i < end; i++) px[i] = (px[i]! + px[i - 3]!) & 255;
  return px;
}

/** A window of one level as red, green, blue, opacity. Parts outside the picture stay transparent. */
export async function readWindow(range: Range, level: Level, x0: number, y0: number, w: number, h: number): Promise<{ width: number; height: number; data: Uint8ClampedArray<ArrayBuffer> }> {
  const data = new Uint8ClampedArray(w * h * 4), t = level.tile, across = Math.ceil(level.width / t), jobs: Promise<void>[] = [];
  for (let ty = Math.max(0, Math.floor(y0 / t)); ty * t < Math.min(level.height, y0 + h); ty++) for (let tx = Math.max(0, Math.floor(x0 / t)); tx * t < Math.min(level.width, x0 + w); tx++) {
    const k = ty * across + tx, from = level.offsets[k], size = level.sizes[k];
    if (!from || !size) continue;
    jobs.push(range(from, from + size - 1).then((b) => unpack(b, t)).then((px) => {
      for (let y = Math.max(y0, ty * t); y < Math.min(y0 + h, (ty + 1) * t, level.height); y++) for (let x = Math.max(x0, tx * t); x < Math.min(x0 + w, (tx + 1) * t, level.width); x++) {
        const s = ((y - ty * t) * t + (x - tx * t)) * 3, d = ((y - y0) * w + (x - x0)) * 4;
        // Pure black means that the satellite's path did not cover this spot.
        if (!px[s] && !px[s + 1] && !px[s + 2]) continue;
        data[d] = px[s]!; data[d + 1] = px[s + 1]!; data[d + 2] = px[s + 2]!; data[d + 3] = 255;
      }
    }));
  }
  await Promise.all(jobs);
  return { width: w, height: h, data };
}
/** How many bytes a window needs, to say so before loading. */
export function weightOf(level: Level, x0: number, y0: number, w: number, h: number): number {
  const t = level.tile, across = Math.ceil(level.width / t);
  let sum = 0;
  for (let ty = Math.max(0, Math.floor(y0 / t)); ty * t < Math.min(level.height, y0 + h); ty++) for (let tx = Math.max(0, Math.floor(x0 / t)); tx * t < Math.min(level.width, x0 + w); tx++) sum += level.sizes[ty * across + tx] ?? 0;
  return sum;
}
