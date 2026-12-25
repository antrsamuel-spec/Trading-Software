/** The News globe (D-140): a lit sphere drawn with WebGL 2, no library. A flat world map (country shapes from Natural
 * Earth) is painted once into a texture; for every pixel the shader finds the point of the sphere behind it and reads that
 * map. A second map holds each country's number, so hovering, choosing and "has news" only change a few values.
 * The world page (D-144) lays satellite pictures over the map and lets the sun set. */
import { palette, rgb } from "../theme";
import type { Place } from "../world/earth";

export interface Country { id: string; name: string; rings: number[][] }
export interface View { lon: number; lat: number; zoom: number }

const MAP_W = 4096, MAP_H = 2048;
export const MIN_ZOOM = 0.9, MAX_ZOOM = 4;
const RAD = Math.PI / 180;

/** Rows of the matrix that turns a point on the earth into the view (the centre of the view faces the viewer). */
export function rotation(v: View): number[] {
  const a = -v.lon * RAD, t = v.lat * RAD, ca = Math.cos(a), sa = Math.sin(a), ct = Math.cos(t), st = Math.sin(t);
  // Rx(lat) · Ry(-lon)
  return [ca, 0, sa, st * sa, ct, -st * ca, -ct * sa, st, ct * ca];
}

/** Longitude and latitude (degrees) under a point given relative to the globe's centre in radii (y up), or null off the globe. */
export function unproject(x: number, y: number, v: View): { lon: number; lat: number } | null {
  const r2 = x * x + y * y;
  if (r2 > 1) return null;
  const z = Math.sqrt(1 - r2), m = rotation(v);
  // The inverse of a rotation is its transpose.
  const wx = m[0]! * x + m[3]! * y + m[6]! * z, wy = m[1]! * x + m[4]! * y + m[7]! * z, wz = m[2]! * x + m[5]! * y + m[8]! * z;
  return { lon: Math.atan2(wx, wz) / RAD, lat: Math.asin(Math.max(-1, Math.min(1, wy))) / RAD };
}

/** Where a place appears, relative to the centre in radii (y up); `front` is false when it is on the far side. */
export const project = (lon: number, lat: number, v: View): { x: number; y: number; front: boolean } => projector(v)(lon, lat);
/** The same for many places in one view. */
export function projector(v: View): (lon: number, lat: number) => { x: number; y: number; front: boolean } {
  const m = rotation(v);
  return (lon, lat) => {
    const cl = Math.cos(lat * RAD), a = cl * Math.sin(lon * RAD), b = Math.sin(lat * RAD), c = cl * Math.cos(lon * RAD);
    return { x: m[0]! * a + m[1]! * b + m[2]! * c, y: m[3]! * a + m[4]! * b + m[5]! * c, front: m[6]! * a + m[7]! * b + m[8]! * c > 0 };
  };
}

/** The middle of a country's largest piece, to turn the globe towards it. */
export function centreOf(c: Country): { lon: number; lat: number } {
  let best: number[] = [], area = -1;
  for (const r of c.rings) {
    let minX = Infinity, maxX = -Infinity, minY = Infinity, maxY = -Infinity;
    for (let i = 0; i < r.length; i += 2) { minX = Math.min(minX, r[i]!); maxX = Math.max(maxX, r[i]!); minY = Math.min(minY, r[i + 1]!); maxY = Math.max(maxY, r[i + 1]!); }
    const a = (maxX - minX) * (maxY - minY);
    if (a > area) { area = a; best = [minX, maxX, minY, maxY]; }
  }
  return { lon: (best[0]! + best[1]!) / 200, lat: (best[2]! + best[3]!) / 200 };
}

