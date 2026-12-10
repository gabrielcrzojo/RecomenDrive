import { sql, type SQLWrapper } from "drizzle-orm";
import {
  boolean, check, date, foreignKey, integer, jsonb, pgEnum, pgTable, primaryKey,
  text, timestamp, unique, uniqueIndex, varchar,
} from "drizzle-orm/pg-core";
import {
  categoricalFacts, consumptionUnits, cycles, evidenceFields, fuels, idPattern, maxModelYear, mediaKinds, minModelYear,
  priceTypes, reviewStatuses, sourceKinds, valueStates,
} from "./domain.ts";

export const sourceKind = pgEnum("catalog_source_kind", sourceKinds);
export const reviewStatus = pgEnum("catalog_review_status", reviewStatuses);
export const valueState = pgEnum("catalog_value_state", valueStates);
export const mediaKind = pgEnum("catalog_media_kind", mediaKinds);
export const priceType = pgEnum("catalog_price_type", priceTypes);
export const fuel = pgEnum("catalog_fuel", fuels);
export const cycle = pgEnum("catalog_cycle", cycles);
export const evidenceField = pgEnum("catalog_evidence_field", evidenceFields);

const stableId = (name: string) => varchar(name, { length: 96 });
const revisionId = () => stableId("revision_id").notNull().references(() => catalogRevisions.id);
const label = (name: string) => varchar(name, { length: 120 });
const stableIdRegex = sql.raw(`'${idPattern}'`);
const literals = (values: readonly string[]) =>
  sql.join(values.map((value) => sql.raw(`'${value.replaceAll("'", "''")}'`)), sql`, `);
const energyUnits = literals(consumptionUnits);

export function catalogTextKey(value: SQLWrapper) {
  return sql`(normalize(lower(normalize(${value}, NFC)), NFC) COLLATE "C")`;
}

export const catalogRevisions = pgTable("catalog_revisions", {
  id: stableId("id").primaryKey(),
  parentId: stableId("parent_id"),
  batchHash: varchar("batch_hash", { length: 64 }).notNull(),
  publishedAt: timestamp("published_at", { withTimezone: true }).notNull().default(sql`clock_timestamp()`),
}, (table) => [
  foreignKey({ columns: [table.parentId], foreignColumns: [table.id], name: "catalog_revision_parent_fk" }),
  check("catalog_revision_id_format", sql`${table.id} ~ ${stableIdRegex}`),
  check("catalog_revision_hash_format", sql`${table.batchHash} ~ '^[0-9a-f]{64}$'`),
  check("catalog_revision_parent_distinct", sql`${table.id} <> ${table.parentId}`),
]);

export const catalogPublication = pgTable("catalog_publication", {
  singleton: boolean("singleton").primaryKey().default(true),
  revisionId: revisionId(),
}, (table) => [
  check("catalog_publication_singleton", sql`${table.singleton}`),
]);

export const catalogModels = pgTable("catalog_models", {
  revisionId: revisionId(),
  id: stableId("id").notNull(),
  make: label("make").notNull(),
  name: label("name").notNull(),
}, (table) => [
  primaryKey({ columns: [table.revisionId, table.id] }),
  check("catalog_model_id_format", sql`${table.id} ~ ${stableIdRegex}`),
  uniqueIndex("catalog_model_identity").on(table.revisionId, catalogTextKey(table.make), catalogTextKey(table.name)),
]);

export const catalogVersions = pgTable("catalog_versions", {
  revisionId: revisionId(),
  id: stableId("id").notNull(),
  modelId: stableId("model_id").notNull(),
  generation: label("generation").notNull(),
  modelYear: integer("model_year").notNull(),
  engine: label("engine").notNull(),
  transmission: label("transmission").notNull(),
  trim: label("trim").notNull(),
  active: boolean("active").notNull(),
}, (table) => [
  primaryKey({ columns: [table.revisionId, table.id] }),
  check("catalog_version_id_format", sql`${table.id} ~ ${stableIdRegex}`),
  unique("catalog_version_year_key").on(table.revisionId, table.id, table.modelYear),
  foreignKey({
    columns: [table.revisionId, table.modelId],
    foreignColumns: [catalogModels.revisionId, catalogModels.id],
    name: "catalog_version_model_fk",
  }),
  uniqueIndex("catalog_version_identity").on(
    table.revisionId, table.modelId, catalogTextKey(table.generation), table.modelYear,
    catalogTextKey(table.engine), catalogTextKey(table.transmission), catalogTextKey(table.trim),
  ),
  check("catalog_version_year_domain", sql`${table.modelYear} BETWEEN ${sql.raw(String(minModelYear))} AND ${sql.raw(String(maxModelYear))}`),
]);

