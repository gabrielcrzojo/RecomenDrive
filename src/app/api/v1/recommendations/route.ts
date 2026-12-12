import { maxBodyBytes } from "../../../../recommendations/contract";
import { evaluate } from "../../../../recommendations/evaluate";
import { searchCatalog } from "../../../../server/db";
import { interpretText } from "../../../../server/groq";

async function readBody(request: Request) {
  const reader = request.body?.getReader();
  if (!reader) return;
  const body = new Uint8Array(maxBodyBytes);
  let length = 0;
  try {
    while (true) {
      const chunk = await reader.read();
      if (chunk.done) return body.subarray(0, length);
      if (length + chunk.value.length > maxBodyBytes) {
        await reader.cancel();
        return;
      }
      body.set(chunk.value, length);
      length += chunk.value.length;
    }
  } finally {
    reader.releaseLock();
  }
}

export async function POST(request: Request) {
  const bytes = await readBody(request).catch(() => undefined);
  if (!bytes) return Response.json({ status: "error", code: "invalid_request" }, { status: 400 });
  const { http, body } = await evaluate(bytes, interpretText, searchCatalog);
  return Response.json(body, { status: http, headers: { "Cache-Control": "no-store" } });
}
