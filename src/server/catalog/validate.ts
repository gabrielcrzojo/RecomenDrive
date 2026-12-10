import { sql } from "drizzle-orm";
import type { NodePgDatabase } from "drizzle-orm/node-postgres";
import { CatalogInputError, type CatalogRecords, type Collection, type parseBatch } from "./contract.ts";
import { catalogTextKey } from "./schema.ts";

type Version = CatalogRecords["versions"][number];
type Evidence = CatalogRecords["evidence"][number];

async function readTextKeys(db: NodePgDatabase, previous: CatalogRecords, incoming: CatalogRecords) {
  const values = new Set<string>();
  for (const catalog of [previous, incoming]) {
    for (const model of catalog.models) {
      values.add(model.make).add(model.name);
    }
    for (const version of catalog.versions) {
      values.add(version.generation).add(version.engine).add(version.transmission).add(version.trim);
    }
    for (const evidence of catalog.evidence) {
      if (!evidence.selected) continue;
      if (evidence.region !== null) values.add(evidence.region);
      if (evidence.protocol !== null) values.add(evidence.protocol);
      if (typeof evidence.normalizedValue === "string") values.add(evidence.normalizedValue);
    }
  }
  const { rows } = await db.execute<{ value: string; key: string }>(sql`
    SELECT value, ${catalogTextKey(sql`value`)} AS key
    FROM jsonb_array_elements_text(${JSON.stringify([...values])}::jsonb) AS input(value)
  `);
  return new Map(rows.map(({ value, key }) => [value, key]));
}

export async function validateMergedCatalog(
  db: NodePgDatabase, file: string, previous: CatalogRecords, batch: ReturnType<typeof parseBatch>,
) {
  const issues = [...batch.issues];
  const { records, locations } = batch;
  const textKeys = await readTextKeys(db, previous, records);

  function textKey(value: string) {
    const key = textKeys.get(value);
    if (key === undefined) throw new Error("Chave de comparação ausente.");
    return key;
  }

  function modelIdentity(model: CatalogRecords["models"][number]) {
    return JSON.stringify([textKey(model.make), textKey(model.name)]);
  }

  function versionIdentity(version: Version) {
    return JSON.stringify([
      version.modelId, textKey(version.generation), version.modelYear,
      textKey(version.engine), textKey(version.transmission), textKey(version.trim),
    ]);
  }

  function selectionIdentity(item: Evidence) {
    if (item.field === "price") {
      return JSON.stringify([item.versionId, item.field, item.priceType, item.region === null ? "" : textKey(item.region)]);
    }
    if (item.field === "consumption" || item.field === "range") {
      return JSON.stringify([item.versionId, item.field, item.fuel, item.cycle, item.normalizedUnit,
        item.protocol === null ? null : textKey(item.protocol)]);
    }
    return JSON.stringify([item.versionId, item.field]);
  }

  function location(collection: Collection, id: string) {
    return locations.get(`${collection}/${id}`) ?? `${collection} (chave "${id}" da revisão atual)`;
  }

  function merge<Record extends { id: string }>(
    collection: Collection,
    before: Record[],
    incoming: Record[],
    stableIdentity: (row: Record) => string,
  ) {
    const rows = new Map(before.map((row) => [row.id, row]));
    for (const row of incoming) {
      const original = rows.get(row.id);
      if (original && stableIdentity(original) !== stableIdentity(row)) {
        issues.push(`${location(collection, row.id)}.id: a chave "${row.id}" já identifica outro registro.`);
      }
      rows.set(row.id, row);
    }
    return rows;
  }

  function checkUnique<Record extends { id: string }>(
    collection: Collection, field: string, rows: Iterable<Record>, identity: (row: Record) => string,
  ) {
    const seen = new Map<string, Record>();
    for (const row of rows) {
      const key = identity(row);
      const other = seen.get(key);
      if (other) {
        const [conflict, reference] = locations.has(`${collection}/${row.id}`) ? [row, other] : [other, row];
        issues.push(`${location(collection, conflict.id)}.${field}: conflita com ${location(collection, reference.id)} ("${reference.id}").`);
      } else {
        seen.set(key, row);
      }
    }
  }

  const models = merge("models", previous.models, records.models, modelIdentity);
  const versions = merge("versions", previous.versions, records.versions, versionIdentity);
  const sources = merge("sources", previous.sources, records.sources, (row) => row.url);
  const evidence = merge("evidence", previous.evidence, records.evidence,
    (row) => JSON.stringify([row.versionId, row.field, row.sourceId]));
  const media = merge("media", previous.media, records.media, (row) => row.versionId);

  checkUnique("models", "name", models.values(), modelIdentity);
  checkUnique("versions", "id", versions.values(), versionIdentity);
  checkUnique("evidence", "selected", [...evidence.values()].filter((item) => item.selected), selectionIdentity);

  for (const version of versions.values()) {
    if (!models.has(version.modelId)) {
      issues.push(`${location("versions", version.id)}.modelId: modelo "${version.modelId}" inexistente.`);
    }
  }

  for (const collection of ["evidence", "media"] as const) {
    const rows = collection === "evidence" ? evidence.values() : media.values();
    for (const item of rows) {
      const path = location(collection, item.id);
      if (!versions.has(item.versionId)) issues.push(`${path}.versionId: versão "${item.versionId}" inexistente.`);
      if (!sources.has(item.sourceId)) issues.push(`${path}.sourceId: fonte "${item.sourceId}" inexistente.`);
    }
  }

  for (const item of evidence.values()) {
    const version = versions.get(item.versionId);
    if (!version) continue;
    const path = location("evidence", item.id);
    if (item.modelYear !== version.modelYear) {
      issues.push(`${path}.modelYear: diverge do ano-modelo da versão "${version.id}".`);
    }
    if (!item.selected) continue;
    const model = models.get(version.modelId);
    const identity = {
      make: model?.make, model: model?.name, generation: version.generation,
      model_year: version.modelYear, engine: version.engine, transmission: version.transmission, trim: version.trim,
    };
    if (Object.hasOwn(identity, item.field)) {
      const expected = identity[item.field as keyof typeof identity];
      const normalize = (value: typeof item.normalizedValue | undefined) => typeof value === "string" ? textKey(value) : value;
      if (expected !== undefined && normalize(item.normalizedValue) !== normalize(expected)) {
        issues.push(`${path}.normalizedValue: diverge da identidade da versão "${version.id}".`);
      }
    }
  }

  if (issues.length) throw new CatalogInputError(file, issues);
  return {
    models: [...models.values()],
    versions: [...versions.values()],
    sources: [...sources.values()],
    evidence: [...evidence.values()],
    media: [...media.values()],
  };
}
