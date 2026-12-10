import { checkDatabase } from "../../../server/db";
import { healthResponse } from "./response";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export function GET() {
  return healthResponse(checkDatabase);
}
