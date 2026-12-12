import type { z } from "zod";
import type { catalogAnswer, Filters } from "../../recommendations/contract.ts";

type Result = Extract<z.infer<typeof catalogAnswer>, { status: "ok" }>["results"][number];
type Priority = NonNullable<Filters["priorities"]>[number];
export type Fact = {
  value: number | string | boolean | null;
  source: Result["price"]["source"];
  unit: string | null;
  protocol: string | null;
  fuel: string | null;
};
export type Candidate = {
  result: Result;
  facts: Record<string, Fact | undefined>;
  city: Fact[];
};

const criteria = {
  luggage_space: ["trunk", "Porta-malas", false],
  cargo_capacity: ["payload", "Carga útil", false],
  urban_size: ["length", "Comprimento", true],
  lower_price: ["price", "Preço de tabela", true],
  city_efficiency: ["consumption", "Consumo urbano", false],
} as const;

function energyKey(fact: Fact) {
  return JSON.stringify([fact.fuel, fact.unit, fact.protocol?.normalize("NFC").toLowerCase()]);
}

function compareKeys(a: string, b: string) {
  if (a === b) return 0;
  return a < b ? -1 : 1;
}
function largestCityGroup(candidates: Candidate[]) {
  const sizes = new Map<string, number>();
  for (const { city } of candidates) {
    for (const key of new Set(city.map(energyKey))) sizes.set(key, (sizes.get(key) ?? 0) + 1);
  }
  return [...sizes.keys()].sort((a, b) => sizes.get(b)! - sizes.get(a)! || compareKeys(a, b))[0];
}

export function rankCandidates(candidates: Candidate[], priorities: Priority[] = []) {
  const ranked = candidates.map(candidate => ({
    ...candidate, result: { ...candidate.result, reasons: [...candidate.result.reasons] }, score: 0,
  }));
  const comparisonNotes: string[] = [];
  for (const [position, priority] of priorities.entries()) {
    const [field, label, smaller] = criteria[priority];
    const group = priority === "city_efficiency" ? largestCityGroup(candidates) : undefined;
    const facts = ranked.map(c => priority === "city_efficiency"
      ? c.city.find(fact => energyKey(fact) === group) : c.facts[field]);
    const values = facts.flatMap(f => typeof f?.value === "number" ? [f.value] : []);
    if (values.length < 2) {
      comparisonNotes.push(`${label}: comparação suspensa por falta de duas medições compatíveis.`);
      continue;
    }
    const min = values.reduce((a, b) => Math.min(a, b));
    const max = values.reduce((a, b) => Math.max(a, b));
    if (min === max) {
      comparisonNotes.push(`${label}: valores comparáveis iguais, sem pontos para o critério.`);
      continue;
    }
    if (values.length < candidates.length) comparisonNotes.push(`${label}: versões sem valor compatível recebem zero.`);
    for (const [index, item] of ranked.entries()) {
      const fact = facts[index];
      if (!fact || typeof fact.value !== "number") continue;
      const lowerIsBetter = priority === "city_efficiency" ? !fact.unit!.startsWith("km/") : smaller;
      const normalized = (lowerIsBetter ? max - fact.value : fact.value - min) / (max - min);
      item.score += normalized * (3 - position);
      const context = group ? ` (${fact.fuel}, cidade, ${fact.protocol})` : "";
      item.result.reasons.push({ code: "priority_match", source: fact.source,
        text: `${label}: ${fact.value} ${fact.unit ?? "centavos"}${context}.` });
    }
  }
  ranked.sort((a, b) => b.score - a.score || a.result.price.amountCents - b.result.price.amountCents
    || compareKeys(a.result.versionId, b.result.versionId));
  return { results: ranked.slice(0, 3).map(item => item.result), comparisonNotes };
}
