import { put } from "@vercel/blob";
import { createHash } from "node:crypto";
import { readFile } from "node:fs/promises";
import { parseArgs } from "node:util";
import { approvedShowrooms, dolphinMini, indexShowrooms, publicBlobOrigin, showroomBatch, showroomPath, type ShowroomFile } from "../../src/server/catalog/showroom-manifest.ts";

function checkBytes(data: Uint8Array, file: ShowroomFile) {
  const hash = createHash("sha256").update(data).digest("hex");
  if (data.byteLength !== file.bytes || hash !== file.sha256) throw new Error(`Bytes ou SHA-256 divergentes para ${file.id}.`);
}

async function verify(url: string, origin: string, file: ShowroomFile) {
  const response = await fetch(url, { headers: { Origin: origin }, redirect: "error", cache: "no-store", signal: AbortSignal.timeout(20_000) });
  if (response.status === 404) {
    await response.body?.cancel();
    return false;
  }
  const mime = response.headers.get("content-type")?.split(";")[0].trim();
  const cors = response.headers.get("access-control-allow-origin");
  if (response.status !== 200 || mime !== file.mime || (cors !== "*" && cors !== origin)) {
    await response.body?.cancel();
    throw new Error(`${file.id}: HTTP ${response.status}, MIME ${mime ?? "ausente"}, CORS ${cors ?? "ausente"}.`);
  }
  checkBytes(new Uint8Array(await response.arrayBuffer()), file);
  console.error(`${file.id}: HTTP 200 · ${mime} · CORS ${cors} · ${file.bytes} bytes · SHA-256 ${file.sha256}`);
  return true;
}

async function main() {
  const { values, positionals } = parseArgs({ options: {
    "check-local": { type: "boolean" }, "verify-only": { type: "boolean" }, "asset": { type: "string" },
  }, allowPositionals: true });
  indexShowrooms(approvedShowrooms);
  const asset = approvedShowrooms.find(item => item.assetId === (values.asset ?? dolphinMini.assetId));
  if (!asset) throw new Error("Ativo não aprovado no registro 3D.");
  const files = [asset.glb, asset.cover];
  if (positionals.length !== 2 || (values["check-local"] && values["verify-only"])) {
    throw new Error("Use showroom:stage <GLB> <JPEG> [--asset ID] [--check-local | --verify-only].");
  }
  const assets = await Promise.all(files.map(async (file, i) => {
    const data = await readFile(positionals[i]);
    checkBytes(data, file);
    return { file, data };
  }));
  if (values["check-local"]) {
    for (const { file } of assets) console.log(`${file.id}: ${file.bytes} bytes · SHA-256 ${file.sha256}`);
    return;
  }

  const blobOrigin = publicBlobOrigin(process.env.RD14_BLOB_ORIGIN);
  const previewOrigin = process.env.RD14_PREVIEW_ORIGIN;
  if (!blobOrigin || !previewOrigin || URL.parse(previewOrigin)?.origin !== previewOrigin || !previewOrigin.startsWith("https://")) {
    throw new Error("Defina RD14_BLOB_ORIGIN e RD14_PREVIEW_ORIGIN com as origens HTTPS do Blob público e do deploy de Preview.");
  }
  const token = process.env.BLOB_READ_WRITE_TOKEN;
  if (!values["verify-only"] && !token) throw new Error("Configure BLOB_READ_WRITE_TOKEN no ambiente de manutenção.");
  if (!values["verify-only"] && token?.split("_")[3]?.toLowerCase() !== new URL(blobOrigin).hostname.split(".")[0]) {
    throw new Error("O token de escrita não corresponde ao Blob configurado.");
  }

  for (const { file, data } of assets) {
    const path = showroomPath(file, asset);
    const url = blobOrigin + path;
    if (await verify(url, previewOrigin, file)) continue;
    if (values["verify-only"]) throw new Error(`Objeto ausente: ${file.id}.`);
    try {
      const result = await put(path.slice(1), data, {
        token, access: "public", contentType: file.mime, addRandomSuffix: false, allowOverwrite: false,
        abortSignal: AbortSignal.timeout(30_000),
      });
      if (result.url !== url) throw new Error("O token de escrita não corresponde ao Blob configurado.");
    } catch (error) {
      // A concurrent upload or a dropped response may have left the object available.
      if (await verify(url, previewOrigin, file)) continue;
      throw error;
    }
    if (!(await verify(url, previewOrigin, file))) throw new Error(`Objeto indisponível após upload: ${file.id}.`);
  }

  console.log(JSON.stringify(showroomBatch(blobOrigin, asset), null, 2));
}

main().catch(error => {
  console.error(error instanceof Error ? error.message : "Falha ao preparar a mídia do showroom.");
  process.exitCode = 1;
});
