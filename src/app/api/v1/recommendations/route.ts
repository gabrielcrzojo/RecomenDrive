import { after } from "next/server";
import { maxBodyBytes } from "../../../../recommendations/contract";
import { evaluate } from "../../../../recommendations/evaluate";
import { catalogVehicles, searchCatalog } from "../../../../server/db";
import { groqEnabled, interpretationEnabled, interpretWithGroq } from "../../../../server/groq";
import { resolveInterpretation } from "../../../../recommendations/clarification";
import { mentionsVehicle, type VehicleSnapshot } from "../../../../server/catalog/vehicles";
import { withTextLimit } from "../../../../server/text-limits";
import { createHybridInterpreter, interpretByRules } from "../../../../server/interpretation-rules";
import { defaultGroqModel } from "../../../../server/groq/interpreter";
import { recommendationTrace } from "../../../../server/recommendation-trace";
import type { Interpreter, RecommendationResponse } from "../../../../recommendations/contract";
import type { SearchCatalog } from "../../../../recommendations/evaluate";

const recommendationTimeoutMs = 4_500;

function outcome(body: RecommendationResponse["body"] | Awaited<ReturnType<Interpreter>>) {
  return {
    "recommendation.status": body.status,
    ...(body.status === "error" && { "recommendation.error_code": body.code }),
    ...("results" in body && {
      "recommendation.result_count": body.results.length,
      "recommendation.catalog_revision": body.revision,
      "recommendation.coverage": body.coverage.code,
    }),
  };
}

async function readBody(request: Request) {
  const contentType = request.headers.get("content-type")?.split(";")[0].trim().toLowerCase();
  if (contentType !== "application/json" || request.headers.get("sec-fetch-site") === "cross-site") return;
  const reader = request.body?.getReader();
  if (!reader) return;
  const body = new Uint8Array(maxBodyBytes);
  let length = 0;
  try {
    while (true) {
      const chunk = await reader.read();
      if (chunk.done) return body.subarray(0, length);
      if (length + chunk.value.length > maxBodyBytes) {
        await reader.cancel();
        return;
      }
      body.set(chunk.value, length);
      length += chunk.value.length;
    }
  } finally {
    reader.releaseLock();
  }
}

export async function POST(request: Request) {
  const trace = recommendationTrace();
  const bytes = await readBody(request).catch(() => undefined);
  if (!bytes) {
    const body = { status: "error", code: "invalid_request" } as const;
    if (trace) after(trace.finish(400, outcome(body)));
    return Response.json(body, { status: 400, headers: { "Cache-Control": "no-store" } });
  }

  const groq: Interpreter = trace
    ? (query, signal) => trace.stage("groq.interpret", () => interpretWithGroq(query, signal), outcome, {
        "gen_ai.provider.name": "groq",
        "gen_ai.request.model": process.env.GROQ_MODEL?.trim() || defaultGroqModel,
      })
    : interpretWithGroq;
  let snapshot: VehicleSnapshot | undefined;
  const direct = process.env.AI_INTERPRETER === "groq";
  const resolve = async (query: string, signal?: AbortSignal) => {
    const local = interpretByRules(query);
    if (local) return direct ? undefined : local;
    try {
      snapshot = await catalogVehicles(signal);
      const result = interpretByRules(query, snapshot.vehicles);
      if (result?.filters.vehicle || (result?.status === "clarification" && result.question.code === "ambiguous_vehicle")) return result;
      if (mentionsVehicle(query, snapshot.vehicles)) {
        return result?.status === "clarification" ? result : resolveInterpretation({}, "unrecognized_query");
      }
      return direct ? undefined : result;
    } catch {
      return { status: "error", code: "catalog_unavailable" } as const;
    }
  };
  const external = groqEnabled() ? withTextLimit("global", request, groq) : async () => resolveInterpretation({});
  const hybrid = createHybridInterpreter(external, trace
    ? (query, signal) => trace.stage("rules.interpret", () => resolve(query, signal), result =>
        result ? outcome(result) : { "recommendation.status": "fallback" })
    : resolve);
  const text: Interpreter = interpretationEnabled() ? withTextLimit("client", request, hybrid) : groq;
  const interpret: Interpreter = (query, signal) => {
    trace?.startText();
    return text(query, signal);
  };
  const search: SearchCatalog = (filters, signal) => trace
    ? trace.stage("catalog.search", () => searchCatalog(filters, signal, snapshot), outcome)
    : searchCatalog(filters, signal, snapshot);
  const signal = AbortSignal.any([request.signal, AbortSignal.timeout(recommendationTimeoutMs)]);
  const { http, body } = await evaluate(bytes, interpret, search, signal);
  if (trace) after(trace.finish(http, outcome(body)));
  return Response.json(body, { status: http, headers: { "Cache-Control": "no-store" } });
}
