import { sql } from "drizzle-orm";
import type { NodePgDatabase } from "drizzle-orm/node-postgres";
import { automaticSingleSpeedPowertrains, automaticTypes, type Filters } from "../../recommendations/contract.ts";
import type { SearchCatalog } from "../../recommendations/evaluate.ts";
import { formatPriceReference } from "../../recommendations/price-reference.ts";
import { type Candidate, type CityMeasurement, type Fact, rankCandidates } from "./ranking.ts";
import { nationalPrices } from "./prices.ts";
import { matchVehicle, readVehicles, type VehicleSnapshot } from "./vehicles.ts";

const required = ["make", "model", "generation", "model_year", "engine", "transmission", "trim",
  "availability", "body_style", "transmission_type", "propulsion", "energy_carrier", "seats", "price"];

function transmissionCondition(value: NonNullable<Filters["transmission"]>) {
  if (value === "automatic") {
    return sql`facts->'transmission_type'->>'value' IN (${sql.join(automaticTypes.map(type => sql`${type}`), sql`, `)})
      AND (facts->'transmission_type'->>'value' <> 'single_speed' OR facts->'propulsion'->>'value' IN
        (${sql.join(automaticSingleSpeedPowertrains.map(type => sql`${type}`), sql`, `)}))`;
  }
  return sql`facts->'transmission_type'->>'value' = ${value}`;
}

function requirements(f: Filters) {
  // SQL NULL preserves an undecided requirement unless another one is demonstrably false.
  const conditions = [sql`facts->'availability'->>'value' = 'available'`];
  if (f.bodyBudgets?.length) {
    const alternatives = f.bodyBudgets.map(({ bodyType, maxPriceCents, transmission }) => {
      const gearbox = transmission ? sql` AND (${transmissionCondition(transmission)})` : sql``;
      return sql`(facts->'body_style'->>'value' = ${bodyType} AND (facts->'price'->>'value')::integer <= ${maxPriceCents}${gearbox})`;
    });
    conditions.push(sql`(${sql.join(alternatives, sql` OR `)})`);
  }
  if (f.minSeats !== undefined) conditions.push(sql`(facts->'seats'->>'value')::numeric >= ${f.minSeats}`);
  if (f.minPayloadKg !== undefined) conditions.push(sql`(facts->'payload'->>'value')::numeric >= ${f.minPayloadKg}
    AND facts->'payload'->>'state' = 'known'`);
  if (f.requiresIsofix) conditions.push(sql`facts->'isofix'->>'state' = 'known' AND facts->'isofix'->>'value' = 'true'`);
  if (f.bodyType) conditions.push(sql`facts->'body_style'->>'value' = ${f.bodyType}`);
  if (f.powertrain) conditions.push(sql`facts->'propulsion'->>'value' = ${f.powertrain}`);
  if (f.transmission) conditions.push(transmissionCondition(f.transmission));
  for (const value of f.excludedTransmissions ?? []) conditions.push(sql`NOT (${transmissionCondition(value)})`);
  if (f.excludedBodyTypes?.length) conditions.push(sql`facts->'body_style'->>'value' NOT IN (${sql.join(
    f.excludedBodyTypes.map(value => sql`${value}`), sql`, `,
  )})`);
  if (f.excludedPowertrains?.length) conditions.push(sql`facts->'propulsion'->>'value' NOT IN (${sql.join(
    f.excludedPowertrains.map(value => sql`${value}`), sql`, `,
  )})`);
  if (f.excludeIsofix) conditions.push(sql`CASE facts->'isofix'->>'state' WHEN 'absent' THEN TRUE WHEN 'known' THEN FALSE END`);
  return sql.join(conditions, sql` AND `);
}

type PriceFact = Fact & { value: number; date: string };
type Row = Record<string, unknown> & {
  id: string; name: string; model_year: number; confirmed: boolean;
  above_budget: boolean;
  facts: Record<string, Fact> & { price: PriceFact }; city: CityMeasurement[];
};

function nationalPrice(price: PriceFact) {
  return { amountCents: price.value, referenceDate: price.date, region: "BR" as const, source: price.source };
}

function candidate(row: Row, f: Filters): Candidate {
  const price = row.facts.price;
  const bodyBudget = f.bodyBudgets?.find(option => option.bodyType === row.facts.body_style.value);
  const priceReference = formatPriceReference(price.date, price.source.id);
  const reasons: Candidate["result"]["reasons"] = [{
    code: f.maxPriceCents !== undefined || bodyBudget ? "requirement_met" : "catalog_fact",
    text: `Preço de tabela nacional de ${price.value} centavos em ${priceReference.dateTime}.` +
      (bodyBudget ? ` Teto para esta carroceria: ${bodyBudget.maxPriceCents} centavos.` : ""),
    source: price.source,
  }];
  const requested = [
    [Boolean(f.vehicle), "model", "Modelo"],
    [Boolean(f.transmission || bodyBudget?.transmission || f.excludedTransmissions?.length), "transmission_type", "Tipo de câmbio"],
    [Boolean(f.bodyType || bodyBudget || f.excludedBodyTypes?.length), "body_style", "Carroceria"],
    [Boolean(f.powertrain || f.excludedPowertrains?.length), "propulsion", "Propulsão"], [f.minSeats, "seats", "Lugares"],
    [f.minPayloadKg, "payload", "Carga útil (kg)"], [f.requiresIsofix, "isofix", "ISOFIX de série"],
  ] as const;
  for (const [filter, field, label] of requested) {
    if (filter === undefined || filter === false) continue;
    const fact = row.facts[field];
    reasons.push({ code: "requirement_met", text: `${label}: ${field === "isofix" ? "sim" : fact.value}.`, source: fact.source });
  }
  if (f.excludeIsofix) reasons.push({
    code: "requirement_met", text: "ISOFIX: ausente.", source: row.facts.isofix.source,
  });
  return { facts: row.facts, city: row.city, result: { versionId: row.id, name: row.name, modelYear: row.model_year,
    price: nationalPrice(price), reasons } };
}

