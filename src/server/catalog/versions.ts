import { sql } from "drizzle-orm";
import type { NodePgDatabase } from "drizzle-orm/node-postgres";
import { markerFields, versionDetails, type VersionLookup } from "../../versions/contract.ts";
import { nationalPrices } from "./prices.ts";
import { selectVersionMedia } from "./showroom.ts";

export async function catalogVersionDetails(db: Pick<NodePgDatabase, "execute">, { revision, versionIds }: VersionLookup) {
  const ids = sql.join(versionIds.map(id => sql`${id}`), sql`, `);
  // One statement fixes the publication pointer and all joined rows to the same snapshot.
  const { rows } = await db.execute<{
    revision_id: string; version_id: string | null; detail: Record<string, unknown> | null; media: unknown[] | null;
  }>(sql`
    WITH publication AS (
      SELECT revision_id FROM catalog_publication WHERE singleton
    ), prices AS (
      ${nationalPrices(sql`${revision}`, sql`version_id IN (${ids})`)}
    )
    SELECT p.revision_id, v.id AS version_id, CASE WHEN v.id IS NOT NULL THEN jsonb_build_object(
      'versionId', v.id, 'name', concat_ws(' ', m.make, m.name, v.trim, v.engine, v.transmission),
      'make', m.make, 'model', m.name, 'modelYear', v.model_year, 'generation', v.generation,
      'engine', v.engine, 'transmission', v.transmission, 'trim', v.trim,
      'price', jsonb_build_object('amountCents', price.amount_cents, 'referenceDate', price.reference_date,
        'region', 'BR', 'source', jsonb_build_object('id', ps.id, 'url', ps.url)),
      'priceLocation', price.location,
      'markers', coalesce(markers.items, '[]'::jsonb)
    ) END AS detail, media.items AS media
    FROM publication p
    LEFT JOIN (
      catalog_versions v
      JOIN catalog_models m ON (m.revision_id, m.id) = (v.revision_id, v.model_id)
      JOIN prices choice ON choice.version_id = v.id
      JOIN catalog_evidence price ON (price.revision_id, price.id) = (v.revision_id, choice.id)
      JOIN catalog_sources ps ON (ps.revision_id, ps.id) = (price.revision_id, price.source_id)
    ) ON p.revision_id = ${revision} AND v.revision_id = p.revision_id AND v.active AND v.id IN (${ids})
    LEFT JOIN LATERAL (
      SELECT jsonb_agg(jsonb_build_object(
        'id', e.id, 'field', e.field, 'state', e.value_state, 'value', e.normalized_value,
        'unit', e.normalized_unit, 'condition', e.condition, 'method', e.methodology,
        'fuel', e.fuel, 'cycle', e.cycle, 'protocol', e.protocol, 'location', e.location,
        'source', jsonb_build_object('id', s.id, 'url', s.url, 'title', s.title, 'publisher', s.publisher)
      ) ORDER BY e.id) AS items
      FROM catalog_evidence e
      JOIN catalog_sources s ON (s.revision_id, s.id) = (e.revision_id, e.source_id)
      WHERE (e.revision_id, e.version_id) = (v.revision_id, v.id)
        AND e.selected AND e.review_status = 'verified'
        AND e.field IN (${sql.join(markerFields.map(field => sql`${field}`), sql`, `)})
    ) markers ON TRUE
    LEFT JOIN LATERAL (
      SELECT jsonb_agg(jsonb_build_object(
        'id', a.id, 'kind', a.kind, 'url', a.url, 'sourceId', s.id, 'sourceUrl', s.url
      ) ORDER BY (a.kind = 'cover') DESC, a.id) AS items
      FROM catalog_media a
      JOIN catalog_sources s ON (s.revision_id, s.id) = (a.revision_id, a.source_id)
      WHERE ${versionIds.length === 1} AND (a.revision_id, a.version_id) = (v.revision_id, v.id)
        AND a.active AND a.review_status = 'verified'
    ) media ON TRUE
  `);
  const publication = rows[0];
  if (!publication) throw new Error("Catálogo sem revisão publicada");
  if (publication.revision_id !== revision) return { status: "revision_changed" } as const;
  const origins = {
    preview: process.env.RD14_BLOB_ORIGIN,
    production: process.env.RD19_PRODUCTION_BLOB_ORIGIN,
  };
  const environment = process.env.VERCEL_ENV;
  const origin = environment === "preview" || environment === "production" ? origins[environment] : undefined;
  const byId = new Map(rows.flatMap(row => {
    if (!row.version_id || !row.detail) return [];
    const media = row.media && selectVersionMedia(row.version_id, row.media, origin);
    return [[row.version_id, { ...row.detail, ...(media && { media }) }] as const];
  }));
  if (versionIds.some(id => !byId.has(id))) return { status: "version_not_found" } as const;
  return versionDetails.parse({
    status: "ok", revision, versions: versionIds.map(id => byId.get(id)),
  });
}
