import type { CatalogRecords } from "./contract.ts";
import { catalogId, catalogUrl } from "./text.ts";

export type ShowroomManifest = {
  assetId: string;
  versionId: string;
  catalogBase: string;
  revision: string;
  approval: { by: string; date: string };
  sourceId: string;
  credits: { title: string; author: string; sourceUrl: string; license: string; licenseUrl: string; changes: string; differences: string };
  compatibilityNotes: string;
  detailBudget?: { rationale: string; evidenceUrl: string };
  cover: { id: string; sha256: string; bytes: number; mime: "image/jpeg"; extension: "jpg"; width: number; height: number };
  glb: { id: string; sha256: string; bytes: number; mime: "model/gltf-binary"; extension: "glb"; triangles: number; maxTextureSize: number; requiredExtension: "KHR_draco_mesh_compression" };
};

export const SHOWROOM_TRIANGLE_TARGET = 120_000;
export const SHOWROOM_TRIANGLE_CAP = 150_000;

export const dolphinMini = {
  assetId: "dolphin-mini-gs-br-2027-exterior",
  versionId: "byd-dolphin-mini-g1-2027-gs-38-88-kwh",
  catalogBase: "rd-11-br-1",
  revision: "r04",
  approval: { by: "gabrielcrzojo", date: "2026-12-22" },
  sourceId: "sketchfab-dolphin-mini-tonielpro520",
  credits: {
    title: "2024 BYD Dolphin Mini",
    author: "tonielpro520",
    sourceUrl: "https://sketchfab.com/3d-models/2024-byd-dolphin-mini-c4a97baaadda487faa7ed90ecd1b057d",
    license: "CC BY 4.0",
    licenseUrl: "https://creativecommons.org/licenses/by/4.0/",
    changes: "RecomenDrive adaptou o exterior para o GS brasileiro 2027 e renderizou o pôster em estúdio.",
    differences: "Vidros opacos, rodas e inscrições reconstruídas e flancos dos pneus lisos.",
  },
  compatibilityNotes: "Exterior do Dolphin Mini GS brasileiro, ano-modelo 2027, com cinco lugares.",
  cover: {
    id: "dolphin-mini-gs-br-2027-exterior-cover",
    sha256: "85c0e4410bd12e9ca656ed3a12e1c9a3c4837c6a630390d05407606156d3b86d",
    bytes: 86_760,
    mime: "image/jpeg",
    extension: "jpg",
    width: 1000,
    height: 620,
  },
  glb: {
    id: "dolphin-mini-gs-br-2027-exterior-glb",
    sha256: "a45edd9a0fc7523dad14671b53df455879b4388eb656c6087c377418df6fadbc",
    bytes: 1_167_412,
    mime: "model/gltf-binary",
    extension: "glb",
    triangles: 113_907,
    maxTextureSize: 2048,
    requiredExtension: "KHR_draco_mesh_compression",
  },
} as const satisfies ShowroomManifest;

// Approved visually on 2026-12-26; publication still requires a reviewed
// catalogue revision and the per-environment Blob origin.
export const dolphinMiniGl = {
  assetId: "dolphin-mini-gl-br-2027-exterior",
  versionId: "byd-dolphin-mini-g1-2027-gl-30-08-kwh",
  catalogBase: dolphinMini.catalogBase,
  revision: "r13",
  approval: { by: "gabrielcrzojo", date: "2026-12-26" },
  sourceId: dolphinMini.sourceId,
  credits: {
    title: dolphinMini.credits.title,
    author: dolphinMini.credits.author,
    sourceUrl: dolphinMini.credits.sourceUrl,
    license: dolphinMini.credits.license,
    licenseUrl: dolphinMini.credits.licenseUrl,
    changes: "RecomenDrive adaptou o exterior para o GL brasileiro 2027: rodas reconstruídas, emblemas, divisórias, pintura, textura procedural de pneus e fechamento da parte inferior.",
    differences: "Vidros opacos, roda e pneu reconstruídos por referência, emblemas e parte inferior simplificados; não é escaneamento.",
  },
  compatibilityNotes: "Exterior do Dolphin Mini GL brasileiro, ano-modelo 2027, cinco lugares, bateria de 30,08 kWh.",
  detailBudget: {
    rationale: "Preservação da lataria e dos vidros reduz o maior erro relatado pelo simplificador na pintura de 1,786 mm para 0,348 mm, comparada à variante balanceada com tangentes.",
    evidenceUrl: "https://github.com/gabrielcrzojo/RecomenDrive/issues/48#issuecomment-8104533832",
  },
  cover: {
    id: "dolphin-mini-gl-br-2027-exterior-cover",
    sha256: "2aeb944f492bceb4c5da0d3962e9cf66a7815b25b686d312cd8697f5ef94041f",
    bytes: 81_950,
    mime: "image/jpeg",
    extension: "jpg",
    width: 1000,
    height: 620,
  },
  glb: {
    id: "dolphin-mini-gl-br-2027-exterior-glb",
    sha256: "f0d7e8b71aa4b9cf7dc616de82e88e6f3e1e7b6065316096f99477293e4ea456",
    bytes: 2_018_224,
    mime: "model/gltf-binary",
    extension: "glb",
    triangles: 142_664,
    maxTextureSize: 2048,
    requiredExtension: "KHR_draco_mesh_compression",
  },
} as const satisfies ShowroomManifest;

