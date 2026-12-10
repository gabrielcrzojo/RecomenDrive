import { createHash } from "node:crypto";
import { asc, eq, sql } from "drizzle-orm";
import type { NodePgDatabase } from "drizzle-orm/node-postgres";
import { CatalogInputError, type CatalogRecords, type parseBatch } from "./contract.ts";
import {
  catalogEvidence, catalogMedia, catalogModels, catalogPublication, catalogRevisions, catalogSources, catalogVersions,
} from "./schema.ts";
import { validateMergedCatalog } from "./validate.ts";

const emptyCatalog: CatalogRecords = { models: [], versions: [], sources: [], evidence: [], media: [] };

async function publishedRevision(db: NodePgDatabase) {
  const [publication] = await db.select().from(catalogPublication).where(eq(catalogPublication.singleton, true));
  return publication?.revisionId ?? null;
}

function withoutRevision<Row extends { revisionId?: string }>(row: Row): Omit<Row, "revisionId"> {
  const record = { ...row };
  delete record.revisionId;
  return record;
}

async function readCatalog(db: NodePgDatabase, revisionId: string): Promise<CatalogRecords> {
  const models = await db.select().from(catalogModels).where(eq(catalogModels.revisionId, revisionId)).orderBy(asc(catalogModels.id));
  const versions = await db.select().from(catalogVersions).where(eq(catalogVersions.revisionId, revisionId)).orderBy(asc(catalogVersions.id));
  const sources = await db.select().from(catalogSources).where(eq(catalogSources.revisionId, revisionId)).orderBy(asc(catalogSources.id));
  const evidence = await db.select().from(catalogEvidence).where(eq(catalogEvidence.revisionId, revisionId)).orderBy(asc(catalogEvidence.id));
  const media = await db.select().from(catalogMedia).where(eq(catalogMedia.revisionId, revisionId)).orderBy(asc(catalogMedia.id));
  return {
    models: models.map(withoutRevision),
    versions: versions.map(withoutRevision),
    sources: sources.map(withoutRevision),
    evidence: evidence.map(withoutRevision),
    media: media.map(withoutRevision),
  };
}

function batchHash(records: CatalogRecords) {
  const byId = <Row extends { id: string }>(rows: Row[]) => rows.toSorted((a, b) => a.id.localeCompare(b.id, "en"));
  return createHash("sha256").update(JSON.stringify({
    schemaVersion: 1,
    models: byId(records.models),
    versions: byId(records.versions),
    sources: byId(records.sources),
    evidence: byId(records.evidence),
    media: byId(records.media),
  })).digest("hex");
}

async function writeRows<Row extends { id: string }>(revisionId: string, rows: Row[], insert: (values: (Row & { revisionId: string })[]) => PromiseLike<unknown>) {
  const chunkSize = 500;
  for (let offset = 0; offset < rows.length; offset += chunkSize) {
    await insert(rows.slice(offset, offset + chunkSize).map((row) => ({ ...row, revisionId })));
  }
}

export async function importCatalog(
  db: NodePgDatabase, file: string, revisionId: string, batch: ReturnType<typeof parseBatch>, dryRun: boolean,
) {
  return db.transaction(async (tx) => {
    if (!dryRun) {
      // Serialize publishers, including the first one, before reading the current revision.
      await tx.execute(sql`LOCK TABLE ${catalogPublication} IN SHARE ROW EXCLUSIVE MODE`);
    }

    const current = await publishedRevision(tx);
    const hash = batchHash(batch.records);
    const [existing] = await tx.select().from(catalogRevisions).where(eq(catalogRevisions.id, revisionId));
    if (existing && batch.issues.length === 0) {
      if (existing.batchHash !== hash) {
        throw new CatalogInputError(file, [`--revision: revisão incompatível "${revisionId}" (conteúdo diferente).`]);
      }
      return { status: "unchanged", revision: revisionId, publishedRevision: current } as const;
    }

    const previous = current ? await readCatalog(tx, current) : emptyCatalog;
    const merged = await validateMergedCatalog(tx, file, previous, batch);
    if (dryRun) return { status: "valid", revision: revisionId, publishedRevision: current } as const;

    await tx.insert(catalogRevisions).values({ id: revisionId, parentId: current, batchHash: hash });
    await writeRows(revisionId, merged.models, (rows) => tx.insert(catalogModels).values(rows));
    await writeRows(revisionId, merged.versions, (rows) => tx.insert(catalogVersions).values(rows));
    await writeRows(revisionId, merged.sources, (rows) => tx.insert(catalogSources).values(rows));
    await writeRows(revisionId, merged.evidence, (rows) => tx.insert(catalogEvidence).values(rows));
    await writeRows(revisionId, merged.media, (rows) => tx.insert(catalogMedia).values(rows));
    await tx.insert(catalogPublication).values({ revisionId }).onConflictDoUpdate({
      target: catalogPublication.singleton,
      set: { revisionId },
    });
    return { status: "published", revision: revisionId, publishedRevision: revisionId } as const;
  }, dryRun ? { isolationLevel: "repeatable read", accessMode: "read only" } : { isolationLevel: "read committed" });
}

export async function exportCatalog(db: NodePgDatabase, requestedRevision?: string) {
  const id = requestedRevision ?? await publishedRevision(db);
  if (!id) return null;
  const [revision] = await db.select({
    id: catalogRevisions.id, parentId: catalogRevisions.parentId, publishedAt: catalogRevisions.publishedAt,
  }).from(catalogRevisions).where(eq(catalogRevisions.id, id));
  if (!revision) return null;

  return { schemaVersion: 1, revision, ...await readCatalog(db, id) };
}
