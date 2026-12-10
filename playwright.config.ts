import { defineConfig } from "@playwright/test";

const origin = "http://127.0.0.1:3100";

export default defineConfig({
  testDir: "./tests/e2e",
  workers: process.env.CI ? 1 : undefined,
  globalTimeout: 120_000,
  use: {
    baseURL: origin,
    browserName: "chromium",
  },
  webServer: {
    command: "pnpm exec next start --hostname 127.0.0.1 --port 3100",
    url: origin,
    reuseExistingServer: false,
    env: { DATABASE_URL: "", NEXT_TELEMETRY_DISABLED: "1" },
  },
});