export const catalogSources = pgTable("catalog_sources", {
  revisionId: revisionId(),
  id: stableId("id").notNull(),
  kind: sourceKind("kind").notNull(),
  url: text("url").notNull(),
  title: text("title").notNull(),
  publisher: label("publisher").notNull(),
}, (table) => [
  primaryKey({ columns: [table.revisionId, table.id] }),
  check("catalog_source_id_format", sql`${table.id} ~ ${stableIdRegex}`),
]);

export const catalogEvidence = pgTable("catalog_evidence", {
  revisionId: revisionId(),
  id: stableId("id").notNull(),
  versionId: stableId("version_id").notNull(),
  sourceId: stableId("source_id").notNull(),
  field: evidenceField("field").notNull(),
  location: text("location").notNull(),
  referenceDate: date("reference_date"),
  collectedDate: date("collected_date").notNull(),
  market: varchar("market", { length: 2 }).$type<"BR">().notNull(),
  modelYear: integer("model_year").notNull(),
  variant: text("variant").notNull(),
  rawValue: text("raw_value"),
  rawUnit: label("raw_unit"),
  normalizedValue: jsonb("normalized_value").$type<string | number | boolean>(),
  normalizedUnit: label("normalized_unit"),
  methodology: text("methodology").notNull(),
  condition: text("condition"),
  valueState: valueState("value_state").notNull(),
  reviewStatus: reviewStatus("review_status").notNull(),
  selected: boolean("selected").notNull(),
  reviewNote: text("review_note"),
  priceType: priceType("price_type"),
  amountCents: integer("amount_cents"),
  region: label("region"),
  fuel: fuel("fuel"),
  cycle: cycle("cycle"),
  protocol: label("protocol"),
}, (table) => [
  primaryKey({ columns: [table.revisionId, table.id] }),
  check("catalog_evidence_id_format", sql`${table.id} ~ ${stableIdRegex}`),
  foreignKey({
    columns: [table.revisionId, table.versionId, table.modelYear],
    foreignColumns: [catalogVersions.revisionId, catalogVersions.id, catalogVersions.modelYear],
    name: "catalog_evidence_version_year_fk",
  }),
  foreignKey({
    columns: [table.revisionId, table.sourceId],
    foreignColumns: [catalogSources.revisionId, catalogSources.id],
    name: "catalog_evidence_source_fk",
  }),
  uniqueIndex("catalog_evidence_selected_field").on(table.revisionId, table.versionId, table.field)
    .where(sql`${table.selected} AND ${table.field} NOT IN ('price', 'consumption', 'range')`),
  uniqueIndex("catalog_evidence_selected_price").on(
    table.revisionId, table.versionId, table.priceType, sql`coalesce(${catalogTextKey(table.region)}, '')`,
  ).where(sql`${table.selected} AND ${table.field} = 'price'`),
  uniqueIndex("catalog_evidence_selected_energy").on(
    table.revisionId, table.versionId, table.field, table.fuel, table.cycle,
    table.normalizedUnit, catalogTextKey(table.protocol),
  ).where(sql`${table.selected} AND ${table.field} IN ('consumption', 'range')`),
  check("catalog_evidence_market", sql`${table.market} = 'BR'`),
  check("catalog_evidence_raw_value", sql`${table.valueState} = 'unknown' OR ${table.rawValue} IS NOT NULL`),
  check("catalog_evidence_selected_review", sql`NOT ${table.selected} OR
    (${table.reviewStatus} = 'verified' AND ${table.valueState} <> 'unknown')`),
  check("catalog_evidence_equipment_state", sql`${table.field} = 'isofix' OR ${table.valueState} NOT IN ('optional', 'absent')`),
  check("catalog_evidence_normalized_value", sql`(CASE WHEN ${table.field} = 'price'
    THEN (${table.amountCents} IS NOT NULL) = (${table.valueState} = 'known') AND ${table.normalizedValue} IS NULL
    ELSE (${table.normalizedValue} IS NOT NULL) = (${table.valueState} = 'known') END)
    AND (${table.normalizedValue} IS NULL OR jsonb_typeof(${table.normalizedValue}) IN ('number', 'string', 'boolean'))`),
  check("catalog_evidence_normalized_domain", sql`CASE
    WHEN ${table.valueState} <> 'known' OR ${table.field} = 'price' THEN true
    WHEN ${table.field} IN ('model_year', 'seats', 'payload', 'trunk', 'length', 'width', 'height',
      'wheelbase', 'power', 'top_speed', 'zero_to_hundred', 'consumption', 'range') THEN
      CASE WHEN jsonb_typeof(${table.normalizedValue}) = 'number' THEN
        CASE
          WHEN ${table.field} = 'model_year' THEN
            (${table.normalizedValue} #>> '{}')::numeric BETWEEN ${sql.raw(String(minModelYear))} AND ${sql.raw(String(maxModelYear))}
            AND mod((${table.normalizedValue} #>> '{}')::numeric, 1) = 0
          WHEN ${table.field} = 'seats' THEN (${table.normalizedValue} #>> '{}')::numeric > 0
            AND mod((${table.normalizedValue} #>> '{}')::numeric, 1) = 0
          WHEN ${table.field} IN ('payload', 'trunk') THEN (${table.normalizedValue} #>> '{}')::numeric >= 0
          ELSE (${table.normalizedValue} #>> '{}')::numeric > 0
        END
      ELSE false END
    WHEN ${table.field} = 'isofix' THEN ${table.normalizedValue} = 'true'::jsonb
    ELSE jsonb_typeof(${table.normalizedValue}) = 'string' END`),
  check("catalog_evidence_category_domain", sql`${table.valueState} <> 'known' OR CASE ${table.field}
    ${sql.join(Object.entries(categoricalFacts).map(([field, values]) =>
      sql`WHEN ${literals([field])} THEN (${table.normalizedValue} #>> '{}') COLLATE "C" IN (${literals(values)})`
    ), sql` `)}
    ELSE true END`),
  check("catalog_evidence_price", sql`CASE WHEN ${table.field} = 'price'
    THEN ${table.priceType} IS NOT NULL AND ${table.referenceDate} IS NOT NULL
      AND (${table.amountCents} IS NULL OR ${table.amountCents} > 0)
    ELSE ${table.priceType} IS NULL AND ${table.amountCents} IS NULL AND ${table.region} IS NULL END`),
  check("catalog_evidence_energy", sql`CASE WHEN ${table.field} IN ('consumption', 'range')
    THEN ${table.fuel} IS NOT NULL AND ${table.cycle} IS NOT NULL
      AND ${table.protocol} IS NOT NULL AND ${table.normalizedUnit} IS NOT NULL
    ELSE ${table.fuel} IS NULL AND ${table.cycle} IS NULL AND ${table.protocol} IS NULL END`),
  check("catalog_evidence_units", sql`CASE ${table.field}
    WHEN 'consumption' THEN ${table.normalizedUnit} IN (${energyUnits})
    WHEN 'range' THEN ${table.normalizedUnit} IS NOT DISTINCT FROM 'km'
    WHEN 'payload' THEN ${table.normalizedUnit} IS NOT DISTINCT FROM 'kg'
    WHEN 'trunk' THEN ${table.normalizedUnit} IS NOT DISTINCT FROM 'L'
    WHEN 'length' THEN ${table.normalizedUnit} IS NOT DISTINCT FROM 'mm'
    WHEN 'width' THEN ${table.normalizedUnit} IS NOT DISTINCT FROM 'mm'
    WHEN 'height' THEN ${table.normalizedUnit} IS NOT DISTINCT FROM 'mm'
    WHEN 'wheelbase' THEN ${table.normalizedUnit} IS NOT DISTINCT FROM 'mm'
    WHEN 'power' THEN ${table.normalizedUnit} IS NOT DISTINCT FROM 'kW'
    WHEN 'top_speed' THEN ${table.normalizedUnit} IS NOT DISTINCT FROM 'km/h'
    WHEN 'zero_to_hundred' THEN ${table.normalizedUnit} IS NOT DISTINCT FROM 's'
    ELSE ${table.normalizedUnit} IS NULL END`),
  check("catalog_evidence_performance_condition", sql`${table.field} NOT IN ('power', 'top_speed', 'zero_to_hundred')
    OR ${table.valueState} <> 'known' OR ${table.condition} IS NOT NULL`),
]);

export const catalogMedia = pgTable("catalog_media", {
  revisionId: revisionId(),
  id: stableId("id").notNull(),
  versionId: stableId("version_id").notNull(),
  sourceId: stableId("source_id").notNull(),
  kind: mediaKind("kind").notNull(),
  url: text("url").notNull(),
  active: boolean("active").notNull(),
  reviewStatus: reviewStatus("review_status").notNull(),
  compatibilityNotes: text("compatibility_notes"),
}, (table) => [
  primaryKey({ columns: [table.revisionId, table.id] }),
  check("catalog_media_id_format", sql`${table.id} ~ ${stableIdRegex}`),
  foreignKey({
    columns: [table.revisionId, table.versionId],
    foreignColumns: [catalogVersions.revisionId, catalogVersions.id],
    name: "catalog_media_version_fk",
  }),
  foreignKey({
    columns: [table.revisionId, table.sourceId],
    foreignColumns: [catalogSources.revisionId, catalogSources.id],
    name: "catalog_media_source_fk",
  }),
  check("catalog_media_active_review", sql`NOT ${table.active} OR ${table.reviewStatus} = 'verified'`),
]);
