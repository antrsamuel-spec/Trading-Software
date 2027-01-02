/** The page that presents OBRIUM (D-197 to D-199): the command bar, the tour, the gallery and the list of every function. */
import "@fontsource-variable/space-grotesk";
import "@fontsource-variable/jetbrains-mono";
import "./welcome.css";

import { FN_GROUPS, FUNCTIONS, type Fn } from "../terminal/functions";
import { backdrop, costs, desk, footprint } from "./demos";
import page from "./page.html?raw";
import { find } from "./search";

document.getElementById("root")!.innerHTML = page;

const el = <T extends HTMLElement>(id: string) => document.getElementById(id) as T;
const calm = matchMedia("(prefers-reduced-motion: reduce)").matches;

// Each picture in two sizes: name.webp, and name-s.webp for small screens.
const FILES = import.meta.glob<string>("./shots/*.webp", { eager: true, query: "?url", import: "default" });
const url = (name: string) => FILES[`./shots/${name}.webp`]!;
function picture(img: HTMLImageElement, name: string, sizes = "(max-width: 900px) 92vw, 1200px") {
  img.sizes = sizes;
  img.srcset = `${url(`${name}-s`)} 1080w, ${url(name)} 2160w`;
  img.src = url(name);
}
for (const img of document.querySelectorAll<HTMLImageElement>("img[data-shot]")) picture(img, img.dataset.shot!);

// ---- the screens, and seeing one large -------------------------------------------------------------------------
const SCREENS: { code: string; shot: string; say: string; top?: boolean }[] = [
  { code: "DESK", shot: "desk", say: "Four windows on one desktop.", top: true },
  { code: "FPC", shot: "footprint", say: "Footprint: sold and bought inside each candle.", top: true },
  { code: "HEAT", shot: "heatmap", say: "Heatmap: where orders have been waiting.", top: true },
  { code: "MDM", shot: "orderbook", say: "Order book with its trades.", top: true },
  { code: "GXF", shot: "gamma", say: "Gamma field: option strikes behind the price.", top: true },
  { code: "BTST", shot: "backtest", say: "Backtest: figures, equity and drawdown after costs.", top: true },
  { code: "GLOB", shot: "world", say: "The world on one page.", top: true },
  { code: "ACAD", shot: "academy", say: "The Academy and its paths.", top: true },
  { code: "MAP", shot: "map", say: "Market map: every market at a glance." },
  { code: "OVDV", shot: "surface", say: "Volatility surface of the options." },
  { code: "BLD", shot: "builder", say: "Strategy builder: rules instead of code." },
  { code: "CORR", shot: "correlations", say: "Correlations between markets." },
  { code: "ECON", shot: "economy", say: "The world economy." },
  { code: "SEAS", shot: "seasons", say: "Hours, weekdays and months." },
  { code: "OMON", shot: "options", say: "The option chain." },
  { code: "N", shot: "news", say: "Market news." },
].filter((s) => FILES[`./shots/${s.shot}.webp`]);

const viewer = el<HTMLDialogElement>("viewer"), large = el<HTMLImageElement>("viewer-img");
let looking = 0;
function look(i: number) {
  looking = (i + SCREENS.length) % SCREENS.length;
  const s = SCREENS[looking]!;
  large.src = url(s.shot);
  large.alt = s.say;
  el("viewer-say").textContent = `${s.code}: ${s.say}`;
  if (!viewer.open) viewer.showModal();
}
el("viewer-close").addEventListener("click", () => viewer.close());
el("viewer-back").addEventListener("click", () => look(looking - 1));
el("viewer-next").addEventListener("click", () => look(looking + 1));
viewer.addEventListener("keydown", (e) => { if (e.key === "ArrowLeft") look(looking - 1); else if (e.key === "ArrowRight") look(looking + 1); });
viewer.addEventListener("click", (e) => { if (e.target === viewer) viewer.close(); });

