import { z } from "zod";

export function mlflowConfig() {
  const uri = process.env.MLFLOW_TRACKING_URI?.trim();
  if (!uri) return;
  const url = new URL(uri);
  if (!["http:", "https:"].includes(url.protocol) ||
    !["localhost", "127.0.0.1", "[::1]"].includes(url.hostname) ||
    url.username || url.password || url.pathname !== "/" || url.search || url.hash) {
    throw new Error("Use uma URL local do MLflow.");
  }
  const experimentId = process.env.MLFLOW_EXPERIMENT_ID?.trim() || "0";
  if (!/^\d+$/.test(experimentId)) throw new Error("MLFLOW_EXPERIMENT_ID deve ser numérico.");
  return { origin: url.origin, experimentId };
}

export async function postMlflow(url: string, body: unknown, headers?: Record<string, string>) {
  const response = await fetch(url, {
    method: "POST",
    headers: { "Content-Type": "application/json", ...headers },
    body: JSON.stringify(body),
    signal: AbortSignal.timeout(2_000),
    redirect: "error",
    cache: "no-store",
  });
  if (!response.ok) {
    await response.body?.cancel();
    throw new Error(`MLflow retornou HTTP ${response.status}.`);
  }
  return response;
}

const createdRun = z.object({ run: z.object({ info: z.object({ run_id: z.string().min(1) }) }) });

export async function logPilotRun(
  config: NonNullable<ReturnType<typeof mlflowConfig>>,
  runName: string,
  startTime: number,
  params: Record<string, string>,
  metrics: Record<string, number>,
  passed: boolean,
) {
  const endpoint = `${config.origin}/api/2.0/mlflow/runs`;
  const created = await postMlflow(`${endpoint}/create`, {
    experiment_id: config.experimentId,
    start_time: startTime,
    run_name: runName,
  });
  const { run } = createdRun.parse(await created.json());
  const runId = run.info.run_id;
  const endTime = Date.now();
  let logged = false;
  try {
    const batch = await postMlflow(`${endpoint}/log-batch`, {
      run_id: runId,
      params: Object.entries(params).map(([key, value]) => ({ key, value })),
      metrics: Object.entries(metrics).map(([key, value]) => ({ key, value, timestamp: endTime, step: 0 })),
    });
    await batch.body?.cancel();
    logged = true;
  } finally {
    const updated = await postMlflow(`${endpoint}/update`, {
      run_id: runId,
      status: passed && logged ? "FINISHED" : "FAILED",
      end_time: endTime,
    });
    await updated.body?.cancel();
  }
  return runId;
}
