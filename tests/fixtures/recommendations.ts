import type { Filters, RecommendationResponse } from "../../src/recommendations/contract.ts";

const source = {
  id: "vw-tera-tabela-lancamento-2025",
  url: "https://www.autodata.com.br/revistas/flipbook/422-2025-06/files/assets/common/downloads/422-2025-06.pdf#page=45",
};
const tera = {
  versionId: "vw-tera-g1-2026-170-tsi-a6-comfort", name: "Volkswagen Tera Comfort 170 TSI automático",
  modelYear: 2026, price: { amountCents: 12699000, region: "BR" as const, referenceDate: "2025-05-26", source },
};
const criteria: Filters = { maxPriceCents: 13_000_000, transmission: "automatic", priorities: ["luggage_space"] };
const reasons = [
  { code: "requirement_met" as const, text: "Preço de tabela de R$ 126.990 dentro do teto de R$ 130 mil.", source },
  { code: "priority_match" as const, text: "Porta-malas de 350 L (VDA).", source: {
    id: "vw-tera-ficha-lancamento-170-tsi-a6",
    url: "https://carroscomcamanzi.com.br/wp-content/uploads/2025/05/Ficha-Tecnica-VW-Tera-1.0-170-TSI-AT.pdf",
  } },
];
const complete = {
  status: "ok" as const, revision: "rd-04-amostra-br-2", filters: criteria,
  results: [{ ...tera, reasons }], coverage: { code: "complete" as const, unverifiedVersions: 0 as const },
};

function clarification(query: string, code: "monthly_budget" | "conflicting_requirements" | "unsupported_requirement", text: string) {
  return { input: { mode: "text", query }, expected: {
    http: 200, body: { status: "clarification", filters: {}, question: { code, text } },
  } } as const;
}

// As respostas de catálogo são controladas. Cada linha pode ser reproduzida sem banco ou provedor.
export const fixtures = [
  { input: { mode: "text", query: "Automático até R$ 130 mil e porta-malas grande" }, expected: { http: 200, body: complete } },
  { input: { mode: "manual", filters: criteria }, expected: { http: 200, body: complete } },
  { input: { mode: "text", query: "Viajo com crianças" }, expected: { http: 200, body: {
    ...complete, filters: {}, results: [{ ...tera, reasons: [{ code: "catalog_fact", text: "Preço de tabela de R$ 126.990.", source }] }],
  } } },
  clarification("Até R$ 1.500 por mês", "monthly_budget", "Qual é o preço total máximo do veículo?"),
  clarification("Preciso que seja manual e automático", "conflicting_requirements", "Qual dos dois câmbios você exige?"),
  clarification("preciso de pelo menos 400 L de porta-malas", "unsupported_requirement", "Podemos priorizar porta-malas maior sem exigir 400 L?"),
  { input: { mode: "manual", filters: criteria }, expected: { http: 200, body: {
    ...complete, revision: "simulada-preco-uf", coverage: { code: "partial_coverage", unverifiedVersions: 1 },
  } } },
  { input: { mode: "manual", filters: { minPayloadKg: 800 } }, expected: { http: 200, body: {
    status: "empty", filters: { minPayloadKg: 800 }, revision: "rd-04-amostra-br-2", results: [],
    coverage: { code: "insufficient_coverage", unverifiedVersions: 2 },
  } } },
  { input: { mode: "manual", filters: { minPayloadKg: 800 } }, expected: { http: 200, body: {
    status: "empty", filters: { minPayloadKg: 800 }, revision: "simulada-carga-conhecida", results: [],
    coverage: { code: "no_eligible", unverifiedVersions: 0 },
  } } },
  { input: { mode: "text", query: " " }, expected: { http: 400, body: { status: "error", code: "invalid_request" } } },
  { input: { mode: "text", query: "Simular limite" }, expected: { http: 429, body: { status: "error", code: "rate_limited" } } },
  { input: { mode: "text", query: "Simular indisponibilidade" }, expected: { http: 503, body: { status: "error", code: "ai_unavailable" } } },
  { input: { mode: "manual", filters: {} }, expected: { http: 503, body: { status: "error", code: "catalog_unavailable" } } },
] satisfies { input: unknown; expected: RecommendationResponse }[];
