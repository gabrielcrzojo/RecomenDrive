import { randomBytes } from "node:crypto";
import { performance } from "node:perf_hooks";
import { mlflowConfig, postMlflow } from "./mlflow.ts";

type Attributes = Record<string, string | number>;
const attributes = (values: Attributes) => Object.entries(values).map(([key, value]) => ({
  key,
  value: typeof value === "number" ? { intValue: String(value) } : { stringValue: value },
}));
const now = () => String(BigInt(Math.round((performance.timeOrigin + performance.now()) * 1e3)) * 1_000n);

export function recommendationTrace() {
  let config;
  try {
    config = mlflowConfig();
  } catch {
    console.warn("Configuração de rastreamento do MLflow inválida.");
  }
  if (!config) return;

  const { origin, experimentId } = config;
  const traceId = randomBytes(16).toString("hex");
  const rootId = randomBytes(8).toString("hex");
  const startTimeUnixNano = now();

  function span(name: string, spanId: string, start: string, values: Attributes, failed: boolean, parentSpanId?: string) {
    return {
      traceId, spanId, parentSpanId, name,
      kind: parentSpanId ? 1 : 2,
      startTimeUnixNano: start,
      endTimeUnixNano: now(),
      attributes: attributes(values),
      status: { code: failed ? 2 : 1 },
    };
  }

  const stages: ReturnType<typeof span>[] = [];
  let mode = "unknown";

  return {
    startText() {
      mode = "text";
    },
    async stage<T>(name: string, run: () => T | Promise<T>, describe: (result: T) => Attributes, values: Attributes = {}) {
      if (name === "groq.interpret" || name === "rules.interpret") mode = "text";
      if (mode === "unknown") mode = "manual";
      const start = now();
      const id = randomBytes(8).toString("hex");
      try {
        const result = await run();
        const outcome = describe(result);
        stages.push(span(name, id, start, { ...values, ...outcome }, outcome["recommendation.status"] === "error", rootId));
        return result;
      } catch (error) {
        stages.push(span(name, id, start, { ...values, "recommendation.status": "error" }, true, rootId));
        throw error;
      }
    },
    finish(http: number, outcome: Attributes) {
      const root = span("POST /api/v1/recommendations", rootId, startTimeUnixNano, {
        ...outcome,
        "http.response.status_code": http,
        "recommendation.mode": mode,
      }, http >= 400);
      return async () => {
        try {
          const response = await postMlflow(`${origin}/v1/traces`, {
            resourceSpans: [{
              resource: { attributes: attributes({ "service.name": "recomendrive" }) },
              scopeSpans: [{ scope: { name: "recomendrive.recommendations" }, spans: [root, ...stages] }],
            }],
          }, { "x-mlflow-experiment-id": experimentId });
          await response.body?.cancel();
        } catch {
          console.warn("Não foi possível exportar o trace da recomendação ao MLflow.");
        }
      };
    },
  };
}
