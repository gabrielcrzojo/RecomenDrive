import assert from "node:assert/strict";
import { test } from "node:test";
import { recommendationTrace } from "../src/server/recommendation-trace.ts";

test("exporta os estágios locais do trace sem enviar os dados do pedido", async t => {
  const oldUri = process.env.MLFLOW_TRACKING_URI;
  const oldExperiment = process.env.MLFLOW_EXPERIMENT_ID;
  t.after(() => {
    if (oldUri === undefined) delete process.env.MLFLOW_TRACKING_URI;
    else process.env.MLFLOW_TRACKING_URI = oldUri;
    if (oldExperiment === undefined) delete process.env.MLFLOW_EXPERIMENT_ID;
    else process.env.MLFLOW_EXPERIMENT_ID = oldExperiment;
  });
  process.env.MLFLOW_TRACKING_URI = "http://127.0.0.1:5000";
  process.env.MLFLOW_EXPERIMENT_ID = "7";

  const transport = t.mock.method(globalThis, "fetch", async () => new Response(null, { status: 200 }));
  const trace = recommendationTrace();
  assert.ok(trace);

  const result = await trace.stage("rules.interpret", () => ({ privateText: "pedido de teste reservado" }),
    () => ({ "recommendation.status": "interpreted" }));
  assert.equal(result.privateText, "pedido de teste reservado");
  await trace.stage("catalog.search", () => [1, 2], matches => ({ "recommendation.result_count": matches.length }));
  const exportTrace = trace.finish(200, { "recommendation.status": "ok" });
  assert.equal(transport.mock.callCount(), 0);

  await exportTrace();
  assert.equal(transport.mock.callCount(), 1);
  const [url, options] = transport.mock.calls[0].arguments;
  assert.equal(url, "http://127.0.0.1:5000/v1/traces");
  assert.equal(new Headers(options?.headers).get("x-mlflow-experiment-id"), "7");
  const body = String(options?.body);
  assert.doesNotMatch(body, /privateText|pedido de teste reservado/);
  const [{ scopeSpans: [{ spans }] }] = JSON.parse(body).resourceSpans;
  const [root, ...stages] = spans;
  assert.deepEqual(stages.map((stage: { name: string }) => stage.name), ["rules.interpret", "catalog.search"]);
  for (const stage of stages) {
    assert.equal(stage.traceId, root.traceId);
    assert.equal(stage.parentSpanId, root.spanId);
  }

  const blocked = recommendationTrace()!;
  blocked.startText();
  await blocked.finish(429, { "recommendation.status": "error", "recommendation.error_code": "rate_limited" })();
  const blockedTrace = JSON.parse(String(transport.mock.calls[1].arguments[1]?.body));
  const [blockedRoot] = blockedTrace.resourceSpans[0].scopeSpans[0].spans;
  assert.deepEqual(blockedRoot.attributes.find((field: { key: string }) => field.key === "recommendation.mode"),
    { key: "recommendation.mode", value: { stringValue: "text" } });
});
