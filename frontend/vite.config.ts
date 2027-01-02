import react from "@vitejs/plugin-react";
import { defineConfig } from "vitest/config";

// Where people sign in (D-138). Both values may be public; a secret key must never reach the page.
// Supabase shows the Data API address with /rest/v1/ at the end; sign-in needs only the project address, so any path is dropped.
const address = (process.env.SUPABASE_URL ?? "").trim();
const account = { url: address ? new URL(address).origin : "", key: (process.env.SUPABASE_PUBLISHABLE_KEY ?? "").trim() };
if (account.key && !account.key.startsWith("sb_publishable_")) throw new Error("SUPABASE_PUBLISHABLE_KEY must be the publishable key (sb_publishable_...). A secret key would be readable by every visitor.");

// The social preview needs a full address. Vercel names its own; elsewhere the path alone is left.
const site = process.env.VERCEL_PROJECT_PRODUCTION_URL ? `https://${process.env.VERCEL_PROJECT_PRODUCTION_URL}` : "";

// The empty build ships no data: these copies are replaced by nothing (D-195).
const empty = process.env.OBRIUM_EDITION === "empty";
const noData = { name: "no-shipped-data", enforce: "pre" as const, load: (id: string) => (empty && /(bis_stored|us_figures|us_energy)\.json$/.test(id) ? "{}" : null) };

// The production build is served by FastAPI. `npm run dev` proxies API calls to it.
export default defineConfig({
  plugins: [noData, react(), { name: "site-address", transformIndexHtml: (html: string) => html.replaceAll("__SITE__", site) }],
  // "empty": the build shipped to others, without any data source until its user connects one (D-195).
  define: { __ACCOUNT__: JSON.stringify(account), __EDITION__: JSON.stringify(empty ? "empty" : "own") },
  // The engine worker (D-092) loads Pyodide with a dynamic import, so it is built as an ES module.
  worker: { format: "es" },
  // The app and the page that presents it (D-197).
  build: { rollupOptions: { input: { main: "index.html", welcome: "welcome.html" } } },
  server: { proxy: { "/api": "http://127.0.0.1:8000", "/feeds": "http://127.0.0.1:8000" } },
  // Stylesheets are read as written (the readability test looks at them); without this the runner hands tests empty files.
  test: { environment: "node", include: ["src/**/*.test.ts"], css: true },
});
