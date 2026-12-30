/** The empty build asks nothing of a source that is not connected (D-195). */
import { describe, expect, it } from "vitest";

import { allowedHosts, cleanConnections, mayAsk, PROVIDERS } from "./connections";
import { guardNetwork } from "./netGuard";

const BASE = "https://app.example/";

describe("data connections", () => {
  it("with nothing connected only the app's own site, this computer and sign-in are asked", () => {
    for (const p of PROVIDERS) for (const host of p.hosts) expect(mayAsk(`https://${host}/x`, BASE, []), host).toBe(false);
    for (const ok of ["/engine/bundle.json", "http://127.0.0.1:8000/api", "https://abc.supabase.co/auth/v1/token"]) expect(mayAsk(ok, BASE, [])).toBe(true);
    expect(mayAsk("/feeds/option-books/BTC.json", BASE, [])).toBe(false);
    expect(mayAsk("https://fapi.binance.com.evil.example/x", BASE, PROVIDERS[0]!.hosts)).toBe(false);
  });
  it("connecting a source opens its addresses and no others", () => {
    const hosts = PROVIDERS.find((p) => p.id === "binance")!.hosts;
    expect(mayAsk("wss://fstream.binance.com/ws".replace(/^ws/, "http"), BASE, hosts)).toBe(true);
    expect(mayAsk("https://www.deribit.com/api", BASE, hosts)).toBe(false);
  });
  it("the guard stops fetch and WebSocket, and leaves the own build alone", async () => {
    const asked: string[] = [];
    const scope = { fetch: (a: string) => { asked.push(a); return Promise.resolve(1); }, WebSocket: class { constructor(a: string) { asked.push(a); } } } as unknown as typeof globalThis;
    const before = scope.fetch;
    guardNetwork(scope, BASE, null);
    expect(scope.fetch).toBe(before);
    guardNetwork(scope, BASE, []);
    await expect(scope.fetch("https://fapi.binance.com/fapi/v1/time")).rejects.toThrow("not connected");
    expect(() => new scope.WebSocket("wss://fstream.binance.com/ws")).toThrow("not connected");
    expect(asked).toEqual([]);
  });
  it("the user's own server stays reachable, also when it is set later", async () => {
    const scope = { fetch: () => Promise.resolve(1) } as unknown as typeof globalThis, mine: string[] = [];
    guardNetwork(scope, BASE, [], () => mine);
    await expect(scope.fetch("https://my.recorder.example/x")).rejects.toThrow();
    mine.push("my.recorder.example");
    await expect(scope.fetch("https://my.recorder.example/x")).resolves.toBe(1);
  });
  it("keeps only known sources, and the own build has no restriction", () => {
    expect(cleanConnections(["binance", "nonsense"])).toEqual(["binance"]);
    expect(cleanConnections("binance")).toEqual([]);
    expect(allowedHosts()).toBeNull();
  });
});
