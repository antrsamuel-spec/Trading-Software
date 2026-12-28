/**
 * Saving what a panel shows (D-128): its tables as a CSV file or for pasting into a spreadsheet, or the whole panel as
 * a picture. Made in this browser from what is on screen; nothing is sent anywhere.
 */
export interface Table { head: string[]; rows: string[][] }

/** "1,234.5 $" stays as it is; "1,234.5" and "+2.60 %" become numbers a spreadsheet can read. */
export function cellValue(text: string): string {
  const t = text.replace(/[\s\u00a0]+/g, " ").replace(/ ?[▾▴]$/, "").replace(/−/g, "-").trim();
  const n = t.replace(/ ?%$/, "%");
  return /^[+-]?(\d{1,3}(,\d{3})+|\d+)(\.\d+)?%?$/.test(n) ? n.replace(/,/g, "").replace(/^\+/, "") : /^(…|–)$/.test(t) ? "" : t;
}
const NUMBER = /^-?\d+(\.\d+)?(e[+-]?\d+)?%?$/;
/** A text that begins like a formula is marked as text, so that a spreadsheet does not run it. */
const safe = (v: string) => (/^[=+\-@\t]/.test(v) && !NUMBER.test(v) ? `'${v}` : v);
const quoted = (v: string) => (/[",\r\n]/.test(v) ? `"${v.replace(/"/g, '""')}"` : v);
export const toCsv = (tables: readonly Table[], about: readonly string[]): string =>
  [...tables.flatMap((t, i) => [...(i ? [""] : []), ...[t.head, ...t.rows].filter((r) => r.length).map((r) => r.map((v) => quoted(safe(v))).join(","))]), "", ...about.map((a) => quoted(`# ${a}`))].join("\r\n") + "\r\n";
export const toTabs = (tables: readonly Table[]): string =>
  tables.map((t) => [t.head, ...t.rows].filter((r) => r.length).map((r) => r.map((v) => safe(v).replace(/[\t\r\n]+/g, " ")).join("\t")).join("\n")).join("\n\n");

/** A number behind a shortened one ("1.2B") is in data-v. Buttons that only remove something are left out. */
function cellText(c: Element): string {
  const field = c.querySelector<HTMLInputElement | HTMLSelectElement>("input:not([type=checkbox]), select");
  if (c instanceof HTMLElement && c.dataset.v !== undefined) return c.dataset.v;
  return cellValue(field ? field.value : c.textContent ?? "");
}
export function readTables(root: Element): Table[] {
  return [...root.querySelectorAll("table")].filter((t) => !t.closest("[hidden], details:not([open])")).map((t) => {
    const rows = [...t.rows].map((r) => ({ head: !!r.closest("thead"), cells: [...r.cells].flatMap((c) => [c.querySelector(".term-x") ? "" : cellText(c), ...Array.from({ length: c.colSpan - 1 }, () => "")]) }));
    // Columns without any text are pictures or buttons.
    const width = Math.max(0, ...rows.map((r) => r.cells.length)), keep = Array.from({ length: width }, (_, k) => rows.some((r) => !r.head && r.cells[k]));
    const cut = (r: string[]) => Array.from({ length: width }, (_, k) => r[k] ?? "").filter((_, k) => keep[k]);
    return { head: cut(rows.filter((r) => r.head).at(-1)?.cells ?? []), rows: rows.filter((r) => !r.head).map((r) => cut(r.cells)) };
  }).filter((t) => t.rows.length > 0);
}

/** Screens whose exact numbers differ from what the table can show give their own table (HP: times in UTC). */
const own = new Map<number, () => Table | null>();
export function setTable(i: number, fn: (() => Table | null) | null): void { if (fn) own.set(i, fn); else own.delete(i); }
export function tablesOf(i: number, root: Element): Table[] {
  const t = own.get(i)?.();
  return t ? [t] : readTables(root);
}

export function download(name: string, content: Blob): void {
  const url = URL.createObjectURL(content), a = document.createElement("a");
  a.href = url; a.download = name; a.click();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}
/** "OBRIUM_BTC_HP_1H_2026-12-16_1830.csv": letters that every system accepts. */
export const fileName = (parts: readonly string[], now: Date, type: string): string =>
  `${["OBRIUM", ...parts.filter(Boolean), now.toISOString().slice(0, 16).replace("T", "_").replace(":", "")].join("_").replace(/[^\p{L}\p{N}_.-]+/gu, "-").slice(0, 120)}.${type}`;

const asData = async (url: string): Promise<string> => {
  const b = await (await fetch(url)).blob();
  return new Promise((ok, no) => { const r = new FileReader(); r.onload = () => ok(String(r.result)); r.onerror = () => no(new Error("The fonts could not be read.")); r.readAsDataURL(b); });
};
let sheet: Promise<string> | null = null;
/** The app's own style sheets as text, with its fonts inside: a picture may not load anything. */
function styles(): Promise<string> {
  sheet ??= (async () => {
    const parts = await Promise.all([...document.styleSheets].flatMap((s) => [...s.cssRules].map(async (r) => {
      if (!(r instanceof CSSFontFaceRule)) return r.cssText;
      // The fonts come in several alphabets; the Latin ones hold every letter the app uses.
      const url = /url\("?([^")]+)"?\)/.exec(r.cssText)?.[1], range = r.style.getPropertyValue("unicode-range");
      if (!url || (range && !/U\+0+-0*FF|U\+0?100-/i.test(range))) return "";
      return r.cssText.replace(/url\("?[^")]+"?\)/, `url("${url.startsWith("data:") ? url : await asData(new URL(url, s.href ?? location.href).href)}")`);
    })));
    return parts.join("\n");
  })().catch((e: unknown) => { sheet = null; throw e; });
  return sheet;
}

/** The panel as a PNG, twice as sharp as on screen, with its source underneath. */
export async function panelPicture(panel: HTMLElement, about: string): Promise<Blob> {
  const box = panel.getBoundingClientRect(), w = Math.round(box.width), h = Math.round(box.height), foot = 22, sharp = 2;
  const copy = panel.cloneNode(true) as HTMLElement, root = getComputedStyle(document.documentElement);
  const from = [panel, ...panel.querySelectorAll<HTMLElement>("*")], to = [copy, ...copy.querySelectorAll<HTMLElement>("*")];
  from.forEach((a, k) => {
    const b = to[k]!;
    if (a instanceof HTMLCanvasElement) {
      const img = document.createElement("img");
      img.src = a.width && a.height ? a.toDataURL() : "";
      img.setAttribute("style", `${a.getAttribute("style") ?? ""};width:${a.clientWidth}px;height:${a.clientHeight}px`);
      img.className = a.className;
      b.replaceWith(img);
    } else if (a instanceof HTMLInputElement) { b.setAttribute("value", a.value); if (a.checked) b.setAttribute("checked", ""); }
    else if (a instanceof HTMLTextAreaElement) b.textContent = a.value;
    else if (a instanceof HTMLSelectElement) b.querySelectorAll("option").forEach((o, n) => { if (n === a.selectedIndex) o.setAttribute("selected", ""); else o.removeAttribute("selected"); });
    // What was scrolled away stays away.
    if (a.scrollTop > 0 && b.firstElementChild instanceof HTMLElement) { b.style.overflow = "hidden"; b.firstElementChild.style.marginTop = `${-a.scrollTop}px`; }
  });
  copy.querySelectorAll(".term-save").forEach((e) => e.remove());
  copy.setAttribute("style", `width:${w}px;height:${h}px;margin:0;box-sizing:border-box`);
  const vars = document.documentElement.getAttribute("style") ?? "", attrs = [...document.documentElement.attributes].filter((a) => a.name.startsWith("data-"));
  const page = document.createElement("div");
  for (const a of attrs) page.setAttribute(a.name, a.value);
  page.setAttribute("style", `${vars};width:${w}px;height:${h}px;color:${getComputedStyle(panel).color};font:${getComputedStyle(panel).font}`);
  page.className = `${document.documentElement.className} terminal`;
  page.append(Object.assign(document.createElement("style"), { textContent: `${await styles()}\n*{animation:none!important;transition:none!important}` }), copy);
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="${w}" height="${h}"><foreignObject width="100%" height="100%">${new XMLSerializer().serializeToString(page)}</foreignObject></svg>`;
  const img = new Image();
  img.src = `data:image/svg+xml;charset=utf-8,${encodeURIComponent(svg)}`;
  await img.decode().catch(() => { throw new Error("This browser could not draw the picture."); });
  const out = document.createElement("canvas"), g = out.getContext("2d")!;
  out.width = w * sharp; out.height = (h + foot) * sharp;
  g.scale(sharp, sharp);
  g.fillStyle = root.getPropertyValue("--bg").trim() || getComputedStyle(document.body).backgroundColor;
  g.fillRect(0, 0, w, h + foot);
  g.drawImage(img, 0, 0, w, h);
  g.fillStyle = root.getPropertyValue("--muted").trim();
  g.font = `11px ${getComputedStyle(document.body).fontFamily}`;
  g.textBaseline = "middle";
  g.fillText(about, 8, h + foot / 2, w - 16);
  return new Promise((ok, no) => {
    try { out.toBlob((b) => (b ? ok(b) : no(new Error("This browser could not draw the picture."))), "image/png"); }
    catch { no(new Error("This browser does not allow pictures of the page. Use its own screenshot.")); }
  });
}
