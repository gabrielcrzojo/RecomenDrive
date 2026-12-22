import { parseVersionLookup, versionErrors } from "../../../../versions/contract";
import { readVersionDetails } from "../../../../server/db";

const headers = { "Cache-Control": "no-store" };

function failure(status: number, code: keyof typeof versionErrors) {
  return Response.json({ status: "error", code, message: versionErrors[code] }, { status, headers });
}

export async function GET(request: Request) {
  const lookup = parseVersionLookup(new URL(request.url).searchParams);
  if (!lookup) return failure(400, "invalid_request");

  try {
    const result = await readVersionDetails(lookup);
    if (result.status === "revision_changed") return failure(409, result.status);
    if (result.status === "version_not_found") return failure(404, result.status);
    return Response.json(result, { headers });
  } catch {
    return failure(503, "catalog_unavailable");
  }
}
