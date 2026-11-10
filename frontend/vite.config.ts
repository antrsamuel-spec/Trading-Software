import react from "@vitejs/plugin-react";
import { defineConfig } from "vitest/config";

// The production build is served by FastAPI. `npm run dev` proxies API calls to it.
export default defineConfig({
  plugins: [react()],
  server: { proxy: { "/api": "http://127.0.0.1:8000" } },
  test: { environment: "node", include: ["src/**/*.test.ts"] },
});
