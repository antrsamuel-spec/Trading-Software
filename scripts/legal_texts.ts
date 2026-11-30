/**
 * Copies the legal texts shown in the app's Legal tab into the vault (D-091), word for word.
 *
 *   node scripts/legal_texts.ts          write Notes/Legal/Texts/...
 *   node scripts/legal_texts.ts --check  exit 1 if the notes are out of date (run.py test)
 *
 * Placeholders are shown as markers saying where the value comes from (config/legal.toml), so the
 * notes document the texts without copying personal details around the vault.
 */
import { existsSync, mkdirSync, readdirSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { dirname, join, relative } from "node:path";
import { fileURLToPath } from "node:url";

import { fill, parseLegal, type LegalDoc } from "../frontend/src/legal/texts.ts";

const ROOT = join(dirname(fileURLToPath(import.meta.url)), "..");
const DOCS = join(ROOT, "frontend", "src", "legal", "docs");
const OUT = join(ROOT, "Notes", "Legal", "Texts");
const check = process.argv.includes("--check");

const files = readdirSync(DOCS).filter((f) => f.endsWith(".legal")).sort();
const docs: LegalDoc[] = files.map((f) => parseLegal(readFileSync(join(DOCS, f), "utf8"), f));
const byId = new Map(docs.map((d) => [d.id, d]));
const noteName = (d: LegalDoc) => `LT ${String(docs.indexOf(d) + 1).padStart(2, "0")} ${d.title}`;

const WHERE: Record<string, string> = {
  browser: "Interface (your browser)", "browser-python": "Engine (Python in your browser)", server: "Local server and tests (not part of the website)",
};
const packages = (JSON.parse(readFileSync(join(ROOT, "frontend", "src", "legal", "licenses.json"), "utf8")) as {
  packages: { name: string; version: string; license: string; where: string }[];
}).packages;
const table = ["| Package | Version | Licence | Used in |", "|---|---|---|---|",
  ...packages.map((p) => `| ${p.name} | ${p.version} | ${p.license} | ${WHERE[p.where] ?? p.where} |`)].join("\n");

const MARKERS: Record<string, string> = {
  name: "«name from config/legal.toml»", address: "«address from config/legal.toml»", email: "«email from config/legal.toml»",
  country: "«country from config/legal.toml»", content_responsible: "«content_responsible, or name, from config/legal.toml»",
  governing_law: "«governing_law, or the law of country, from config/legal.toml»", terms_version: "«versions.terms»",
  privacy_version: "«versions.privacy»", updated: "«versions.updated»", year: "«current year»",
  binance_status: "«either \"Shown to all visitors for non-commercial education, with attribution\" or \"Shown to the site owner only\", depending on public_data_sources»",
};

function convert(body: string, own: LegalDoc): string {
  const filled = fill(body, { packages: table }, (key) => MARKERS[key] ?? `«${key}»`);
  return filled.replace(/\[\[([^\]|]+)(?:\|([^\]]*))?\]\]/g, (_, id: string, label?: string) => {
    const target = byId.get(id.trim());
    if (!target) throw new Error(`${own.id}: unknown legal link [[${id}]]`);
    const pipe = "|";
    return `[[${noteName(target)}${pipe}${label ?? target.title}]]`;
  }).replace(/^(\|.*)$/gm, (row) => row.replace(/\[\[([^\]|]+)\|/g, "[[$1\\|"));
}

const wanted = new Map<string, string>();
docs.forEach((d, i) => {
  const prev = docs[i - 1], next = docs[i + 1];
  const nav = ["Up: [[Legal Texts Index]]", prev ? `Previous: [[${noteName(prev)}|${prev.title}]]` : "", next ? `Next: [[${noteName(next)}|${next.title}]]` : ""]
    .filter(Boolean).join(" · ");
  wanted.set(join(OUT, `${noteName(d)}.md`), [
    "---", "tags: [legal, legal-text]", `legal_text: ${d.id}`, `source: frontend/src/legal/docs/${files[i]}`, "---", "",
    `# ${d.title}`, "", `> **In plain words:** ${d.summary}`, "", nav, "",
    "*The exact text visitors see in the app's Legal tab. Values in «» come from `config/legal.toml`. Edit the source file, then run `node scripts/legal_texts.ts`.*", "",
    convert(d.body, d), "",
  ].join("\n"));
});
wanted.set(join(OUT, "..", "Legal Texts Index.md"), [
  "---", "tags: [legal, index]", "---", "", "# Legal Texts Index", "",
  "> **In plain words:** every text a visitor can read in the app's Legal tab, copied here word for word.", "",
  "Up: [[Legal Index]] (the research behind these texts)", "",
  "| # | Text | What it covers |", "|---|---|---|",
  ...docs.map((d, i) => `| ${i + 1} | [[${noteName(d)}\\|${d.title}]] | ${d.summary} |`), "",
  "Source files: `frontend/src/legal/docs/*.legal`. Your details come from `config/legal.toml`; the licence list from `frontend/src/legal/licenses.json` (`python scripts/licenses.py`).", "",
].join("\n"));

function existing(dir: string): string[] {
  if (!existsSync(dir)) return [];
  return readdirSync(dir, { withFileTypes: true }).flatMap((e) => (e.isDirectory() ? existing(join(dir, e.name)) : [join(dir, e.name)]));
}
const stale = existing(OUT).filter((p) => !wanted.has(p));
const changed = [...wanted].filter(([p, t]) => !existsSync(p) || readFileSync(p, "utf8") !== t).map(([p]) => p);
if (check) {
  if (changed.length || stale.length) {
    console.error(`Legal text notes are out of date. Run: node scripts/legal_texts.ts`);
    for (const p of [...changed, ...stale].slice(0, 10)) console.error(`  ${relative(ROOT, p)}`);
    process.exit(1);
  }
  console.log(`Legal text notes up to date: ${docs.length} texts.`);
} else {
  for (const p of stale) rmSync(p);
  for (const p of changed) { mkdirSync(dirname(p), { recursive: true }); writeFileSync(p, wanted.get(p)!, "utf8"); }
  console.log(`Legal text notes: ${changed.length} written, ${stale.length} removed (${docs.length} texts).`);
}