const gallery = el("gallery");
// Only the screens not shown further up: nothing twice.
for (const [i, s] of SCREENS.entries()) {
  if (s.top) continue;
  const button = document.createElement("button"), img = document.createElement("img"), say = document.createElement("span"), code = document.createElement("kbd");
  button.type = "button"; img.loading = "lazy"; img.alt = ""; img.width = 2160; img.height = 1350;
  picture(img, s.shot, "360px");
  code.textContent = s.code;
  say.append(code, s.say);
  button.append(img, say);
  button.addEventListener("click", () => look(i));
  gallery.append(button);
}
const slide = (way: number) => gallery.scrollBy({ left: way * gallery.clientWidth * 0.8, behavior: calm ? "auto" : "smooth" });
el("gallery-back").addEventListener("click", () => slide(-1));
el("gallery-next").addEventListener("click", () => slide(1));

// ---- the command bar -------------------------------------------------------------------------------------------
const shot = el<HTMLImageElement>("shot"), caption = el("caption"), codes = el("codes"), input = el<HTMLInputElement>("code"), suggest = el<HTMLUListElement>("suggest");
let front = SCREENS[0]!, marked = -1, offered: Fn[] = [];

function show(code: string) {
  const s = SCREENS.find((x) => x.code === code);
  if (s) { front = s; picture(shot, s.shot); shot.alt = s.say; caption.textContent = s.say; }
  else {
    const f = FUNCTIONS.find((x) => x.code === code);
    caption.textContent = f ? `${f.code}, ${f.name}: ${f.about}` : `No function is called ${code}. Start typing to see the choices.`;
  }
  for (const b of codes.querySelectorAll("button")) b.setAttribute("aria-pressed", String(b.textContent === front.code));
}
for (const s of SCREENS.filter((x) => x.top)) {
  const b = document.createElement("button");
  b.type = "button"; b.textContent = s.code; b.title = s.say;
  b.addEventListener("click", () => show(s.code));
  codes.append(b);
}
el("stage").querySelector(".zoom")!.addEventListener("click", () => look(SCREENS.indexOf(front)));
for (const frame of document.querySelectorAll<HTMLElement>(".frame .zoom")) {
  frame.addEventListener("click", () => look(SCREENS.findIndex((s) => s.shot === frame.querySelector("img")!.dataset.shot)));
}

function offer(list: Fn[]) {
  offered = list.slice(0, 6); marked = -1;
  suggest.replaceChildren(...offered.map((f, i) => {
    const li = document.createElement("li"), code = document.createElement("kbd");
    li.id = `suggest-${i}`; li.setAttribute("role", "option"); li.setAttribute("aria-selected", "false");
    code.textContent = f.code;
    li.append(code, f.name);
    li.addEventListener("pointerdown", (e) => { e.preventDefault(); choose(f.code); });
    return li;
  }));
  suggest.hidden = !offered.length;
  input.setAttribute("aria-expanded", String(!!offered.length));
  input.removeAttribute("aria-activedescendant");
}
function choose(code: string) { input.value = code; offer([]); show(code); }
input.addEventListener("input", () => offer(find(FUNCTIONS, input.value)));
input.addEventListener("blur", () => offer([]));
input.addEventListener("keydown", (e) => {
  if (e.key === "Escape") { offer([]); return; }
  if ((e.key !== "ArrowDown" && e.key !== "ArrowUp") || !offered.length) return;
  e.preventDefault();
  marked = (marked + (e.key === "ArrowDown" ? 1 : offered.length) + (marked < 0 && e.key === "ArrowUp" ? 1 : 0)) % offered.length;
  [...suggest.children].forEach((li, i) => li.setAttribute("aria-selected", String(i === marked)));
  input.setAttribute("aria-activedescendant", `suggest-${marked}`);
});
el<HTMLFormElement>("command").addEventListener("submit", (e) => {
  e.preventDefault();
  const typed = input.value.trim().toUpperCase(), pick = offered[marked]?.code ?? (FUNCTIONS.some((f) => f.code === typed) || SCREENS.some((s) => s.code === typed) ? typed : offered[0]?.code ?? typed);
  if (pick) choose(pick);
});
window.addEventListener("keydown", (e) => {
  if (e.key !== "/" || viewer.open || (e.target as HTMLElement).matches("input, textarea")) return;
  e.preventDefault();
  input.focus();
  input.select();
});
show("DESK");