const VERTEX = `#version 300 es
in vec2 p; void main() { gl_Position = vec4(p, 0.0, 1.0); }`;
const FRAGMENT = `#version 300 es
precision highp float;
uniform sampler2D map; uniform highp usampler2D ids; uniform sampler2D news;
uniform mat3 turn; uniform vec2 centre; uniform float radius; uniform int hover, chosen;
uniform vec3 accent, glow, hoverInk, gridInk;
uniform sampler2D photo, lights; uniform float photoOn, gaps, lightsOn, sunOn; uniform vec3 sun;
out vec4 colour;
const float PI = 3.14159265;
void main() {
  vec2 q = (gl_FragCoord.xy - centre) / radius;
  float d = length(q), edge = 1.5 / radius;
  if (d > 1.0) {
    // A thin halo outside the edge.
    float a = exp(-(d - 1.0) * radius / 10.0) * 0.32 * smoothstep(1.0 + 0.18, 1.0, d);
    colour = vec4(glow * a, a);
    return;
  }
  vec3 n = vec3(q, sqrt(max(0.0, 1.0 - d * d)));
  vec3 w = turn * n;
  vec2 uv = vec2(atan(w.x, w.z) / (2.0 * PI) + 0.5, 0.5 - asin(clamp(w.y, -1.0, 1.0)) / PI);
  // The map's detail per pixel from how fast the map moves under it; the jump where the map's edges meet is taken out.
  vec2 dx = dFdx(uv), dy = dFdy(uv);
  dx.x -= round(dx.x); dy.x -= round(dy.x);
  // Towards the poles the flat map is stretched sideways by 1 / cos(latitude): measured on the earth itself, the sideways
  // step is that much smaller. Without this the filter would smear land and sea into a pale ring around the pole.
  float across = max(0.05, sqrt(max(0.0, 1.0 - w.y * w.y)));
  dx.x *= across; dy.x *= across;
  vec3 c = textureGrad(map, uv, dx, dy).rgb;
  if (photoOn > 0.0) {
    vec3 p = textureGrad(photo, uv, dx, dy).rgb;
    // Where a day's picture is black (polar night) the plain map stays.
    c = mix(c, p, photoOn * mix(1.0, smoothstep(0.012, 0.05, max(p.r, max(p.g, p.b))), gaps));
  }
  ivec2 size = textureSize(ids, 0);
  int id = int(texelFetch(ids, clamp(ivec2(uv * vec2(size)), ivec2(0), size - 1), 0).r);
  if (id > 0) {
    float heat = texelFetch(news, ivec2(id, 0), 0).r;
    c = mix(c, accent, heat * mix(0.5, 0.2, photoOn));
    if (id == chosen) c = mix(c, accent, mix(0.68, 0.4, photoOn));
    if (id == hover) c = mix(c, hoverInk, 0.16);
  }
  // Lines every 15 degrees, drawn here rather than into the map so they stay one pixel wide everywhere.
  float lonDeg = degrees(atan(w.x, w.z)), latDeg = degrees(asin(clamp(w.y, -1.0, 1.0)));
  float m = mod(lonDeg + 180.0, 15.0), dm = min(m, 15.0 - m), l = mod(latDeg + 90.0, 15.0), dl = min(l, 15.0 - l);
  float grid = max((1.0 - smoothstep(0.0, 1.0, dm / max(fwidth(dm), 1e-4))) * step(abs(latDeg), 75.0),
                   (1.0 - smoothstep(0.0, 1.0, dl / max(fwidth(dl), 1e-4))) * step(abs(latDeg), 76.0));
  c = mix(c, gridInk, grid * 0.07);
  if (sunOn > 0.0) {
    // Dusk is about 18 degrees wide. City lights shine on the dark side.
    float day = smoothstep(-0.2, 0.08, dot(w, sun));
    vec3 dark = c * mix(0.42, 0.16, photoOn);
    if (lightsOn > 0.0) dark += mix(accent, vec3(1.0, 0.8, 0.5), photoOn) * smoothstep(0.24, 0.8, textureGrad(lights, uv, dx, dy).r) * lightsOn;
    c = mix(c, mix(dark, c, day), sunOn);
  }
  // Light from the upper left, and a soft rim. A picture, or the real sun, needs less of it.
  float light = mix(0.58 + 0.42 * max(dot(n, normalize(vec3(-0.45, 0.55, 0.7))), 0.0), 0.8 + 0.2 * n.z, max(photoOn, sunOn));
  c = c * light + glow * pow(1.0 - n.z, 3.0) * 0.45;
  float a = smoothstep(1.0, 1.0 - edge, d);
  colour = vec4(c * a, a);
}`;

/** Hex in, hex out, so the result can be mixed again. */
const hex = (parts: number[]) => `#${parts.map((v) => Math.round(Math.max(0, Math.min(255, v))).toString(16).padStart(2, "0")).join("")}`;
const mix = (a: string, b: string, t: number) => {
  const x = rgb(a).split(",").map(Number), y = rgb(b).split(",").map(Number);
  return hex(x.map((v, i) => v + (y[i]! - v) * t));
};
const vec = (hex: string) => rgb(hex).split(",").map((v) => Number(v) / 255) as [number, number, number];
/** The same brightness without colour, for the black-and-white earth. */
const grey = (colour: string) => {
  const [r, g, b] = rgb(colour).split(",").map(Number) as [number, number, number];
  const l = 0.2126 * r + 0.7152 * g + 0.0722 * b;
  return hex([l, l, l]);
};

