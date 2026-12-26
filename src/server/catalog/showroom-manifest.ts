import type { CatalogRecords } from "./contract.ts";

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
} as const;

export type ShowroomFile = typeof dolphinMini.cover | typeof dolphinMini.glb;

export function showroomPath(file: ShowroomFile) {
  return `/showroom/${dolphinMini.assetId}/${file.sha256}.${file.extension}`;
}

export function publicBlobOrigin(origin: string | undefined) {
  return origin && /^https:\/\/[a-z0-9-]+\.public\.blob\.vercel-storage\.com$/.test(origin) ? origin : undefined;
}

export function showroomOrigin() {
  if (process.env.VERCEL_ENV === "preview") return publicBlobOrigin(process.env.RD14_BLOB_ORIGIN);
  if (process.env.VERCEL_ENV === "production") return publicBlobOrigin(process.env.RD19_PRODUCTION_BLOB_ORIGIN);
}

export function showroomBatch(origin: string) {
  const { sourceId, versionId, credits } = dolphinMini;
  return {
    schemaVersion: 1,
    sources: [{ id: sourceId, kind: "other", url: credits.sourceUrl, title: credits.title, publisher: credits.author }],
    media: (["cover", "glb"] as const).map(kind => ({
      id: dolphinMini[kind].id, versionId, sourceId, kind, url: origin + showroomPath(dolphinMini[kind]),
      active: true, reviewStatus: "verified" as const,
      compatibilityNotes: "Exterior do Dolphin Mini GS brasileiro, ano-modelo 2027, com cinco lugares. " + credits.differences,
    })),
  } satisfies { schemaVersion: 1 } & Pick<CatalogRecords, "sources" | "media">;
}
