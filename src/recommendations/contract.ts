import { z } from "zod";
import { categoricalFacts, idPattern, maxModelYear, maxPriceCents, minModelYear } from "../server/catalog/domain.ts";
import { catalogUrl, isWellFormedUnicode } from "../server/catalog/text.ts";

export const endpoint = "/api/v1/recommendations";
export const maxBodyBytes = 4096;
export const automaticTypes = ["automatic", "cvt", "dual_clutch", "single_speed"] as const;
export const automaticSingleSpeedPowertrains = ["battery_electric", "fuel_cell"] as const;
export const priority = z.enum(["luggage_space", "cargo_capacity", "city_efficiency", "urban_size", "lower_price"]);
export const exclusionFields = ["excludedTransmissions", "excludedBodyTypes", "excludedPowertrains"] as const;
const exclusionList = <T extends readonly [string, ...string[]]>(values: T) =>
  z.array(z.enum(values)).min(1).max(values.length)
    .refine(items => new Set(items).size === items.length).optional();

const priceCeiling = z.int().min(0).max(maxPriceCents);
const bodyType = z.enum(categoricalFacts.body_style);
const transmission = z.enum(categoricalFacts.transmission_type);
const bodyBudgets = z.array(z.strictObject({ bodyType, maxPriceCents: priceCeiling, transmission: transmission.optional() }))
  .min(1).max(categoricalFacts.body_style.length)
  .refine(values => new Set(values.map(value => value.bodyType)).size === values.length,
    "Use apenas um teto para cada carroceria.");

const filterFields = z.strictObject({
  vehicle: z.string().trim().min(1).max(362).refine(value => isWellFormedUnicode(value) && !value.includes("\0")).optional(),
  maxPriceCents: priceCeiling.optional(),
  bodyBudgets: bodyBudgets.optional(),
  transmission: transmission.optional(),
  bodyType: bodyType.optional(),
  powertrain: z.enum(categoricalFacts.propulsion).optional(),
  minSeats: z.int().positive().optional(),
  minPayloadKg: z.number().nonnegative().optional(),
  requiresIsofix: z.boolean().optional(),
  excludedTransmissions: exclusionList(categoricalFacts.transmission_type),
  excludedBodyTypes: exclusionList(categoricalFacts.body_style),
  excludedPowertrains: exclusionList(categoricalFacts.propulsion),
  excludeIsofix: z.boolean().optional(),
  priorities: z.array(priority).max(3).refine(values => new Set(values).size === values.length).optional(),
});

export type Filters = z.infer<typeof filterFields>;

export function matchesTransmission(
  wanted: NonNullable<Filters["transmission"]>,
  actual: NonNullable<Filters["transmission"]>,
  powertrain: NonNullable<Filters["powertrain"]>,
) {
  if (wanted !== "automatic") return wanted === actual;
  return automaticTypes.some(type => type === actual) &&
    (actual !== "single_speed" || automaticSingleSpeedPowertrains.some(type => type === powertrain));
}

function canMatchTransmission(
  f: Filters,
  local: Filters["transmission"],
  powertrains: readonly NonNullable<Filters["powertrain"]>[],
) {
  if (!local && !f.excludedTransmissions) return true;
  return categoricalFacts.transmission_type.some(actual =>
    // Marcha única também depende da propulsão.
    powertrains.some(powertrain =>
      (!f.transmission || matchesTransmission(f.transmission, actual, powertrain)) &&
      (!local || matchesTransmission(local, actual, powertrain)) &&
      !f.excludedTransmissions?.some(excluded => matchesTransmission(excluded, actual, powertrain)),
    ));
}

export function conflictingFilterKeys(f: Filters): (keyof Filters)[] {
  const conflicts: (keyof Filters)[] = [];
  if (f.requiresIsofix && f.excludeIsofix) conflicts.push("requiresIsofix", "excludeIsofix");
  const powertrains = categoricalFacts.propulsion.filter(powertrain =>
    (!f.powertrain || f.powertrain === powertrain) && !f.excludedPowertrains?.includes(powertrain));
  const allowsBody = (bodyType: NonNullable<Filters["bodyType"]>) =>
    (!f.bodyType || f.bodyType === bodyType) && !f.excludedBodyTypes?.includes(bodyType);
  const alternatives = f.bodyBudgets?.filter(option => allowsBody(option.bodyType));
  if (alternatives ? !alternatives.length : !categoricalFacts.body_style.some(allowsBody)) {
    if (alternatives) conflicts.push("bodyBudgets");
    conflicts.push("bodyType", "excludedBodyTypes");
  }

  const localTransmissions = alternatives?.length ? alternatives.map(option => option.transmission) : [undefined];
  const applicablePowertrains = powertrains.length ? powertrains : categoricalFacts.propulsion;
  if (!localTransmissions.some(local => canMatchTransmission(f, local, applicablePowertrains))) {
    conflicts.push("transmission", "excludedTransmissions");
    if (alternatives && canMatchTransmission(f, undefined, applicablePowertrains)) conflicts.push("bodyBudgets");
    if (localTransmissions.some(local => canMatchTransmission(f, local, categoricalFacts.propulsion))) {
      if (f.powertrain) conflicts.push("powertrain");
      if (f.excludedPowertrains?.length) conflicts.push("excludedPowertrains");
    }
  }
  if (f.excludedPowertrains && !(f.powertrain ? [f.powertrain] : categoricalFacts.propulsion)
    .some(value => !f.excludedPowertrains?.includes(value))) conflicts.push("powertrain", "excludedPowertrains");
  return conflicts;
}

