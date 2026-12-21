// Referência de aceite para a consulta SQL da RD-07, sobre evidências selecionadas e verificadas.
import { categoricalFacts } from "../server/catalog/domain.ts";
import { automaticSingleSpeedPowertrains, automaticTypes, type Filters } from "./contract.ts";

type Facts = {
  active: boolean;
  availability: typeof categoricalFacts.availability[number] | null;
  completeRequiredFields: boolean;
  nationalListPriceCents: number | null;
  transmission: typeof categoricalFacts.transmission_type[number] | null;
  powertrain: typeof categoricalFacts.propulsion[number] | null;
};

// Classifica apenas o recorte das decisões do mantenedor. A consulta também aplica os demais filtros.
export function classifyCandidate(facts: Facts, filters: Pick<Filters, "maxPriceCents" | "transmission">) {
  if (!facts.active || (facts.availability !== null && facts.availability !== "available")) return "excluded";
  if (filters.maxPriceCents !== undefined && facts.nationalListPriceCents !== null
    && facts.nationalListPriceCents > filters.maxPriceCents) return "excluded";
  if (filters.transmission && facts.transmission) {
    if (filters.transmission === "automatic") {
      if (!automaticTypes.some(type => type === facts.transmission)) return "excluded";
      if (facts.transmission === "single_speed" && facts.powertrain !== null
        && !automaticSingleSpeedPowertrains.some(type => type === facts.powertrain)) return "excluded";
    } else if (facts.transmission !== filters.transmission) return "excluded";
  }
  if (!facts.completeRequiredFields || facts.nationalListPriceCents === null || facts.availability === null
    || facts.transmission === null || facts.powertrain === null) return "unverified";
  return "confirmed";
}
