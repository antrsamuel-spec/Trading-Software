/**
 * What the one address opens (D-198): somebody signed out sees the page that presents OBRIUM, somebody signed in the
 * app. Small on purpose: it is read before either is loaded.
 */
export const ACCOUNT_KEY = "account.v1";

export function arrival(where: { pathname: string; search: string; hash: string }, accounts: boolean, signedIn: boolean): "welcome" | "app" {
  if (where.pathname === "/welcome") return "welcome";
  // Signing in, and the links in the sign-in service's emails, belong to the app.
  const asked = new URLSearchParams(where.search).has("signin") || /access_token|error/.test(where.hash);
  return accounts && !signedIn && !asked ? "welcome" : "app";
}
