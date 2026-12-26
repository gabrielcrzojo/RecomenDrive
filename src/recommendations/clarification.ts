import type { z } from "zod";
import { conflictingFilterKeys, type Filters, type questionCode } from "./contract.ts";

const questions = {
  monthly_budget: "Qual é o preço total máximo do veículo?",
  conflicting_requirements: "Qual dos requisitos conflitantes você deseja manter?",
  unsupported_requirement: "Podemos seguir sem o requisito que o catálogo não consegue verificar?",
  unrecognized_query: "Qual modelo, orçamento ou característica você procura? Reformule a descrição ou use os filtros manuais.",
  ambiguous_vehicle: "Qual marca, modelo ou versão você procura? Especifique o nome ou ajuste os filtros manuais.",
};

export function clarification(code: z.infer<typeof questionCode>) {
  return { code, text: questions[code] };
}

export function hasCriterion(filters: Filters) {
  return Object.values(filters).some(value => Array.isArray(value) ? value.length > 0 : value !== undefined && value !== false);
}

export function resolveInterpretation(filters: Filters, code?: z.infer<typeof questionCode>) {
  const conflicts = conflictingFilterKeys(filters);
  if (conflicts.length) {
    const independent = { ...filters };
    for (const key of conflicts) delete independent[key];
    if (filters.bodyBudgets && conflicts.includes("bodyBudgets") &&
      !conflicts.includes("bodyType") && !conflicts.includes("excludedBodyTypes")) {
      // Um conflito de câmbio não invalida as carrocerias nem os tetos.
      independent.bodyBudgets = filters.bodyBudgets.map(({ bodyType, maxPriceCents }) => ({ bodyType, maxPriceCents }));
    }
    return { status: "clarification", filters: independent, question: clarification("conflicting_requirements") } as const;
  }
  if (!code && !hasCriterion(filters)) code = "unrecognized_query";
  return code
    ? { status: "clarification", filters, question: clarification(code) } as const
    : { status: "interpreted", filters } as const;
}