// ---- the tour through the order-flow screens -------------------------------------------------------------------
const storyShot = el<HTMLImageElement>("story-shot");
const steps = [...document.querySelectorAll<HTMLElement>(".step")];
const reading = (step: HTMLElement) => {
  if (step.classList.contains("on")) return;
  for (const s of steps) s.classList.toggle("on", s === step);
  picture(storyShot, step.dataset.step!);
};
const watch = new IntersectionObserver((entries) => { for (const e of entries) if (e.isIntersecting) reading(e.target as HTMLElement); }, { rootMargin: "-45% 0px -45% 0px" });
for (const s of steps) watch.observe(s);
reading(steps[0]!);

// ---- the top bar, and the picture that lies back a little ------------------------------------------------------
const stage = el("stage"), progress = el("progress"), nav = el("nav"), menu = el<HTMLButtonElement>("menu");
const scrolled = () => {
  const room = document.documentElement.scrollHeight - innerHeight;
  progress.style.transform = `scaleX(${room > 0 ? Math.min(1, scrollY / room) : 0})`;
  if (!calm) stage.style.setProperty("--lean", String(Math.max(0, 1 - scrollY / 520)));
};
addEventListener("scroll", scrolled, { passive: true });
scrolled();
const open = (yes: boolean) => { nav.classList.toggle("open", yes); menu.setAttribute("aria-expanded", String(yes)); };
menu.addEventListener("click", () => open(!nav.classList.contains("open")));
nav.addEventListener("click", () => open(false));

backdrop();
footprint();
costs();
desk();

// ---- every function, by group, straight from the app's own list ------------------------------------------------
const list = el("list"), chips = el("chips"), search = el<HTMLInputElement>("find");
el("count").textContent = `${FUNCTIONS.length} screens and tools, each opened by typing its code.`;
let group = "";
const narrow = () => {
  const q = search.value.trim(), hits = new Set((q ? find(FUNCTIONS, q) : FUNCTIONS).map((f) => f.code));
  let shown = 0;
  for (const box of list.querySelectorAll<HTMLElement>(":scope > section")) {
    let any = false;
    for (const row of box.querySelectorAll<HTMLElement>("dl > div")) { row.hidden = !hits.has(row.dataset.code!) || (!!group && box.dataset.group !== group); if (!row.hidden) { any = true; shown++; } }
    box.hidden = !any;
  }
  el("none").hidden = shown > 0;
};
for (const name of ["All", ...FN_GROUPS]) {
  const b = document.createElement("button");
  b.type = "button"; b.textContent = name; b.setAttribute("aria-pressed", String(name === "All"));
  b.addEventListener("click", () => {
    group = name === "All" ? "" : name;
    for (const other of chips.children) other.setAttribute("aria-pressed", String(other === b));
    narrow();
  });
  chips.append(b);
}
for (const name of FN_GROUPS) {
  const box = document.createElement("section"), head = document.createElement("h3"), rows = document.createElement("dl");
  head.textContent = name;
  box.dataset.group = name;
  for (const f of FUNCTIONS.filter((x) => x.group === name)) {
    const row = document.createElement("div"), term = document.createElement("dt"), code = document.createElement("kbd"), about = document.createElement("dd");
    code.textContent = f.code;
    term.append(code, ` ${f.name}`);
    about.textContent = f.about;
    row.dataset.code = f.code;
    row.append(term, about);
    rows.append(row);
  }
  box.append(head, rows);
  list.append(box);
}
search.addEventListener("input", narrow);
