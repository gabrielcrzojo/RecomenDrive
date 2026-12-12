import { randomUUID } from "node:crypto";
import { defineConfig } from "@playwright/test";

const origin = "http://127.0.0.1:3100";
const testUrl = new URL(process.env.TEST_DATABASE_URL ?? "postgresql://localhost/postgres");
process.env.RD_E2E_DATABASE ??= "rd_e2e_" + randomUUID().replaceAll("-", "");
testUrl.pathname = "/" + process.env.RD_E2E_DATABASE;

export default defineConfig({
  testDir: "./tests/e2e",
  globalSetup: "./tests/browser-support/database.ts",
  workers: 1,
  globalTimeout: 120_000,
  use: { baseURL: origin, browserName: "chromium", viewport: { width: 320, height: 740 } },
  webServer: [{
    command: "node --import ./tests/browser-support/groq.ts node_modules/next/dist/bin/next start --hostname 127.0.0.1 --port 3100",
    url: origin,
    reuseExistingServer: false,
    env: { DATABASE_URL: testUrl.href, AI_ENABLED: "true", GROQ_API_KEY: "teste-local", NEXT_TELEMETRY_DISABLED: "1" },
  }, {
    command: "node node_modules/next/dist/bin/next start --hostname 127.0.0.1 --port 3101",
    url: "http://127.0.0.1:3101",
    env: { DATABASE_URL: "", AI_ENABLED: "false", GROQ_API_KEY: "", NEXT_TELEMETRY_DISABLED: "1" },
  }],
});
