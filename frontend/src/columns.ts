/**
 * Choosing which columns a table shows (customisation C5): right-click a heading. It works on any table with one
 * plain heading row, found on the page as it appears, and is remembered by the headings. The first column stays.
 */
export const COLUMNS_KEY = "columns.v1";
/** The stylesheet has a rule for each column number up to this one. */
export const MOST_COLUMNS = 24;

const plain = (s: string) => s.replace(/[▲▼↑↓]/g, "").replace(/\s+/g, " ").trim();
export const signature = (headings: readonly string[]) => headings.map(plain).join("|");

function load(): Record<string, string[]> {
  try {
    const raw = JSON.parse(localStorage.getItem(COLUMNS_KEY) ?? "{}") as unknown;
    return raw && typeof raw === "object" && !Array.isArray(raw)
      ? Object.fromEntries(Object.entries(raw).filter((e): e is [string, string[]] => Array.isArray(e[1]) && e[1].every((x) => typeof x === "string"))) : {};
  } catch {
    return {};
  }
}
function save(all: Record<string, string[]>): void {
  try {
    if (Object.keys(all).length) localStorage.setItem(COLUMNS_KEY, JSON.stringify(all));
    else localStorage.removeItem(COLUMNS_KEY);
  } catch { /* private window: every column shows again next time */ }
}

export function hiddenNumbers(headings: readonly string[]): number[] {
  const off = load()[signature(headings)] ?? [];
  return headings.flatMap((h, i) => (i > 0 && i < MOST_COLUMNS && off.includes(plain(h)) ? [i + 1] : []));
}
export function hideColumn(headings: readonly string[], name: string): void {
  const all = load(), key = signature(headings);
  if (plain(headings[0] ?? "") === plain(name)) return;
  all[key] = [...new Set([...(all[key] ?? []), plain(name)])];
  save(all);
}
export function showColumns(headings: readonly string[]): void {
  const all = load();
  delete all[signature(headings)];
  save(all);
}
export function showEveryColumn(): void { save({}); }

/** A table's headings, if it has one heading row without joined cells. */
function headingsOf(table: HTMLTableElement): string[] | null {
  const rows = table.tHead?.rows;
  if (!rows || rows.length !== 1) return null;
  const cells = [...rows[0]!.cells];
  return cells.length > 1 && cells.every((c) => c.colSpan === 1) ? cells.map((c) => c.textContent ?? "") : null;
}

function mark(): void {
  for (const table of document.querySelectorAll("table")) {
    const heads = headingsOf(table);
    const off = heads ? hiddenNumbers(heads).join(" ") : "";
    if ((table.getAttribute("data-cols-off") ?? "") !== off) {
      if (off) table.setAttribute("data-cols-off", off);
      else table.removeAttribute("data-cols-off");
    }
  }
}

/** Marks tables as they appear and offers the menu on their headings. */
export function watchColumns(): void {
  let waiting = 0, menu: HTMLElement | null = null;
  const close = () => { menu?.remove(); menu = null; };
  const later = () => { if (!waiting) waiting = window.setTimeout(() => { waiting = 0; mark(); }, 100); };
  new MutationObserver(later).observe(document.body, { childList: true, subtree: true });
  document.addEventListener("pointerdown", (e) => { if (menu && !menu.contains(e.target as Node)) close(); }, true);
  document.addEventListener("keydown", (e) => { if (e.key === "Escape") close(); });
  document.addEventListener("contextmenu", (e) => {
    const cell = (e.target as Element | null)?.closest?.("thead th, thead td") as HTMLTableCellElement | null;
    const table = cell?.closest("table"), heads = table ? headingsOf(table) : null;
    if (!cell || !heads) return;
    e.preventDefault();
    e.stopPropagation();
    close();
    const box = document.createElement("div");
    box.className = "col-menu";
    box.setAttribute("role", "menu");
    const item = (text: string, id: string, run: () => void) => {
      const b = document.createElement("button");
      b.type = "button";
      b.role = "menuitem";
      b.dataset.col = id;
      b.textContent = text;
      b.onclick = () => { run(); close(); mark(); };
      box.append(b);
    };
    const name = plain(cell.textContent ?? "");
    if (cell.cellIndex > 0 && name) item(`Hide "${name}"`, "hide", () => hideColumn(heads, name));
    if (hiddenNumbers(heads).length) item("Show all columns", "all", () => showColumns(heads));
    if (!box.childElementCount) return;
    box.style.left = `${Math.min(e.clientX, window.innerWidth - 200)}px`;
    box.style.top = `${Math.min(e.clientY, window.innerHeight - 80)}px`;
    document.body.append(box);
    menu = box;
  }, true);
  later();
}
