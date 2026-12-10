const headers = { "Cache-Control": "no-store" };
const healthTimeoutMs = 5_000;

export async function healthResponse(probe: () => Promise<void>) {
  let timeout: ReturnType<typeof setTimeout> | undefined;
  try {
    const deadline = new Promise<never>((_, reject) => {
      timeout = setTimeout(() => reject(new Error("Prazo do health excedido.")), healthTimeoutMs);
    });
    await Promise.race([probe(), deadline]);
    return Response.json({ status: "ok" }, { headers });
  } catch {
    return Response.json({ status: "unavailable" }, { status: 503, headers });
  } finally {
    clearTimeout(timeout);
  }
}
