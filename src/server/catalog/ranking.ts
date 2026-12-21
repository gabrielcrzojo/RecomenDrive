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
export type CityMeasurement = Fact & { value: number; fuel: string; unit: string; protocol: string };
export type Candidate = {
  result: Result;
  facts: Record<string, Fact | undefined>;
  city: CityMeasurement[];
};

const criteria = {
  luggage_space: ["trunk", "Porta-malas", false],
  cargo_capacity: ["payload", "Carga útil", false],
  urban_size: ["length", "Comprimento", true],
  lower_price: ["price", "Preço de tabela", true],
  city_efficiency: ["consumption", "Consumo urbano", false],
} as const;
const scorePrecision = 1e12;

function compareKeys(a: string, b: string) {
  if (a === b) return 0;
  return a < b ? -1 : 1;
}

function protocolKey(measure: CityMeasurement) {
  return measure.protocol.normalize("NFC").toLowerCase().normalize("NFC");
}

function compareGroups(a: CityMeasurement, b: CityMeasurement) {
  return compareKeys(a.fuel, b.fuel) || compareKeys(a.unit, b.unit) || compareKeys(protocolKey(a), protocolKey(b));
}

function cityGroups(candidates: Candidate[]) {
  const groups = new Map<string, { measure: CityMeasurement; versions: Set<string> }>();
  for (const { city, result } of candidates) {
    for (const measure of city) {
      const key = JSON.stringify([measure.fuel, measure.unit, protocolKey(measure)]);
      const group = groups.get(key);
      if (group) {
        group.versions.add(result.versionId);
        if (measure.protocol < group.measure.protocol) group.measure = measure;
      } else {
        groups.set(key, { measure, versions: new Set([result.versionId]) });
      }
    }
  }
  return [...groups.values()].sort((a, b) => b.versions.size - a.versions.size || compareGroups(a.measure, b.measure));
}

function describeGroup(measure: CityMeasurement) {
  return `${measure.fuel}, cidade, ${measure.unit}, ${measure.protocol}`;
}

export function rankCandidates(candidates: Candidate[], priorities: Priority[] = []) {
  const ranked = candidates.map(candidate => ({
    ...candidate, result: { ...candidate.result, reasons: [...candidate.result.reasons] }, score: 0,
  }));
  const comparisonNotes: string[] = [];
  for (const [position, priority] of priorities.entries()) {
    const [field, label, smaller] = criteria[priority];
    const groups = priority === "city_efficiency" ? cityGroups(candidates) : [];
    const group = groups[0]?.measure;
    const facts = ranked.map(c => priority === "city_efficiency"
      ? group && c.city.find(measure => compareGroups(measure, group) === 0) : c.facts[field]);
    if (groups.length > 1) {
      comparisonNotes.push(`Grupos de consumo urbano observados: ${groups.map(g => describeGroup(g.measure)).join("; ")}.`);
    }
    if (group) {
      const comparable = groups[0].versions.size >= 2;
      for (const item of ranked) {
        for (const measure of item.city.toSorted(compareGroups)) {
          if (comparable && compareGroups(measure, group) === 0) continue;
          item.result.reasons.push({ code: "catalog_fact", source: measure.source,
            text: `Consumo urbano fora da comparação: ${measure.value} ${measure.unit} (${measure.fuel}, cidade, ${measure.protocol}).` });
        }
      }
    }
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
  ranked.sort((a, b) => Math.round(b.score * scorePrecision) - Math.round(a.score * scorePrecision)
    || a.result.price.amountCents - b.result.price.amountCents
    || compareKeys(a.result.versionId, b.result.versionId));
  return { results: ranked.slice(0, 3).map(item => item.result), comparisonNotes };
}
