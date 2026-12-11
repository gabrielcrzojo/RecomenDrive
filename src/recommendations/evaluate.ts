import { isDeepStrictEqual } from "node:util";
import type { z } from "zod";
import { catalogAnswer, interpretation, parseBody, type Filters, type Interpreter, type RecommendationResponse } from "./contract.ts";

type CatalogAnswer = z.infer<typeof catalogAnswer>;
export type SearchCatalog = (filters: Filters) => Promise<CatalogAnswer>;

// A camada HTTP transmite somente body e usa http como status da resposta.
export async function evaluate(bytes: Uint8Array, interpret: Interpreter, search: SearchCatalog): Promise<RecommendationResponse> {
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
      const answer = interpretation.parse(await interpret(input.query));
      if (answer.status === "clarification") return { http: 200, body: answer };
      if (answer.status === "error") {
        if (answer.code === "rate_limited") return { http: 429, body: { status: "error", code: answer.code } };
        return { http: 503, body: { status: "error", code: answer.code } };
      }
      filters = answer.filters;
    } catch {
      return { http: 503, body: { status: "error", code: "ai_unavailable" } };
    }
  }
  try {
    const answer = catalogAnswer.parse(await search(filters));
    if (!isDeepStrictEqual(answer.filters, filters)) throw new Error("Filtros divergentes na resposta do catálogo");
    return { http: 200, body: answer };
  } catch {
    return { http: 503, body: { status: "error", code: "catalog_unavailable" } };
  }
}
