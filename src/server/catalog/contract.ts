import { z } from "zod";
import {
  consumptionUnits, cycles, evidenceFields, fuels, idPattern, maxModelYear, maxPriceCents,
  mediaKinds, minModelYear, priceTypes, reviewStatuses, sourceKinds, valueStates,
} from "./domain.ts";

const text = (max: number) => z.string().trim().min(1).max(max).refine(
  (value) => !value.includes("\0") && value.isWellFormed(),
  "Use texto Unicode válido, sem caractere nulo.",
);
const label = text(120);
const detail = text(2_000);
const url = z.url({ protocol: /^https?$/ }).max(2_048).refine((value) => {
  const parsed = URL.parse(value);
  return parsed !== null && !parsed.username && !parsed.password;
}, "Use uma URL HTTP(S) sem credenciais.");
const date = z.iso.date().refine((value) => !value.startsWith("0000"), "Informe um ano maior que zero.");
const modelYear = z.int().min(minModelYear).max(maxModelYear);
const positiveNumber = z.number().positive();
const power = { schema: positiveNumber, unit: "kW" } as const;
const length = { schema: positiveNumber, unit: "mm" } as const;

export const catalogId = z.string().max(96).regex(new RegExp(idPattern), "Use um identificador minúsculo separado por hífens.");

const model = z.strictObject({
  id: catalogId,
  make: label,
  name: label,
});

const version = z.strictObject({
  id: catalogId,
  modelId: catalogId,
  generation: label,
  modelYear,
  engine: label,
  transmission: label,
  trim: label,
  active: z.boolean(),
});

const source = z.strictObject({
  id: catalogId,
  kind: z.enum(sourceKinds),
  url,
  title: detail,
  publisher: label,
});

const facts = {
  make: { schema: label, unit: null },
  model: { schema: label, unit: null },
  generation: { schema: label, unit: null },
  model_year: { schema: modelYear, unit: null },
  engine: { schema: label, unit: null },
  transmission: { schema: label, unit: null },
  transmission_type: { schema: z.enum(["manual", "automatic", "cvt", "automated", "dual_clutch", "single_speed"]), unit: null },
  trim: { schema: label, unit: null },
  availability: { schema: z.enum(["available", "discontinued", "announced"]), unit: null },
  body_style: { schema: z.enum(["hatchback", "sedan", "suv", "pickup", "wagon", "van", "coupe", "convertible", "other"]), unit: null },
  propulsion: { schema: z.enum(["combustion", "hybrid", "plug_in_hybrid", "battery_electric", "fuel_cell"]), unit: null },
  energy_carrier: { schema: z.enum([...fuels, "flex", "gasoline_electricity", "ethanol_electricity", "flex_electricity", "diesel_electricity"]), unit: null },
  seats: { schema: z.int().positive(), unit: null },
  isofix: { schema: z.literal(true), unit: null },
  payload: { schema: z.number().nonnegative(), unit: "kg" },
  trunk: { schema: z.number().nonnegative(), unit: "L" },
  length,
  width: length,
  height: length,
  wheelbase: length,
  power,
  top_speed: { schema: positiveNumber, unit: "km/h" },
  zero_to_hundred: { schema: positiveNumber, unit: "s" },
  consumption: { schema: positiveNumber, unit: null },
  range: { schema: positiveNumber, unit: "km" },
} as const;

