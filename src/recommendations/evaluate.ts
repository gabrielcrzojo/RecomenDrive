import { isDeepStrictEqual } from "node:util";
import { clarification, hasCriterion } from "./clarification.ts";
import type { z } from "zod";
import { catalogAnswer, interpretation, parseBody, type Filters, type Interpreter, type RecommendationResponse } from "./contract.ts";

type CatalogAnswer = z.infer<typeof catalogAnswer>;
export type SearchCatalog = (filters: Filters, signal?: AbortSignal) => Promise<CatalogAnswer>;

export async function runStage<T>(run: () => Promise<T>, signal?: AbortSignal): Promise<T> {
  if (!signal) return run();
  signal.throwIfAborted();

  const { promise: interrupted, reject } = Promise.withResolvers<never>();
  const abort = () => reject(signal.reason);
  signal.addEventListener("abort", abort, { once: true });
  try {
    return await Promise.race([interrupted, Promise.resolve().then(() => {
      signal.throwIfAborted();
      return run();
    })]);
  } finally {
    signal.removeEventListener("abort", abort);
  }
}

// A camada HTTP transmite somente body e usa http como status da resposta.
export async function evaluate(
  bytes: Uint8Array, interpret: Interpreter, search: SearchCatalog, signal?: AbortSignal,
): Promise<RecommendationResponse> {
  let input;
  try {
    input = parseBody(bytes);
  } catch {
    return { http: 400, body: { status: "error", code: "invalid_request" } };
  }

  let filters: Filters;
  if (input.mode === "manual") {
    filters = input.filters;
  } else {
    try {
      const query = input.query;
      const answer = interpretation.parse(await runStage(() => interpret(query, signal), signal));
      if (answer.status === "clarification") return { http: 200, body: answer };
      if (answer.status === "error") {
        if (answer.code === "rate_limited") return { http: 429, body: { status: "error", code: answer.code } };
        return { http: 503, body: { status: "error", code: answer.code } };
      }
      filters = answer.filters;
      if (!hasCriterion(filters)) {
        return { http: 200, body: { status: "clarification", filters, question: clarification("unrecognized_query") } };
      }
    } catch {
      return { http: 503, body: { status: "error", code: "ai_unavailable" } };
    }
  }
  try {
    const answer = catalogAnswer.parse(await runStage(() => search(filters, signal), signal));
    if (!isDeepStrictEqual(answer.filters, filters)) throw new Error("Filtros divergentes na resposta do catálogo");
    return { http: 200, body: answer };
  } catch {
    return { http: 503, body: { status: "error", code: "catalog_unavailable" } };
  }
}