export class Globe {
  private gl: WebGL2RenderingContext;
  private mapTex: WebGLTexture; private idTex: WebGLTexture; private newsTex: WebGLTexture;
  private ids = new Uint8Array(0);
  private loc: Record<string, WebGLUniformLocation | null> = {};
  view: View = { lon: 10, lat: 25, zoom: 1 };
  hover = 0; chosen = 0;
  /** Where the sun stands overhead; null lights the whole earth. */
  sun: Place | null = null;
  private photoTex: WebGLTexture; private lightsTex: WebGLTexture;
  private photo = { on: 0, to: 0, gaps: 0 }; private lit = 0; private hasLights = false; private night = 0;

  /** Throws when the browser has no WebGL 2. */
  /** `mono`: black and white, for the background of the way in and the start page. */
  constructor(private readonly canvas: HTMLCanvasElement, private readonly countries: readonly Country[], private readonly mono = false) {
    const gl = canvas.getContext("webgl2", { premultipliedAlpha: true, antialias: false, alpha: true });
    if (!gl) throw new Error("WebGL 2 is not available");
    this.gl = gl;
    const shader = (type: number, src: string) => {
      const s = gl.createShader(type)!;
      gl.shaderSource(s, src); gl.compileShader(s);
      if (!gl.getShaderParameter(s, gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(s) ?? "shader");
      return s;
    };
    const p = gl.createProgram()!;
    gl.attachShader(p, shader(gl.VERTEX_SHADER, VERTEX)); gl.attachShader(p, shader(gl.FRAGMENT_SHADER, FRAGMENT));
    gl.linkProgram(p);
    if (!gl.getProgramParameter(p, gl.LINK_STATUS)) throw new Error(gl.getProgramInfoLog(p) ?? "program");
    gl.useProgram(p);
    for (const n of ["map", "ids", "news", "turn", "centre", "radius", "hover", "chosen", "accent", "glow", "hoverInk", "gridInk", "photo", "lights", "photoOn", "gaps", "lightsOn", "sunOn", "sun"]) this.loc[n] = gl.getUniformLocation(p, n);
    const buf = gl.createBuffer();
    gl.bindBuffer(gl.ARRAY_BUFFER, buf);
    gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
    const at = gl.getAttribLocation(p, "p");
    gl.enableVertexAttribArray(at); gl.vertexAttribPointer(at, 2, gl.FLOAT, false, 0, 0);
    this.mapTex = gl.createTexture()!; this.idTex = gl.createTexture()!; this.newsTex = gl.createTexture()!; this.photoTex = gl.createTexture()!; this.lightsTex = gl.createTexture()!;
    for (const [unit, tex] of [[gl.TEXTURE3, this.photoTex], [gl.TEXTURE4, this.lightsTex]] as const) {
      gl.activeTexture(unit); gl.bindTexture(gl.TEXTURE_2D, tex);
      gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, 1, 1, 0, gl.RGBA, gl.UNSIGNED_BYTE, new Uint8Array(4));
    }
    this.paintIds();
    this.paintMap();
    this.setNews(new Map());
  }

