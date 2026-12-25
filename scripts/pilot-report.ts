import { isDeepStrictEqual } from "node:util";
import type { RecommendationResponse } from "../src/recommendations/contract.ts";

type ManualLabel = {
  revision: string;
  ids: string[];
  coverage: string;
  eligible: string[];
};

export function assessManualQuery(label: ManualLabel, body: RecommendationResponse["body"]) {
  const expected = { revision: label.revision, ids: label.ids, coverage: label.coverage, eligible: label.eligible };
  if (body.status === "error") {
    return { expected, observed: body, operationalError: body.code, result: null };
  }
  if (body.status === "clarification") {
    return { expected, observed: { status: body.status }, operationalError: null, result: "divergente" };
  }
  const ids = body.results.map(result => result.versionId);
  const invalid = ids.filter(id => !label.eligible.includes(id));
  const observed = { revision: body.revision, ids, coverage: body.coverage.code, invalid };
  const matches = isDeepStrictEqual(ids, label.ids) && body.revision === label.revision &&
    body.coverage.code === label.coverage && !invalid.length;
  return { expected, observed, operationalError: null, result: matches ? "confere" : "divergente" };
}
