import { z } from "zod";
import { resultPrice } from "../recommendations/contract.ts";
import { consumptionUnits, cycles, fuels, maxModelYear, minModelYear, valueStates } from "../server/catalog/domain.ts";
import { catalogId, catalogUrl } from "../server/catalog/text.ts";

export const versionsEndpoint = "/api/v1/versions";
const versionIds = z.array(catalogId).min(1).max(3)
  .refine(ids => new Set(ids).size === ids.length);
const lookup = z.strictObject({ revision: catalogId, versionIds });
export type VersionLookup = z.infer<typeof lookup>;

export function parseVersionLookup(params: URLSearchParams) {
  const revisions = params.getAll("revision");
  if (revisions.length !== 1 || [...params.keys()].some(key => key !== "revision" && key !== "versionId")) return;
  const parsed = lookup.safeParse({ revision: revisions[0], versionIds: params.getAll("versionId") });
  return parsed.success ? parsed.data : undefined;
}

const numericMarkers = {
  power: "kW", top_speed: "km/h", zero_to_hundred: "s", range: "km",
  seats: null, length: "mm", width: "mm", height: "mm", wheelbase: "mm",
  trunk: "L", payload: "kg",
} as const;

export const markerFields = [
  "power", "top_speed", "zero_to_hundred", "consumption", "range", "seats",
  "length", "width", "height", "wheelbase", "trunk", "payload", "isofix",
] as const;
export type MarkerField = typeof markerFields[number];
const consumptionUnit = z.enum(consumptionUnits);
const label = z.string().trim().min(1);
const marker = z.strictObject({
  id: catalogId,
  field: z.enum(markerFields),
  state: z.enum(valueStates),
  value: z.union([z.number(), z.boolean()]).nullable(),
  unit: label.nullable(),
  condition: label.nullable(),
  method: label,
  fuel: z.enum(fuels).nullable(),
  cycle: z.enum(cycles).nullable(),
  protocol: label.nullable(),
  location: label,
  source: z.strictObject({ id: catalogId, url: catalogUrl, title: label, publisher: label }),
}).refine(item => {
  const energy = item.field === "consumption" || item.field === "range";
  if (energy ? !(item.fuel && item.cycle && item.protocol) : item.fuel || item.cycle || item.protocol) return false;
  if (item.field === "consumption" ? !consumptionUnit.safeParse(item.unit).success
    : item.unit !== (item.field === "isofix" ? null : numericMarkers[item.field])) return false;

  if (item.state !== "known") {
    return item.value === null && (item.field === "isofix" || (item.state !== "optional" && item.state !== "absent"));
  }
  if (item.field === "isofix") return typeof item.value === "boolean";
  if (typeof item.value !== "number") return false;
  if (item.field === "trunk" || item.field === "payload") return item.value >= 0;
  if (item.field === "seats" && !Number.isInteger(item.value)) return false;
  if (["power", "top_speed", "zero_to_hundred"].includes(item.field) && !item.condition) return false;
  return item.value > 0;
});

const mediaCredits = z.strictObject({
  title: label, author: label, sourceUrl: catalogUrl,
  license: label, licenseUrl: catalogUrl, changes: label, differences: label,
});

const versionMedia = z.strictObject({
  images: z.array(z.strictObject({ url: catalogUrl, kind: z.enum(["cover", "photo"]), credits: mediaCredits.optional() })).min(1),
  showroom: z.strictObject({ url: catalogUrl, credits: mediaCredits, decoder: z.literal("draco").optional() }).optional(),
});
export type VersionMedia = z.infer<typeof versionMedia>;

const version = z.strictObject({
  versionId: catalogId,
  name: label,
  make: label,
  model: label,
  modelYear: z.int().min(minModelYear).max(maxModelYear),
  generation: label,
  engine: label,
  transmission: label,
  trim: label,
  price: resultPrice.extend({ amountCents: resultPrice.shape.amountCents.positive() }),
  priceLocation: label,
  markers: z.array(marker).refine(items => new Set(items.map(item => item.id)).size === items.length),
  media: versionMedia.optional(),
});

export type VersionDetails = z.infer<typeof version>;
export type VersionMarker = z.infer<typeof marker>;

export const versionDetails = z.strictObject({
  status: z.literal("ok"),
  revision: catalogId,
  versions: z.array(version).min(1).max(3)
    .refine(items => new Set(items.map(item => item.versionId)).size === items.length),
});

export const versionErrors = {
  invalid_request: "Confira a revisão e os identificadores das versões.",
  version_not_found: "Uma das versões não está disponível nesta revisão. Refaça a busca.",
  revision_changed: "Uma nova revisão do catálogo foi publicada. Refaça a busca.",
  catalog_unavailable: "Não foi possível consultar as fichas agora. Tente novamente.",
};

const error = <Code extends keyof typeof versionErrors>(code: Code) =>
  z.strictObject({ status: z.literal("error"), code: z.literal(code), message: label });

export const versionResponse = z.discriminatedUnion("http", [
  z.strictObject({ http: z.literal(200), body: versionDetails }),
  z.strictObject({ http: z.literal(400), body: error("invalid_request") }),
  z.strictObject({ http: z.literal(404), body: error("version_not_found") }),
  z.strictObject({ http: z.literal(409), body: error("revision_changed") }),
  z.strictObject({ http: z.literal(503), body: error("catalog_unavailable") }),
]);
