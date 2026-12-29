import { beforeEach, describe, expect, it } from "vitest";
import { STORAGE_KEYS } from "./legal/access";
import { BACKUP_KEYS } from "./terminal/backup";
import { SYNC_KEY, decrypt, encrypt, needsReminder, pull, push, syncState } from "./sync";

const bag = new Map<string, string>();
(globalThis as { localStorage?: unknown }).localStorage = { getItem: (k: string) => bag.get(k) ?? null, setItem: (k: string, v: string) => { bag.set(k, v); }, removeItem: (k: string) => { bag.delete(k); } };
beforeEach(() => bag.clear());

/** A recorder in memory: the same rules as the real one. */
function store() {
  let rev = 0, blob: string | null = null;
  return async (method: "GET" | "PUT", base?: number, body?: string) => {
    if (method === "GET") return { status: 200, rev, blob };
    if (base !== rev) return { status: 409, rev, blob: null };
    rev++; blob = body!;
    return { status: 200, rev, blob: null };
  };
}

describe("sync to the own recorder", () => {
  it("is unreadable without the passphrase and whole with it", async () => {
    const sent = await encrypt("my notes: äöü", "a long passphrase");
    expect(sent).not.toContain("notes");
    expect(await decrypt(sent, "a long passphrase")).toBe("my notes: äöü");
    await expect(decrypt(sent, "another passphrase")).rejects.toThrow("passphrase");
    await expect(decrypt("nonsense", "a long passphrase")).rejects.toThrow();
  });

  it("does not write over a copy it has not seen", async () => {
    const call = store();
    expect(await push(call, "one", "passphrase long", 1000)).toEqual({ done: true, rev: 1 });
    bag.clear(); // another device
    expect(await push(call, "two", "passphrase long", 2000)).toEqual({ done: false, rev: 1 });
    expect(await push(call, "two", "passphrase long", 2000, 1)).toEqual({ done: true, rev: 2 }); // chosen on purpose
    expect((await pull(call, "passphrase long")).text).toBe("two");
    await expect(push(call, "x", "short", 1)).rejects.toThrow("at least");
  });

  it("reminds after two weeks without any copy, and not before there is something to lose", () => {
    const day = 86_400_000;
    expect(needsReminder(0)).toBe(false);
    bag.set("journal.v1", "[1]");
    expect(needsReminder(day)).toBe(false); // the clock starts now
    expect(needsReminder(16 * day)).toBe(true);
    syncState({ copied: 16 * day });
    expect(needsReminder(17 * day)).toBe(false);
  });

  it("keeps its own state out of the backup, and never the passphrase", () => {
    expect(STORAGE_KEYS).toContain(SYNC_KEY);
    expect(BACKUP_KEYS as readonly string[]).not.toContain(SYNC_KEY);
  });
});
