import { defineConfig, devices } from "@playwright/test";

/** E2E chay tren dev server voi du lieu gia (MSW). Chay: pnpm test:e2e */
export default defineConfig({
  testDir: "./e2e",
  use: { baseURL: "http://localhost:3000", trace: "on-first-retry" },
  webServer: {
    command: "pnpm dev",
    url: "http://localhost:3000",
    reuseExistingServer: true,
    env: { NEXT_PUBLIC_API_MOCKING: "enabled" },
  },
  projects: [{ name: "chromium", use: { ...devices["Desktop Chrome"] } }],
});
