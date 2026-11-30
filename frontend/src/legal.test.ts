import { describe, expect, it } from "vitest";

import { PRESETS } from "./theme";
import { STORAGE_KEYS } from "./legal/access";
import { LEGAL_BY_ID, LEGAL_DOCS, PACKAGES, placeholderValues } from "./legal/docs";
import { fill, legalLinks, parseLegal, PLACEHOLDERS } from "./legal/texts";

const sources = import.meta.glob(["./**/*.ts", "./**/*.tsx", "!./**/*.test.ts"], { query: "?raw", import: "default", eager: true }) as Record<string, string>;
const allSource = Object.values(sources).join("\n");

describe("legal texts", () => {
  it("every required text exists, with unique ids", () => {
    for (const id of ["overview", "imprint", "terms", "risk", "hypothetical", "privacy", "storage", "data-sources", "licences",
      "trademarks", "accessibility"]) expect(LEGAL_BY_ID.has(id), id).toBe(true);
    expect(new Set(LEGAL_DOCS.map((d) => d.id)).size).toBe(LEGAL_DOCS.length);
  });

  it("every link between texts points to an existing text", () => {
    for (const d of LEGAL_DOCS) for (const id of legalLinks(d.body)) expect(LEGAL_BY_ID.has(id), `${d.id} -> ${id}`).toBe(true);
  });

  it("missing details are visible, filled details replace the markers", () => {
    const empty = fill(LEGAL_BY_ID.get("imprint")!.body, placeholderValues(null));
    expect(empty).toContain("[name not provided yet]");
    const info = { operator: { name: "A. Owner", address: "Street 1, 1010 Town", email: "a@example.org", country: "Austria", content_responsible: "" },
      governing_law: "the law of Austria", commercial: false, public_sources: [], versions: { terms: "1.0", privacy: "1.0", updated: "2026-11-27" },
      complete: true, missing: [] };
    const full = fill(LEGAL_BY_ID.get("imprint")!.body + LEGAL_BY_ID.get("terms")!.body, placeholderValues(info));
    expect(full).not.toMatch(/\{\{|not provided yet/);
    expect(full).toContain("A. Owner");
    expect(full).toContain("governed by the law of Austria");
  });

  it("Binance's status follows the setting", () => {
    const base = { operator: { name: "", address: "", email: "", country: "", content_responsible: "" }, governing_law: "",
      commercial: false, versions: { terms: "1", privacy: "1", updated: "" }, complete: false, missing: [] };
    expect(placeholderValues({ ...base, public_sources: [] }).binance_status).toContain("owner only");
    expect(placeholderValues({ ...base, public_sources: ["binance"] }).binance_status).toContain("all visitors");
  });

  it("the format rejects unknown placeholders", () => {
    expect(() => parseLegal("---\nid: x\ntitle: X\nsummary: S\n---\nHello {{nobody}}")).toThrow(/unknown placeholder/);
    expect(PLACEHOLDERS).toContain("governing_law");
  });

  it("the licence list includes everything sent to the browser, with the chart library's licence", () => {
    const browser = PACKAGES.filter((p) => p.where === "browser").map((p) => p.name);
    for (const name of ["react", "react-dom", "lightweight-charts", "@fontsource-variable/space-grotesk", "@fontsource-variable/jetbrains-mono"]) {
      expect(browser, name).toContain(name);
    }
    expect(PACKAGES.find((p) => p.name === "lightweight-charts")!.license).toBe("Apache-2.0");
    expect(PACKAGES.every((p) => p.license && p.license !== "unknown")).toBe(true);
    expect(LEGAL_BY_ID.get("licences")!.body).toContain("TradingView Lightweight Charts");
  });

  it("the storage page lists every browser storage key the code uses", () => {
    const used = new Set<string>();
    for (const m of allSource.matchAll(/(?:STORAGE_KEY|KEY|TRIALS_KEY|ACK_KEY)\s*=\s*"([^"]+)"/g)) used.add(m[1]!);
    for (const m of allSource.matchAll(/localStorage\.(?:getItem|setItem|removeItem)\("([^"]+)"/g)) used.add(m[1]!);
    expect(used.size).toBeGreaterThanOrEqual(5); // access.code went with owner access (D-094)
    const page = LEGAL_BY_ID.get("storage")!.body;
    for (const key of used) {
      expect(page, key).toContain("`" + key + "`");
      expect(STORAGE_KEYS, key).toContain(key);
    }
  });

  it("the browser engine's own storage and connections are disclosed (D-094)", () => {
    // The engine mounts IndexedDB at /data and its worker calls these hosts directly.
    expect(sources["./engine/worker.ts"]).toContain("IDBFS");
    expect(LEGAL_BY_ID.get("storage")!.body).toContain("IndexedDB");
    const privacy = LEGAL_BY_ID.get("privacy")!.body;
    for (const name of ["Binance", "Deribit", "Vercel"]) expect(privacy, name).toContain(name);
    expect(allSource).not.toMatch(/fonts\.googleapis|google-analytics|googletagmanager/);
  });

  it("no theme is named after another company", () => {
    for (const p of PRESETS) expect(p.label).not.toMatch(/binance|yahoo|deribit|tradingview|cme/i);
  });

  it("every results section carries the hypothetical-results notice", () => {
    for (const file of ["BacktestTab", "OptimizeTab", "RobustnessTab", "PortfolioTab", "ResearchTab"]) {
      expect(sources[`./components/${file}.tsx`], file).toContain("<HypotheticalNotice />");
    }
  });

  it("the app keeps the TradingView attribution logo on every chart", () => {
    expect(allSource).toContain("attributionLogo: true");
    expect(allSource).not.toMatch(/attributionLogo:\s*false/);
  });
});
