import { spawn } from "node:child_process";
import { once } from "node:events";
import type { TestContext } from "node:test";
import { fileURLToPath } from "node:url";

const next = fileURLToPath(import.meta.resolve("next/dist/bin/next"));

export async function startApp(context: TestContext, databaseUrl: string, env: Record<string, string> = {}) {
  const child = spawn(process.execPath, [next, "start", "--hostname", "127.0.0.1", "--port", "0"], {
    env: { ...process.env, ...env, DATABASE_URL: databaseUrl, NEXT_TELEMETRY_DISABLED: "1", FORCE_COLOR: "0" },
    stdio: ["ignore", "pipe", "pipe"],
  });
  const closed = once(child, "close");
  context.after(async () => {
    child.kill("SIGKILL");
    await closed.catch(() => {});
  });

  let stdout = "";
  let stderr = "";
  const origin = await new Promise<string>((resolve, reject) => {
    const timeout = setTimeout(() => {
      reject(new Error("O Next.js não iniciou em 10 segundos. Rode pnpm build antes da suíte."));
    }, 10_000);

    child.stdout.on("data", (chunk) => {
      stdout += chunk;
      const origin = /Local:\s+(http:\/\/127\.0\.0\.1:\d+)/.exec(stdout)?.[1];
      if (origin && stdout.includes("Ready in")) {
        clearTimeout(timeout);
        resolve(origin);
      }
    });
    child.stderr.on("data", (chunk) => { stderr += chunk; });
    void closed.then(([code]) => {
      clearTimeout(timeout);
      reject(new Error(`O Next.js encerrou com código ${code}. Rode pnpm build antes da suíte.\n${stderr}`));
    }, (error: Error) => {
      clearTimeout(timeout);
      reject(error);
    });
  });
  return { origin, logs: () => stdout + stderr };
}
