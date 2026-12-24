import assert from "node:assert/strict";
import { test } from "node:test";
import { assessManualQuery } from "../scripts/pilot-report.ts";
import type { RecommendationResponse } from "../src/recommendations/contract.ts";
import { evaluate } from "../src/recommendations/evaluate.ts";
import { mockInterpreter } from "../src/recommendations/mock.ts";

const label = { revision: "rd-04-amostra-br-2", ids: [], coverage: "no_eligible", eligible: [] };
const request = Buffer.from(JSON.stringify({ mode: "manual", filters: { maxPriceCents: 29 } }));

test("falha operacional do catálogo fica separada de divergência de consulta", async () => {
  const { body } = await evaluate(request, mockInterpreter, async () => { throw new Error("Indisponível"); });
  const result = assessManualQuery(label, body);
  assert.equal(result.operationalError, "catalog_unavailable");
  assert.equal(result.result, null);
  assert.deepEqual(result.observed, { status: "error", code: "catalog_unavailable" });
});

test("consulta válida compara a revisão e a cobertura com o rótulo", () => {
  const body: RecommendationResponse["body"] = {
    status: "empty", revision: label.revision, filters: { maxPriceCents: 29 }, results: [],
    coverage: { code: "no_eligible", unverifiedVersions: 0 },
  };
  assert.equal(assessManualQuery(label, body).result, "confere");
  const mismatch = assessManualQuery(label, { ...body, revision: "outra-revisao" });
  assert.equal(mismatch.result, "divergente");
  assert.equal(mismatch.operationalError, null);
});