export const filters = filterFields.refine(f => !conflictingFilterKeys(f).length, "Os filtros são incompatíveis entre si.");

export const textQuery = z.string().trim().refine(text => {
  const length = Array.from(text).length;
  return length >= 1 && length <= 500 && isWellFormedUnicode(text);
});

export const request = z.discriminatedUnion("mode", [
  z.strictObject({ mode: z.literal("text"), query: textQuery }),
  z.strictObject({ mode: z.literal("manual"), filters }),
]);

export function parseBody(bytes: Uint8Array) {
  if (bytes.byteLength > maxBodyBytes) throw new RangeError("Corpo acima de 4096 bytes");
  return request.parse(JSON.parse(new TextDecoder("utf-8", { fatal: true }).decode(bytes)));
}

export const questionCode = z.enum(["monthly_budget", "conflicting_requirements", "unsupported_requirement",
  "unrecognized_query", "ambiguous_vehicle"]);
const question = z.strictObject({ code: questionCode, text: z.string().trim().min(1) });
const clarified = z.strictObject({ status: z.literal("clarification"), filters, question });
const failure = <T extends string>(code: z.ZodType<T>) => z.strictObject({ status: z.literal("error"), code });
const limited = failure(z.literal("rate_limited"));
const unavailable = failure(z.enum(["ai_unavailable", "catalog_unavailable"]));
export const interpretation = z.union([
  z.strictObject({ status: z.literal("interpreted"), filters }),
  clarified, limited, unavailable,
]);
export type Interpreter = (query: string, signal?: AbortSignal) => Promise<z.infer<typeof interpretation>>;
export type RecommendationRequest = z.infer<typeof request>;

const source = z.strictObject({ id: z.string().regex(new RegExp(idPattern)), url: catalogUrl });
export const resultPrice = z.strictObject({
  amountCents: z.int().min(0).max(maxPriceCents), referenceDate: z.iso.date(),
  region: z.literal("BR"), source,
});
const result = z.strictObject({
  versionId: z.string().regex(new RegExp(idPattern)), name: z.string().min(1),
  modelYear: z.int().min(minModelYear).max(maxModelYear),
  price: resultPrice,
  reasons: z.array(z.strictObject({
    code: z.enum(["requirement_met", "priority_match", "catalog_fact"]),
    text: z.string().min(1), source,
  })).min(1),
});
const catalog = { comparisonNotes: z.array(z.string().min(1)).optional(), revision: z.string().min(1), filters };
const ok = z.strictObject({
  status: z.literal("ok"), ...catalog, results: z.array(result).min(1).max(3),
  coverage: z.union([
    z.strictObject({ code: z.literal("complete"), unverifiedVersions: z.literal(0) }),
    z.strictObject({ code: z.literal("partial_coverage"), unverifiedVersions: z.int().positive() }),
  ]),
});
const emptyReason = z.discriminatedUnion("code", [
  z.strictObject({ code: z.literal("vehicle_not_found") }),
  z.strictObject({ code: z.literal("ambiguous_vehicle") }),
  z.strictObject({ code: z.literal("above_budget"), minimumPrice: resultPrice }),
]);
const empty = z.strictObject({
  status: z.literal("empty"), ...catalog, results: z.tuple([]),
  emptyReason: emptyReason.optional(),
  coverage: z.union([
    z.strictObject({ code: z.literal("no_eligible"), unverifiedVersions: z.literal(0) }),
    z.strictObject({ code: z.literal("insufficient_coverage"), unverifiedVersions: z.int().positive() }),
  ]),
}).refine(({ emptyReason, filters, coverage }) => {
  if (!emptyReason) return true;
  if (!filters.vehicle || coverage.code !== "no_eligible") return false;
  return emptyReason.code !== "above_budget" ||
    (filters.maxPriceCents !== undefined && emptyReason.minimumPrice.amountCents > filters.maxPriceCents);
});

export const catalogAnswer = z.discriminatedUnion("status", [ok, empty]);
export const response = z.discriminatedUnion("http", [
  z.strictObject({ http: z.literal(200), body: z.union([catalogAnswer, clarified]) }),
  z.strictObject({ http: z.literal(400), body: failure(z.literal("invalid_request")) }),
  z.strictObject({ http: z.literal(429), body: limited }),
  z.strictObject({ http: z.literal(503), body: unavailable }),
]);
export type RecommendationResponse = z.infer<typeof response>;
