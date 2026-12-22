import { sql, type SQL } from "drizzle-orm";

export function nationalPrices(revision: SQL, versions = sql`TRUE`) {
  return sql`
    SELECT DISTINCT ON (version_id) id, version_id
    FROM catalog_evidence
    WHERE revision_id = ${revision} AND ${versions} AND field = 'price' AND price_type = 'list'
      AND value_state = 'known' AND selected AND review_status = 'verified'
      AND (lower(region) = 'br' OR region IS NULL)
    ORDER BY version_id, region NULLS LAST`;
}
