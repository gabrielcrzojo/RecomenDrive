import { interpretation, type Interpreter } from "./contract.ts";

const clarify = (code: string, text: string) => ({
  status: "clarification", filters: {}, question: { code, text },
});

export const examples = {
  "Automático até R$ 130 mil e porta-malas grande": {
    status: "interpreted",
    filters: { maxPriceCents: 13_000_000, transmission: "automatic", priorities: ["luggage_space"] },
  },
  "Até R$ 1.500 por mês": clarify("monthly_budget", "Qual é o preço total máximo do veículo?"),
  "Preciso que seja manual e automático": clarify("conflicting_requirements", "Qual dos dois câmbios você exige?"),
  "Preciso de pelo menos 400 L de porta-malas": clarify("unsupported_requirement", "Podemos priorizar porta-malas maior sem exigir 400 L?"),
  "Viajo com crianças": clarify("unrecognized_query", "Qual modelo, orçamento ou característica você procura? Reformule a descrição ou use os filtros manuais."),
  "Simular limite": { status: "error", code: "rate_limited" },
  "Simular indisponibilidade": { status: "error", code: "ai_unavailable" },
} as const;

export const mockInterpreter: Interpreter = async query => {
  const normalized = query.toLocaleLowerCase("pt-BR");
  const example = Object.entries(examples).find(([text]) => text.toLocaleLowerCase("pt-BR") === normalized);
  return interpretation.parse(example?.[1] ?? { status: "error", code: "ai_unavailable" });
};
