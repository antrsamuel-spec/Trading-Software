/** The page that presents OBRIUM (D-197): the screens switched by their function codes, and the list of every function. */
import "@fontsource-variable/space-grotesk";
import "@fontsource-variable/jetbrains-mono";
import "./welcome.css";

import { FN_GROUPS, FUNCTIONS } from "../terminal/functions";
import academy from "./shots/academy.jpg";
import backtest from "./shots/backtest.jpg";
import desk from "./shots/desk.jpg";
import footprint from "./shots/footprint.jpg";
import page from "./page.html?raw";
import gamma from "./shots/gamma.jpg";
import heatmap from "./shots/heatmap.jpg";
import orderbook from "./shots/orderbook.jpg";
import world from "./shots/world.jpg";

const SHOTS: Record<string, string> = { academy, backtest, desk, footprint, gamma, heatmap, orderbook, world };
/** The screens of the first picture, by the code typed in the app to open them. */
const SCREENS = [
  { code: "DESK", shot: "desk", say: "Four windows on one desktop." },
  { code: "FPC", shot: "footprint", say: "Footprint: sold and bought inside each candle." },
  { code: "HEAT", shot: "heatmap", say: "Heatmap: where orders have been waiting." },
  { code: "MDM", shot: "orderbook", say: "Order book with its trades." },
  { code: "GXF", shot: "gamma", say: "Gamma field: option strikes behind the price." },
  { code: "BTST", shot: "backtest", say: "Backtest: figures, equity and drawdown after costs." },
  { code: "GLOB", shot: "world", say: "The world on one page." },
  { code: "ACAD", shot: "academy", say: "The Academy and its paths." },
];

document.getElementById("root")!.innerHTML = page;

const el = <T extends HTMLElement>(id: string) => document.getElementById(id) as T;
for (const img of document.querySelectorAll<HTMLImageElement>("img[data-shot]")) img.src = SHOTS[img.dataset.shot!]!;

const shot = el<HTMLImageElement>("shot"), caption = el("caption"), codes = el("codes"), input = el<HTMLInputElement>("code");
function show(code: string): boolean {
  const s = SCREENS.find((x) => x.code === code);
  if (!s) return false;
  shot.src = SHOTS[s.shot]!;
  shot.alt = s.say;
  caption.textContent = s.say;
  for (const b of codes.querySelectorAll("button")) b.setAttribute("aria-pressed", String(b.textContent === code));
  return true;
}
for (const s of SCREENS) {
  const b = document.createElement("button");
  b.type = "button"; b.textContent = s.code; b.title = s.say;
  b.addEventListener("click", () => show(s.code));
  codes.append(b);
}
el<HTMLFormElement>("command").addEventListener("submit", (e) => {
  e.preventDefault();
  const typed = input.value.trim().toUpperCase();
  if (typed && !show(typed)) caption.textContent = `No picture of ${typed} here. Pick one of the codes above.`;
});
show("DESK");

// The picture lies back a little and straightens as the page moves up to it.
const stage = el("stage");
if (!matchMedia("(prefers-reduced-motion: reduce)").matches) {
  const lean = () => stage.style.setProperty("--lean", String(Math.max(0, 1 - scrollY / 420)));
  addEventListener("scroll", lean, { passive: true });
  lean();
}

// Every function, by group, straight from the app's own list.
const list = el("list");
el("count").textContent = `${FUNCTIONS.length} screens and tools, each opened by typing its code.`;
for (const group of FN_GROUPS) {
  const box = document.createElement("section"), head = document.createElement("h3"), rows = document.createElement("dl");
  head.textContent = group;
  for (const f of FUNCTIONS.filter((x) => x.group === group)) {
    const row = document.createElement("div"), term = document.createElement("dt"), code = document.createElement("kbd"), about = document.createElement("dd");
    code.textContent = f.code;
    term.append(code, ` ${f.name}`);
    about.textContent = f.about;
    row.append(term, about);
    row.dataset.find = `${f.code} ${f.name} ${f.about} ${group}`.toLowerCase();
    rows.append(row);
  }
  box.append(head, rows);
  list.append(box);
}
el<HTMLInputElement>("find").addEventListener("input", (e) => {
  const q = (e.target as HTMLInputElement).value.trim().toLowerCase();
  let shown = 0;
  for (const box of list.children) {
    let any = false;
    for (const row of box.querySelectorAll<HTMLElement>("dl > div")) { row.hidden = !row.dataset.find!.includes(q); if (!row.hidden) { any = true; shown++; } }
    (box as HTMLElement).hidden = !any;
  }
  el("none").hidden = shown > 0;
});
