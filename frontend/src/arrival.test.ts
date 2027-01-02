/** What the one address opens (D-198): the page that presents OBRIUM, or the app. */
import { describe, expect, it } from "vitest";

import { arrival } from "./account/arrival";

const at = (pathname = "/", search = "", hash = "") => ({ pathname, search, hash });

describe("what the main address opens (D-198)", () => {
  it("presents the app to somebody who is not signed in, and opens it to somebody who is", () => {
    expect(arrival(at(), true, false)).toBe("welcome");
    expect(arrival(at("/", "", "#flow"), true, false)).toBe("welcome");
    expect(arrival(at(), true, true)).toBe("app");
  });
  it("goes to the app for signing in and for the links in emails", () => {
    expect(arrival(at("/", "?signin"), true, false)).toBe("app");
    expect(arrival(at("/", "", "#access_token=a&type=recovery"), true, false)).toBe("app");
    expect(arrival(at("/", "", "#error=access_denied"), true, false)).toBe("app");
  });
  it("opens the app where there are no accounts, and keeps the page at /welcome", () => {
    expect(arrival(at(), false, false)).toBe("app");
    expect(arrival(at("/welcome"), true, true)).toBe("welcome");
  });
});