const evidence = z.strictObject({
  id: catalogId,
  versionId: catalogId,
  sourceId: catalogId,
  field: z.enum(evidenceFields),
  location: detail,
  referenceDate: date.nullable().default(null),
  collectedDate: date,
  market: z.literal("BR"),
  modelYear,
  variant: detail,
  rawValue: z.string().max(2_000).refine(
    (value) => Boolean(value.trim()) && !value.includes("\0") && value.isWellFormed(),
    "Informe o valor bruto em texto Unicode válido.",
  ).nullable().default(null),
  rawUnit: label.nullable().default(null),
  normalizedValue: z.union([label, z.number(), z.boolean()]).nullable().default(null),
  normalizedUnit: label.nullable().default(null),
  methodology: detail,
  condition: detail.nullable().default(null),
  valueState: z.enum(valueStates),
  reviewStatus: z.enum(reviewStatuses),
  selected: z.boolean().default(false),
  reviewNote: detail.nullable().default(null),
  priceType: z.enum(priceTypes).nullable().default(null),
  amountCents: z.int().positive().max(maxPriceCents).nullable().default(null),
  region: label.nullable().default(null),
  fuel: z.enum(fuels).nullable().default(null),
  cycle: z.enum(cycles).nullable().default(null),
  protocol: label.nullable().default(null),
}).superRefine((item, context) => {
  const check = (valid: boolean, field: keyof typeof item, message: string) => {
    if (!valid) context.addIssue({ code: "custom", path: [field], message });
  };
  const known = item.valueState === "known";
  const price = item.field === "price";
  const energy = item.field === "consumption" || item.field === "range";
  check(item.valueState === "unknown" || item.rawValue !== null, "rawValue", "Registre o valor original que sustenta este estado.");
  check(item.field === "isofix" || !["optional", "absent"].includes(item.valueState), "valueState", "Estado reservado a equipamento.");
  check(!item.selected || (item.reviewStatus === "verified" && item.valueState !== "unknown"), "selected", "Selecione apenas evidências verificadas e com estado conhecido.");
  check((item.priceType !== null) === price, "priceType", "Informe o tipo somente para preço.");
  check((item.amountCents !== null) === (price && known), "amountCents", "Informe centavos inteiros somente para preço conhecido.");
  check(price || item.region === null, "region", "Região é usada em observações de preço.");
  check(!price || item.referenceDate !== null, "referenceDate", "Informe a data do preço.");
  check((item.fuel !== null) === energy, "fuel", "Informe o combustível somente para consumo ou autonomia.");
  check((item.cycle !== null) === energy, "cycle", "Informe o ciclo somente para consumo ou autonomia.");
  check((item.protocol !== null) === energy, "protocol", "Informe o protocolo somente para consumo ou autonomia.");
  check(!known || !["power", "top_speed", "zero_to_hundred"].includes(item.field) || item.condition !== null, "condition", "Informe a condição de medição.");

  if (item.field === "price") {
    check(item.normalizedValue === null, "normalizedValue", "Use amountCents para o valor normalizado do preço.");
    check(item.normalizedUnit === null, "normalizedUnit", "Preços são armazenados em centavos de BRL.");
    return;
  }

  const fact = facts[item.field];
  check(known ? fact.schema.safeParse(item.normalizedValue).success : item.normalizedValue === null,
    "normalizedValue", known ? "O valor não pertence ao domínio deste campo." : "Use nulo para este estado.");
  if (item.field === "consumption") {
    check(consumptionUnits.some((unit) => unit === item.normalizedUnit), "normalizedUnit",
      `Use uma unidade de consumo aceita (${consumptionUnits.join(", ")}).`);
  } else {
    check(item.normalizedUnit === fact.unit, "normalizedUnit", `Use ${fact.unit ?? "nulo"} como unidade normalizada.`);
  }
});

const media = z.strictObject({
  id: catalogId,
  versionId: catalogId,
  sourceId: catalogId,
  kind: z.enum(mediaKinds),
  url,
  active: z.boolean(),
  reviewStatus: z.enum(reviewStatuses),
  compatibilityNotes: detail.nullable().default(null),
}).refine((item) => !item.active || item.reviewStatus === "verified", {
  path: ["active"],
  message: "Mídia ativa requer revisão verificada.",
});

const recordSchemas = { models: model, versions: version, sources: source, evidence, media };
export type Collection = keyof typeof recordSchemas;
export type CatalogRecords = { [Key in Collection]: z.infer<(typeof recordSchemas)[Key]>[] };
const batchSchema = z.strictObject({
  schemaVersion: z.literal(1),
  models: z.array(z.unknown()).default([]),
  versions: z.array(z.unknown()).default([]),
  sources: z.array(z.unknown()).default([]),
  evidence: z.array(z.unknown()).default([]),
  media: z.array(z.unknown()).default([]),
});

export class CatalogInputError extends Error {
  constructor(file: string, issues: string[]) {
    super(issues.map((issue) => `${file}: ${issue}`).join("\n"));
  }
}

function validationIssues(error: z.ZodError, base = "") {
  return error.issues.flatMap((issue) => {
    const path = [base, ...issue.path].filter(Boolean).join(".");
    return issue.code === "unrecognized_keys"
      ? issue.keys.map((key) => `${[path, key].filter(Boolean).join(".")}: campo desconhecido.`)
      : [`${path || "$"}: ${issue.message}`];
  });
}

export function parseBatch(file: string, value: unknown) {
  const batch = batchSchema.safeParse(value);
  if (!batch.success) throw new CatalogInputError(file, validationIssues(batch.error));

  const inputRows = batch.data;
  const issues: string[] = [];
  const locations = new Map<string, string>();
  function parseRows<Record extends { id: string }>(collection: Collection, schema: z.ZodType<Record>) {
    const rows: Record[] = [];
    for (const [index, input] of inputRows[collection].entries()) {
      const path = `${collection}[${index}]`;
      const result = schema.safeParse(input);
      const id = typeof input === "object" && input && "id" in input ? input.id : undefined;
      const key = typeof id === "string" ? `${collection}/${id}` : null;
      const first = key ? locations.get(key) : undefined;
      if (first) issues.push(`${path}.id: chave duplicada (primeiro registro em ${first}).`);
      if (key && !first) locations.set(key, path);

      if (!result.success) issues.push(...validationIssues(result.error, path));
      else if (!first) rows.push(result.data);
    }
    return rows;
  }

  const records: CatalogRecords = {
    models: parseRows("models", recordSchemas.models),
    versions: parseRows("versions", recordSchemas.versions),
    sources: parseRows("sources", recordSchemas.sources),
    evidence: parseRows("evidence", recordSchemas.evidence),
    media: parseRows("media", recordSchemas.media),
  };
  return { records, issues, locations };
}
