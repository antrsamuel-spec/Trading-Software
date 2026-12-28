// The local error log (OBRIUM item 30): what it keeps, what it leaves out, and its export.
import { beforeEach, describe, expect, it } from "vitest";

import { clearErrors, errorExport, errors, ERRORS_KEY, record, scrub } from "./errorLog";
import { STORAGE_KEYS } from "./legal/access";

const bag = new Map<string, string>();
(globalThis as { localStorage?: unknown }).localStorage = { getItem: (k: string) => bag.get(k) ?? null, setItem: (k: string, v: string) => { bag.set(k, v); }, removeItem: (k: string) => { bag.delete(k); } };

describe("error log", () => {
  beforeEach(() => bag.clear());

  it("keeps where and what, newest first, and counts repeats", () => {
    record("Binance price", new Error("HTTP 503"), new Date("2026-12-28T10:00:00Z"));
    record("options", "no answer", new Date("2026-12-28T10:01:00Z"));
    record("Binance price", new Error("HTTP 503"), new Date("2026-12-28T10:02:00Z"));
    expect(errors()).toEqual([
      { where: "Binance price", message: "Error: HTTP 503", count: 2, first: "2026-12-28T10:00:00.000Z", last: "2026-12-28T10:02:00.000Z" },
      { where: "options", message: "no answer", count: 1, first: "2026-12-28T10:01:00.000Z", last: "2026-12-28T10:01:00.000Z" },
    ]);
  });

  it("holds 200 entries at most", () => {
    for (let i = 0; i < 250; i++) record("x", `error ${i}`);
    expect(errors().length).toBe(200);
    expect(errors()[0]!.message).toBe("error 249");
  });

  it("leaves out addresses of people, keys, tokens, query strings and user folders", () => {
    const said = scrub("GET https://x.supabase.co/auth/v1/token?email=a@b.de#access_token=abc failed for me@example.com "
      + "with sb_secret_0123456789abcdef and eyJhbGciOi.eyJzdWIiOi.c2ln in C:\\Users\\somebody\\file and /home/somebody/x");
    expect(said).not.toMatch(/a@b\.de|me@example|sb_secret_|eyJ|somebody|access_token|email=/);
    expect(said).toContain("https://x.supabase.co/auth/v1/token");
    expect(scrub("y".repeat(900)).length).toBeLessThanOrEqual(500);
  });

  it("is exported as a file with its own format and version, and can be cleared", () => {
    record("x", "y", new Date("2026-12-28T10:00:00Z"));
    const file = JSON.parse(errorExport(new Date("2026-12-28T11:00:00Z")));
    expect(file).toMatchObject({ format: "obrium-errors", version: 1, exported: "2026-12-28T11:00:00.000Z" });
    expect(file.errors).toHaveLength(1);
    clearErrors();
    expect(errors()).toEqual([]);
  });

  it("survives a broken or full storage and is listed with the stored data", () => {
    bag.set(ERRORS_KEY, "not json");
    expect(errors()).toEqual([]);
    expect(STORAGE_KEYS).toContain(ERRORS_KEY);
  });
});
