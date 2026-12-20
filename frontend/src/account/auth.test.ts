import { beforeEach, describe, expect, it, vi } from "vitest";

vi.hoisted(() => {
  const kept = new Map<string, string>();
  vi.stubGlobal("localStorage", { getItem: (k: string) => kept.get(k) ?? null, setItem: (k: string, v: string) => { kept.set(k, v); }, removeItem: (k: string) => { kept.delete(k); } });
  vi.stubGlobal("location", { origin: "https://app.example", pathname: "/", hash: "" });
});
import { belongs, placeOf } from "./places";
import { ACCOUNT_KEY, askForNewPassword, currentSession, isRecovering, renew, setNewPassword, signIn, signOut, signUp, takeLink, useInstead } from "./auth";

let clock = 1000, calls: { url: string; init: RequestInit }[] = [], next: () => Promise<Response>;
const reply = (status: number, body: unknown) => () => Promise.resolve(new Response(JSON.stringify(body), { status }));
const tokens = (n: number) => ({ access_token: `a${n}`, refresh_token: `r${n}`, expires_in: 3600, user: { email: "me@example.com" } });

beforeEach(async () => {
  clock = 1000; next = reply(200, {});
  useInstead((url, init) => { calls.push({ url, init }); return next(); }, () => clock);
  await signOut(); calls = [];
});

describe("accounts (D-138)", () => {
  it("signs in, keeps the session and sends only the publishable key", async () => {
    next = reply(200, tokens(1));
    await signIn(" me@example.com ", "three words here");
    expect(currentSession()).toEqual({ access: "a1", refresh: "r1", expires: 4600, email: "me@example.com" });
    expect(JSON.parse(localStorage.getItem(ACCOUNT_KEY)!)).toEqual(currentSession());
    expect(calls[0]!.url).toMatch(/\/auth\/v1\/token\?grant_type=password$/);
    expect(JSON.parse(String(calls[0]!.init.body))).toEqual({ email: "me@example.com", password: "three words here" });
    expect(localStorage.getItem(ACCOUNT_KEY)).not.toContain("three words");
  });
  it("explains a refusal in plain words and stays signed out", async () => {
    next = reply(400, { error_code: "invalid_credentials", msg: "Invalid login credentials" });
    await expect(signIn("me@example.com", "x")).rejects.toThrow("The email address or the password is not right.");
    next = reply(429, {});
    await expect(signIn("me@example.com", "x")).rejects.toThrow("Too many tries");
    next = () => Promise.reject(new Error("offline"));
    await expect(signIn("me@example.com", "x")).rejects.toThrow("cannot be reached");
    expect(currentSession()).toBeNull();
  });
  it("creates an account, with or without an email to confirm", async () => {
    await expect(signUp("me@example.com", "short")).rejects.toThrow("at least 10");
    expect(calls).toHaveLength(0);
    next = reply(200, { id: "1", email: "me@example.com" });
    expect(await signUp("me@example.com", "three words here")).toBe("confirm");
    expect(currentSession()).toBeNull();
    expect(calls[0]!.url).toContain("signup?redirect_to=https%3A%2F%2Fapp.example%2F");
    next = reply(200, tokens(1));
    expect(await signUp("me@example.com", "three words here")).toBe("in");
  });
  it("renews shortly before the end, survives a lost connection, and ends when refused", async () => {
    next = reply(200, tokens(1)); await signIn("me@example.com", "p"); calls = [];
    await renew(); expect(calls).toHaveLength(0);
    clock = 4400; next = () => Promise.reject(new Error("offline"));
    await renew(); expect(currentSession()?.access).toBe("a1");
    next = reply(503, {}); await renew(); expect(currentSession()?.access).toBe("a1");
    next = reply(200, tokens(2)); await renew(); expect(currentSession()).toMatchObject({ access: "a2", expires: 8000 });
    clock = 9000; next = reply(400, { error_code: "refresh_token_not_found" });
    await renew(); expect(currentSession()).toBeNull();
  });
  it("uses the session another window renewed", async () => {
    next = reply(200, tokens(1)); await signIn("me@example.com", "p");
    clock = 4500; localStorage.setItem(ACCOUNT_KEY, JSON.stringify({ access: "b", refresh: "rb", expires: 9000, email: "me@example.com" }));
    next = reply(400, { error_code: "refresh_token_already_used" });
    await renew(); expect(currentSession()?.access).toBe("b");
  });
  it("signs out here even without a connection", async () => {
    next = reply(200, tokens(1)); await signIn("me@example.com", "p");
    next = () => Promise.reject(new Error("offline"));
    await signOut(); expect(currentSession()).toBeNull(); expect(localStorage.getItem(ACCOUNT_KEY)).toBeNull();
  });
  it("takes the links from emails", async () => {
    const access = `x.${btoa(JSON.stringify({ email: "me@example.com" }))}.y`;
    expect(takeLink("#error=access_denied&error_code=otp_expired")).toContain("expired");
    expect(takeLink("#something")).toBeNull(); expect(currentSession()).toBeNull();
    expect(takeLink(`#access_token=${access}&refresh_token=r&expires_in=3600&type=signup`)).toBeNull();
    expect(currentSession()?.email).toBe("me@example.com"); expect(isRecovering()).toBe(false);
    takeLink(`#access_token=${access}&refresh_token=r&type=recovery`); expect(isRecovering()).toBe(true);
    calls = []; next = reply(200, {});
    await setNewPassword("three words here");
    expect(calls[0]!.init.method).toBe("PUT"); expect(isRecovering()).toBe(false);
    await askForNewPassword("me@example.com"); expect(calls[1]!.url).toContain("/recover?redirect_to=");
  });
});

describe("the three places (D-138)", () => {
  it("puts every tab into one place and shares Legal and Appearance", () => {
    expect(["terminal", "news", "research", "builder", "backtest", "optimize", "robustness", "portfolio"].map(placeOf)).toEqual(Array(8).fill("terminal"));
    expect(placeOf("chart")).toBe("chart"); expect(placeOf("academy")).toBe("academy"); expect(placeOf("legal")).toBeNull();
    expect(belongs("news", "chart")).toBe(false); expect(belongs("legal", "chart")).toBe(true); expect(belongs("appearance", null)).toBe(true); expect(belongs("chart", null)).toBe(false);
  });
});
