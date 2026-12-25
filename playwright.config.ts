import { randomUUID } from "node:crypto";
import { defineConfig } from "@playwright/test";

const origin = "http://127.0.0.1:3100";
function databaseUrl(variable: "RD_E2E_DATABASE" | "RD_E2E_RD11_DATABASE") {
  const url = new URL(process.env.TEST_DATABASE_URL ?? "postgresql://localhost/postgres");
  process.env[variable] ??= "rd_e2e_" + randomUUID().replaceAll("-", "");
  url.pathname = "/" + process.env[variable];
  return url.href;
}

const baselineUrl = databaseUrl("RD_E2E_DATABASE");
const expansionUrl = databaseUrl("RD_E2E_RD11_DATABASE");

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
    env: {
      DATABASE_URL: baselineUrl, AI_ENABLED: "true", GROQ_API_KEY: "teste-local", NEXT_TELEMETRY_DISABLED: "1",
      AI_LIMIT_SECRET: "segredo-ficticio-para-testes-locais-rd18",
    },
  }, {
    command: "node node_modules/next/dist/bin/next start --hostname 127.0.0.1 --port 3101",
    url: "http://127.0.0.1:3101",
    env: { DATABASE_URL: "", AI_ENABLED: "false", GROQ_API_KEY: "", NEXT_TELEMETRY_DISABLED: "1" },
  }, {
    command: "node node_modules/next/dist/bin/next start --hostname 127.0.0.1 --port 3102",
    url: "http://127.0.0.1:3102",
    env: {
      DATABASE_URL: expansionUrl, AI_ENABLED: "true", AI_INTERPRETER: "hybrid", GROQ_API_KEY: "",
      AI_LIMIT_SECRET: "segredo-ficticio-para-testes-locais-rd18", NEXT_TELEMETRY_DISABLED: "1",
    },
  }],
});