// Only reviewed, immutable assets belong here. Candidates remain offline.
export const approvedShowrooms: readonly ShowroomManifest[] = [dolphinMini, dolphinMiniGl];
export type ShowroomFile = ShowroomManifest["cover"] | ShowroomManifest["glb"];

export function showroomPath(file: ShowroomFile, asset: ShowroomManifest = dolphinMini) {
  return `/showroom/${asset.assetId}/${file.sha256}.${file.extension}`;
}

export function indexShowrooms(manifests: readonly ShowroomManifest[]) {
  const byVersion = new Map<string, ShowroomManifest>();
  const assetIds = new Set<string>();
  const fileIds = new Set<string>();
  const sources = new Map<string, string>();
  const validId = (id: string) => catalogId.safeParse(id).success;
  const secureUrl = (url: string) => catalogUrl.safeParse(url).success && url.startsWith("https://");
  const positive = (n: number) => Number.isSafeInteger(n) && n > 0;
  for (const asset of manifests) {
    if (!validId(asset.assetId) || !validId(asset.versionId) || !validId(asset.sourceId)
      || !asset.approval.by.trim() || !/^\d{4}-\d{2}-\d{2}$/.test(asset.approval.date)
      || !validId(asset.catalogBase) || !validId(asset.revision)
      || !asset.compatibilityNotes.trim() || !secureUrl(asset.credits.sourceUrl) || !secureUrl(asset.credits.licenseUrl)
      || Object.values(asset.credits).some(value => !value.trim())
      || byVersion.has(asset.versionId) || assetIds.has(asset.assetId)) {
      throw new Error("Identidade ou aceite inválido no manifesto 3D.");
    }
    const source = JSON.stringify([asset.credits.sourceUrl, asset.credits.title, asset.credits.author]);
    const prior = sources.get(asset.sourceId);
    if (prior !== undefined && prior !== source) throw new Error("Fonte divergente no manifesto 3D.");
    sources.set(asset.sourceId, source);
    if (asset.cover.mime !== "image/jpeg" || asset.cover.extension !== "jpg"
      || asset.glb.mime !== "model/gltf-binary" || asset.glb.extension !== "glb"
      || asset.glb.requiredExtension !== "KHR_draco_mesh_compression") {
      throw new Error("Formato ou decoder não suportado no manifesto 3D.");
    }
    for (const file of [asset.cover, asset.glb]) {
      if (!validId(file.id) || fileIds.has(file.id) || !/^[a-f0-9]{64}$/.test(file.sha256) || !positive(file.bytes)) {
        throw new Error("Arquivo inválido ou duplicado no manifesto 3D.");
      }
      fileIds.add(file.id);
    }
    const detail = asset.detailBudget;
    if (asset.glb.triangles > SHOWROOM_TRIANGLE_TARGET
      && (!detail?.rationale.trim() || !secureUrl(detail.evidenceUrl))) {
      throw new Error("Orçamento detalhado exige justificativa e evidência no manifesto.");
    }
    if (asset.glb.bytes > 4_000_000 || !positive(asset.glb.triangles) || asset.glb.triangles > SHOWROOM_TRIANGLE_CAP
      || !positive(asset.glb.maxTextureSize) || asset.glb.maxTextureSize > 2048
      || !positive(asset.cover.width) || !positive(asset.cover.height)
      || Math.max(asset.cover.width, asset.cover.height) > 2048) {
      throw new Error("Orçamento 3D excedido ou inválido no manifesto.");
    }
    byVersion.set(asset.versionId, asset);
    assetIds.add(asset.assetId);
  }
  return { byVersion, fileIds };
}

export function publicBlobOrigin(origin: string | undefined) {
  return origin && /^https:\/\/[a-z0-9-]+\.public\.blob\.vercel-storage\.com$/.test(origin) ? origin : undefined;
}

export function showroomOrigin() {
  if (process.env.VERCEL_ENV === "preview") return publicBlobOrigin(process.env.RD14_BLOB_ORIGIN);
  if (process.env.VERCEL_ENV === "production") return publicBlobOrigin(process.env.RD19_PRODUCTION_BLOB_ORIGIN);
}

export function showroomBatch(origin: string, asset: ShowroomManifest = dolphinMini) {
  const { sourceId, versionId, credits } = asset;
  return {
    schemaVersion: 1,
    sources: [{ id: sourceId, kind: "other", url: credits.sourceUrl, title: credits.title, publisher: credits.author }],
    media: (["cover", "glb"] as const).map(kind => ({
      id: asset[kind].id, versionId, sourceId, kind, url: origin + showroomPath(asset[kind], asset),
      active: true, reviewStatus: "verified" as const,
      compatibilityNotes: asset.compatibilityNotes + " " + credits.differences,
    })),
  } satisfies { schemaVersion: 1 } & Pick<CatalogRecords, "sources" | "media">;
}