export function catalogSearch(db: Pick<NodePgDatabase, "execute">, snapshot?: VehicleSnapshot): SearchCatalog {
  return async (filters, signal) => {
    signal?.throwIfAborted();
    const names = filters.vehicle ? snapshot ?? await readVehicles(db, signal) : undefined;
    const revision = names?.revision ?? (await db.execute<{ revision_id: string }>(
      sql`SELECT revision_id FROM catalog_publication WHERE singleton`)).rows[0]?.revision_id;
    signal?.throwIfAborted();
    if (!revision) throw new Error("Catálogo sem revisão publicada");
    let identity = sql``;
    if (filters.vehicle && names) {
      const match = matchVehicle(filters.vehicle, names.vehicles);
      if (!match || match.rest || "ambiguous" in match) return {
        status: "empty", filters, revision, results: [], coverage: { code: "no_eligible", unverifiedVersions: 0 },
        emptyReason: { code: match && "ambiguous" in match && !match.rest ? "ambiguous_vehicle" : "vehicle_not_found" },
      };
      identity = match.versionId ? sql`AND v.id = ${match.versionId}` : sql`AND v.model_id = ${match.modelId}`;
    }
    const withinBudget = filters.maxPriceCents === undefined ? sql`TRUE`
      : sql`(facts->'price'->>'value')::integer <= ${filters.maxPriceCents}`;
    const { rows } = await db.execute<Row>(sql`
      WITH national_prices AS (${nationalPrices(sql`${revision}`)}), evidence AS (
        SELECT e.version_id, e.field, e.cycle, e.value_state,
          jsonb_build_object('state', e.value_state, 'value', coalesce(to_jsonb(e.amount_cents), e.normalized_value),
            'date', e.reference_date, 'source', jsonb_build_object('id', s.id, 'url', s.url),
            'unit', e.normalized_unit, 'fuel', e.fuel, 'protocol', e.protocol) AS fact
        FROM catalog_evidence e JOIN catalog_sources s ON (s.revision_id,s.id) = (e.revision_id,e.source_id)
        WHERE e.revision_id = ${revision} AND e.selected AND e.review_status = 'verified'
          AND (e.field <> 'price' OR e.id IN (SELECT id FROM national_prices))
      ), summaries AS (
        SELECT version_id, jsonb_object_agg(field,fact) FILTER (WHERE field NOT IN ('range','consumption')) AS facts,
          jsonb_agg(fact) FILTER (WHERE field = 'consumption' AND cycle = 'city' AND value_state = 'known') AS city,
          count(*) FILTER (WHERE value_state = 'known' AND field IN (${sql.join(required.map(k => sql`${k}`), sql`, `)})) = ${required.length} AS complete
        FROM evidence GROUP BY version_id
      ), matches AS (
        SELECT v.id, v.model_year, concat_ws(' ',m.make,m.name,v.trim,v.engine,v.transmission) AS name,
          facts, coalesce(city,'[]'::jsonb) AS city, complete, (${requirements(filters)}) AS meets,
          (${withinBudget}) AS within_budget
        FROM catalog_versions v JOIN catalog_models m ON (m.revision_id,m.id) = (v.revision_id,v.model_id)
        LEFT JOIN summaries ON version_id = v.id WHERE v.revision_id = ${revision} AND v.active ${identity}
      )
      SELECT *, complete AND meets AND within_budget AS confirmed,
        (within_budget IS FALSE) AS above_budget
      FROM matches WHERE meets IS NOT FALSE AND
        (within_budget IS NOT FALSE OR (${Boolean(filters.vehicle)} AND complete AND meets))`);
    signal?.throwIfAborted();
    const confirmed = rows.filter(r => r.confirmed);
    const unverifiedVersions = rows.filter(r => !r.confirmed && !r.above_budget).length;
    if (!confirmed.length) {
      if (unverifiedVersions) return { status: "empty", filters, revision, results: [],
        coverage: { code: "insufficient_coverage", unverifiedVersions } };
      // Acima do teto, só entram na explicação versões confirmadas pelos demais critérios.
      const lowest = rows.sort((a, b) => a.facts.price.value - b.facts.price.value || a.id.localeCompare(b.id))[0];
      return { status: "empty", filters, revision, results: [], coverage: { code: "no_eligible", unverifiedVersions: 0 },
        ...(lowest && { emptyReason: { code: "above_budget", minimumPrice: nationalPrice(lowest.facts.price) } }) };
    }
    const { results, comparisonNotes } = rankCandidates(confirmed.map(r => candidate(r, filters)), filters.priorities);
    return { status: "ok", filters, revision, results, ...(comparisonNotes.length ? { comparisonNotes } : {}),
      coverage: unverifiedVersions ? { code: "partial_coverage", unverifiedVersions } : { code: "complete", unverifiedVersions: 0 } };
  };
}
