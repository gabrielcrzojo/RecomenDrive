import assert from "node:assert/strict";
import { spawn } from "node:child_process";
import { once } from "node:events";
import { createConnection, createServer, type Socket } from "node:net";
import { test, type TestContext } from "node:test";
import { setImmediate } from "node:timers/promises";
import { fileURLToPath } from "node:url";
import { healthResponse } from "../src/app/api/health/response.ts";

const next = fileURLToPath(import.meta.resolve("next/dist/bin/next"));

async function startApp(context: TestContext, databaseUrl: string) {
  const child = spawn(process.execPath, [next, "start", "--hostname", "127.0.0.1", "--port", "0"], {
    env: { ...process.env, DATABASE_URL: databaseUrl, NEXT_TELEMETRY_DISABLED: "1", FORCE_COLOR: "0" },
    stdio: ["ignore", "pipe", "pipe"],
  });
  const closed = once(child, "close");
  context.after(async () => {
    child.kill("SIGKILL");
    await closed.catch(() => {});
  });

  return new Promise<string>((resolve, reject) => {
    let stdout = "";
    let stderr = "";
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
}

async function checkHealth(origin: string, status: 200 | 503) {
  const started = performance.now();
  const response = await fetch(`${origin}/api/health`, { signal: AbortSignal.timeout(7_000) });
  assert.equal(response.status, status);
  assert.equal(response.headers.get("cache-control"), "no-store");
  assert.match(response.headers.get("content-type") ?? "", /^application\/json/);
  assert.deepEqual(await response.json(), { status: status === 200 ? "ok" : "unavailable" });
  const elapsed = performance.now() - started;
  assert.ok(elapsed < 6_000, `Health levou ${Math.round(elapsed)} ms (prazo de 5 s e 1 s de margem para HTTP e runner).`);
  return elapsed;
}

function checkPhaseTimeout(context: TestContext, phase: string, elapsed: number) {
  assert.ok(elapsed >= 2_000 && elapsed < 4_500, `Timeout de ${phase} fora da janela de teste: ${Math.round(elapsed)} ms.`);
  context.diagnostic(`Timeout de ${phase}: ${Math.round(elapsed)} ms.`);
}

test("health retorna 503 no prazo global de 5 s mesmo se a verificação não terminar", async (context) => {
  context.mock.timers.enable({ apis: ["setTimeout"] });
  let status: number | undefined;
  const result = healthResponse(() => new Promise<void>(() => {})).then((response) => {
    status = response.status;
    return response;
  });

  context.mock.timers.tick(4_999);
  await setImmediate();
  assert.equal(status, undefined);
  context.mock.timers.tick(1);
  assert.equal((await result).status, 503);
});

test("health retorna 503 sanitizado e sem cache quando DATABASE_URL está ausente", async (context) => {
  // Uma variável vazia impede a Next de recuperar a URL do .env local.
  const origin = await startApp(context, "");
  await checkHealth(origin, 503);
});

test("health consulta PostgreSQL e se recupera de falhas de rede", async (context) => {
  const connectionString = process.env.TEST_DATABASE_URL;
  assert.ok(connectionString, "Defina TEST_DATABASE_URL para a URL TCP do PostgreSQL 17 local de teste.");
  const upstreamUrl = new URL(connectionString);
  let mode: "normal" | "slow-connection" | "silent-query" | "silent-connection" | "closed" = "normal";
  let blockedResponses = 0;
  let connectionCount = 0;
  const sockets = new Set<Socket>();

  // O proxy permite testar os limites reais do driver sem trocar o SELECT 1.
  const proxy = createServer((incoming) => {
    connectionCount += 1;
    sockets.add(incoming);
    incoming.on("error", () => incoming.destroy());
    incoming.once("close", () => sockets.delete(incoming));
    if (mode === "closed") {
      incoming.destroy();
      return;
    }
    if (mode === "silent-connection") return;

    const connect = () => {
      const upstream = createConnection({
        host: upstreamUrl.hostname.replace(/^\[|\]$/g, ""),
        port: Number(upstreamUrl.port || 5432),
      });
      incoming.once("close", () => upstream.destroy());
      upstream.on("error", () => incoming.destroy());
      upstream.once("close", () => incoming.destroy());
      incoming.pipe(upstream);
      upstream.on("data", (chunk) => {
        if (mode === "silent-query") {
          blockedResponses += 1;
        } else {
          incoming.write(chunk);
        }
      });
    };
    if (mode === "slow-connection") {
      const startup = setTimeout(connect, 2_800);
      incoming.once("close", () => clearTimeout(startup));
    } else {
      connect();
    }
  });
  proxy.listen(0, "127.0.0.1");
  await once(proxy, "listening");
  context.after(async () => {
    for (const socket of sockets) socket.destroy();
    await new Promise<void>((resolve, reject) => proxy.close((error) => error ? reject(error) : resolve()));
  });

  const address = proxy.address();
  assert.ok(address && typeof address === "object");
  const proxiedUrl = new URL(upstreamUrl);
  proxiedUrl.host = `127.0.0.1:${address.port}`;
  proxiedUrl.searchParams.set("sslmode", "disable");
  proxiedUrl.searchParams.set("query_timeout", "90000");
  const origin = await startApp(context, proxiedUrl.href);

  await context.test("retorna 200 com uma conexão que leva mais de 2,5 s", async () => {
    mode = "slow-connection";
    const elapsed = await checkHealth(origin, 200);
    assert.ok(elapsed >= 2_800);
  });

  await context.test("retorna 503 quando a resposta à consulta é bloqueada", async (scenario) => {
    const before = connectionCount;
    mode = "silent-query";
    checkPhaseTimeout(scenario, "consulta", await checkHealth(origin, 503));
    assert.equal(connectionCount, before, "A consulta lenta deve usar a conexão já estabelecida.");
    assert.ok(blockedResponses > 0, "O PostgreSQL respondeu, mas o proxy bloqueou a resposta ao driver.");
  });

  await context.test("retorna 503 quando a conexão não completa o handshake", async (scenario) => {
    const before = connectionCount;
    mode = "silent-connection";
    checkPhaseTimeout(scenario, "conexão", await checkHealth(origin, 503));
    assert.equal(connectionCount, before + 1);
  });

  await context.test("retorna 503 quando o servidor derruba a conexão", async () => {
    mode = "closed";
    await checkHealth(origin, 503);
  });

  await context.test("volta a retornar 200 na mesma instância após a recuperação", async () => {
    mode = "normal";
    await checkHealth(origin, 200);
  });
});