  /** Each country's number (1, 2, ...) at every point of the flat map; 0 for sea and the thin lines between countries. */
  private paintIds(): void {
    const c = document.createElement("canvas"); c.width = MAP_W; c.height = MAP_H;
    const ctx = c.getContext("2d", { willReadFrequently: true })!;
    this.countries.forEach((country, i) => { ctx.fillStyle = `rgb(${i + 1},0,0)`; this.trace(ctx, country); ctx.fill("evenodd"); });
    const px = ctx.getImageData(0, 0, MAP_W, MAP_H).data, ids = new Uint8Array(MAP_W * MAP_H);
    // Edge pixels are mixtures of two numbers: leave them out.
    for (let i = 0; i < ids.length; i++) ids[i] = px[i * 4 + 3] === 255 ? px[i * 4]! : 0;
    this.ids = ids;
    const gl = this.gl;
    gl.activeTexture(gl.TEXTURE1); gl.bindTexture(gl.TEXTURE_2D, this.idTex);
    gl.pixelStorei(gl.UNPACK_ALIGNMENT, 1);
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.R8UI, MAP_W, MAP_H, 0, gl.RED_INTEGER, gl.UNSIGNED_BYTE, ids);
    for (const [k, v] of [[gl.TEXTURE_MIN_FILTER, gl.NEAREST], [gl.TEXTURE_MAG_FILTER, gl.NEAREST]] as const) gl.texParameteri(gl.TEXTURE_2D, k, v);
  }

  /** A country's outline on the flat map. Longitudes may pass 180 (shapes crossing the date line), so every ring is also
   * traced one world to the left or right: whatever falls off the map's edge comes back in on the other side. */
  private trace(ctx: CanvasRenderingContext2D, country: Country): void {
    ctx.beginPath();
    for (const r of country.rings) {
      let low = Infinity, high = -Infinity;
      for (let i = 0; i < r.length; i += 2) { low = Math.min(low, r[i]!); high = Math.max(high, r[i]!); }
      for (const shift of [-36000, 0, 36000]) {
        if (high + shift < -18000 || low + shift > 18000) continue;
        for (let i = 0; i < r.length; i += 2) {
          const x = (((r[i]! + shift) / 100 + 180) / 360) * MAP_W, y = ((90 - r[i + 1]! / 100) / 180) * MAP_H;
          if (i) ctx.lineTo(x, y); else ctx.moveTo(x, y);
        }
        ctx.closePath();
      }
    }
  }

  /** The visible map in the current colours. Called again when the colour theme changes. */
  paintMap(): void {
    const c = document.createElement("canvas"); c.width = MAP_W; c.height = MAP_H;
    const ctx = c.getContext("2d")!;
    const tone = (c: string) => (this.mono ? grey(c) : c);
    const sea = tone(this.mono ? palette.bg : mix(palette.bg, palette.accent, 0.05)), land = tone(mix(palette.surface, palette.text, this.mono ? 0.3 : 0.18));
    ctx.fillStyle = sea; ctx.fillRect(0, 0, MAP_W, MAP_H);
    ctx.fillStyle = land;
    for (const country of this.countries) { this.trace(ctx, country); ctx.fill("evenodd"); }
    ctx.strokeStyle = tone(mix(land, palette.text, this.mono ? 0.25 : 0.38)); ctx.lineWidth = 2.4; ctx.lineJoin = "round";
    for (const country of this.countries) { this.trace(ctx, country); ctx.stroke(); }
    const gl = this.gl;
    this.wrapWorld(gl.TEXTURE0, this.mapTex, c);
  }

  /** Puts a flat picture of the whole earth where the shader can read it. */
  private wrapWorld(unit: number, tex: WebGLTexture, picture: HTMLCanvasElement | ImageBitmap): void {
    const gl = this.gl;
    gl.activeTexture(unit); gl.bindTexture(gl.TEXTURE_2D, tex);
    gl.pixelStorei(gl.UNPACK_ALIGNMENT, 4);
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, picture);
    gl.generateMipmap(gl.TEXTURE_2D);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.REPEAT);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
    // Near the poles the flat map is squeezed sideways only; sharper there where the browser can.
    const aniso = gl.getExtension("EXT_texture_filter_anisotropic");
    if (aniso) gl.texParameterf(gl.TEXTURE_2D, aniso.TEXTURE_MAX_ANISOTROPY_EXT, Math.min(8, gl.getParameter(aniso.MAX_TEXTURE_MAX_ANISOTROPY_EXT) as number));
  }

  /** Lays a satellite picture over the map, or takes it off (null). `gaps`: black spots were not photographed. */
  setPhoto(picture: ImageBitmap | null, gaps = false): void {
    if (picture) { this.wrapWorld(this.gl.TEXTURE3, this.photoTex, picture); this.photo.gaps = gaps ? 1 : 0; }
    this.photo.to = picture ? 1 : 0;
  }
  /** City lights for the dark side. */
  setLights(picture: ImageBitmap): void { this.wrapWorld(this.gl.TEXTURE4, this.lightsTex, picture); this.hasLights = true; }
  /** Fades pictures and night in and out; true while something still changes. */
  fade(seconds: number, atOnce: boolean): boolean {
    const k = atOnce ? 1 : Math.min(1, seconds * 6), step = (now: number, to: number) => (Math.abs(to - now) < 0.01 ? to : now + (to - now) * k);
    const before = this.photo.on + this.lit + this.night;
    this.photo.on = step(this.photo.on, this.photo.to); this.night = step(this.night, this.sun ? 1 : 0); this.lit = step(this.lit, this.hasLights && this.sun ? 1 : 0);
    return before !== this.photo.on + this.lit + this.night;
  }

  /** How strongly each country lights up: more headlines, brighter (by country number). */
  setNews(counts: ReadonlyMap<number, number>): void {
    const data = new Uint8Array(256), most = Math.max(1, ...counts.values());
    for (const [id, n] of counts) if (id > 0 && id < 256 && n > 0) data[id] = Math.round(255 * (0.4 + 0.6 * Math.log1p(n) / Math.log1p(most)));
    const gl = this.gl;
    gl.activeTexture(gl.TEXTURE2); gl.bindTexture(gl.TEXTURE_2D, this.newsTex);
    gl.pixelStorei(gl.UNPACK_ALIGNMENT, 1);
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.R8, 256, 1, 0, gl.RED, gl.UNSIGNED_BYTE, data);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.NEAREST); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.NEAREST);
  }

  /** Radius of the globe in CSS pixels for a drawing area. */
  radius(width: number, height: number): number { return (Math.min(width, height) / 2) * 0.86 * this.view.zoom; }

  /** The country number at a point of the canvas (CSS pixels), looking a little around thin border lines. */
  pick(x: number, y: number, width: number, height: number): number {
    const r = this.radius(width, height), at = unproject((x - width / 2) / r, (height / 2 - y) / r, this.view);
    if (!at) return 0;
    const px = Math.floor(((at.lon + 180) / 360) * MAP_W), py = Math.floor(((90 - at.lat) / 180) * MAP_H);
    for (const [dx, dy] of [[0, 0], [2, 0], [-2, 0], [0, 2], [0, -2], [3, 3], [-3, -3]] as const) {
      const id = this.ids[Math.min(MAP_H - 1, Math.max(0, py + dy)) * MAP_W + ((px + dx + MAP_W) % MAP_W)] ?? 0;
      if (id) return id;
    }
    return 0;
  }

  draw(width: number, height: number, ratio: number): void {
    const gl = this.gl, w = Math.round(width * ratio), h = Math.round(height * ratio);
    if (this.canvas.width !== w || this.canvas.height !== h) { this.canvas.width = w; this.canvas.height = h; }
    gl.viewport(0, 0, w, h);
    gl.clearColor(0, 0, 0, 0); gl.clear(gl.COLOR_BUFFER_BIT);
    const r = this.radius(width, height) * ratio, m = rotation(this.view);
    gl.uniform1i(this.loc.map!, 0); gl.uniform1i(this.loc.ids!, 1); gl.uniform1i(this.loc.news!, 2);
    // GLSL reads matrices column by column: passing the rows gives the transpose, which turns the view back into the earth.
    gl.uniformMatrix3fv(this.loc.turn!, false, m);
    gl.uniform2f(this.loc.centre!, w / 2, h / 2);
    gl.uniform1f(this.loc.radius!, r);
    gl.uniform1i(this.loc.photo!, 3); gl.uniform1i(this.loc.lights!, 4);
    gl.uniform1f(this.loc.photoOn!, this.photo.on); gl.uniform1f(this.loc.gaps!, this.photo.gaps); gl.uniform1f(this.loc.sunOn!, this.night); gl.uniform1f(this.loc.lightsOn!, this.lit);
    if (this.sun) { const a = this.sun.lon * RAD, b = this.sun.lat * RAD; gl.uniform3f(this.loc.sun!, Math.cos(b) * Math.sin(a), Math.sin(b), Math.cos(b) * Math.cos(a)); }
    gl.uniform1i(this.loc.hover!, this.hover); gl.uniform1i(this.loc.chosen!, this.chosen);
    const accent = this.mono ? vec(grey(palette.text)) : vec(palette.accent);
    gl.uniform3fv(this.loc.accent!, accent); gl.uniform3fv(this.loc.glow!, this.mono ? vec(grey(palette.muted)) : accent); gl.uniform3fv(this.loc.hoverInk!, vec(palette.text)); gl.uniform3fv(this.loc.gridInk!, vec(palette.text));
    gl.drawArrays(gl.TRIANGLES, 0, 3);
  }

  dispose(): void { this.gl.getExtension("WEBGL_lose_context")?.loseContext(); }
}
