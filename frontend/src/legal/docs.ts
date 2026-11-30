/** The legal texts, parsed from the .legal files next to this module, and their filled-in values (D-091). */
import type { LegalInfo } from "../api";
import licences from "./licenses.json";
import { parseLegal, type LegalDoc, type Placeholder } from "./texts";

const files = import.meta.glob("./docs/*.legal", { query: "?raw", import: "default", eager: true }) as Record<string, string>;

export const LEGAL_DOCS: LegalDoc[] = Object.entries(files).sort(([a], [b]) => a.localeCompare(b)).map(([path, text]) => parseLegal(text, path));
export const LEGAL_BY_ID = new Map(LEGAL_DOCS.map((d) => [d.id, d]));

export interface LicencePackage { name: string; version: string; license: string; where: "browser" | "browser-python" | "server" }
export const PACKAGES: LicencePackage[] = (licences as { packages: LicencePackage[] }).packages;

export function packagesTable(): string {
  const where = { browser: "Interface (your browser)", "browser-python": "Engine (Python in your browser)", server: "Local server and tests (not part of the website)" };
  const rows = PACKAGES.map((p) => `| ${p.name} | ${p.version} | ${p.license} | ${where[p.where]} |`);
  return ["| Package | Version | Licence | Used in |", "|---|---|---|---|", ...rows].join("\n");
}

export function placeholderValues(info: LegalInfo | null): Partial<Record<Placeholder, string>> {
  const o = info?.operator;
  const binancePublic = info?.public_sources.includes("binance") ?? false;
  return {
    name: o?.name, address: o?.address, email: o?.email, country: o?.country,
    content_responsible: o?.content_responsible || o?.name,
    governing_law: info?.governing_law,
    terms_version: info?.versions.terms, privacy_version: info?.versions.privacy, updated: info?.versions.updated,
    year: String(new Date().getFullYear()),
    binance_status: binancePublic
      ? "**Shown to all visitors** for non-commercial education, with attribution, under the same licence."
      : "**Shown to the site owner only** (the owner has not opened it to visitors).",
    packages: packagesTable(),
  };
}
