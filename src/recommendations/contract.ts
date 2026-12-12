import { z } from "zod";
import { categoricalFacts, idPattern, maxModelYear, maxPriceCents, minModelYear } from "../server/catalog/domain.ts";
import { catalogUrl, isWellFormedUnicode } from "../server/catalog/text.ts";

export const endpoint = "/api/v1/recommendations";
export const maxBodyBytes = 4096;
export const automaticTypes = ["automatic", "cvt", "dual_clutch", "single_speed"] as const;
export const priority = z.enum(["luggage_space", "cargo_capacity", "city_efficiency", "urban_size", "lower_price"]);
export const filters = z.strictObject({
  maxPriceCents: z.int().min(0).max(maxPriceCents).optional(),
  transmission: z.enum(categoricalFacts.transmission_type).optional(),
  bodyType: z.enum(categoricalFacts.body_style).optional(),
  powertrain: z.enum(categoricalFacts.propulsion).optional(),
  minSeats: z.int().positive().optional(),
  minPayloadKg: z.number().nonnegative().optional(),
  requiresIsofix: z.boolean().optional(),
  priorities: z.array(priority).max(3).refine(values => new Set(values).size === values.length).optional(),
});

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

export const questionCode = z.enum(["monthly_budget", "conflicting_requirements", "unsupported_requirement"]);
const question = z.strictObject({ code: questionCode, text: z.string().trim().min(1) });
const clarified = z.strictObject({ status: z.literal("clarification"), filters, question });
const failure = <T extends string>(code: z.ZodType<T>) => z.strictObject({ status: z.literal("error"), code });
const limited = failure(z.literal("rate_limited"));
const unavailable = failure(z.enum(["ai_unavailable", "catalog_unavailable"]));
export const interpretation = z.union([
  z.strictObject({ status: z.literal("interpreted"), filters }),
  clarified, limited, failure(z.literal("ai_unavailable")),
]);
export type Interpreter = (query: string) => Promise<z.infer<typeof interpretation>>;
export type Filters = z.infer<typeof filters>;
export type RecommendationRequest = z.infer<typeof request>;

const source = z.strictObject({ id: z.string().regex(new RegExp(idPattern)), url: catalogUrl });
const result = z.strictObject({
  versionId: z.string().regex(new RegExp(idPattern)), name: z.string().min(1),
  modelYear: z.int().min(minModelYear).max(maxModelYear),
  price: z.strictObject({
    amountCents: z.int().min(0).max(maxPriceCents), referenceDate: z.iso.date(),
    region: z.literal("BR"), source,
  }),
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
const empty = z.strictObject({
  status: z.literal("empty"), ...catalog, results: z.tuple([]),
  coverage: z.union([
    z.strictObject({ code: z.literal("no_eligible"), unverifiedVersions: z.literal(0) }),
    z.strictObject({ code: z.literal("insufficient_coverage"), unverifiedVersions: z.int().positive() }),
  ]),
});

export const catalogAnswer = z.discriminatedUnion("status", [ok, empty]);
export const response = z.discriminatedUnion("http", [
  z.strictObject({ http: z.literal(200), body: z.union([catalogAnswer, clarified]) }),
  z.strictObject({ http: z.literal(400), body: failure(z.literal("invalid_request")) }),
  z.strictObject({ http: z.literal(429), body: limited }),
  z.strictObject({ http: z.literal(503), body: unavailable }),
]);
export type RecommendationResponse = z.infer<typeof response>;
