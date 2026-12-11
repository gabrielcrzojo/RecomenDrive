import { catalogAnswer, interpretation, parseBody, type Filters, type Interpreter, type RecommendationResponse } from "./contract.ts";

type Success = Extract<RecommendationResponse, { http: 200 }>["body"];
type CatalogAnswer = Exclude<Success, { status: "clarification" }>;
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
    const answer = await search(filters);
    return { http: 200, body: catalogAnswer.parse({ ...answer, filters }) };
  } catch {
    return { http: 503, body: { status: "error", code: "catalog_unavailable" } };
  }
}
