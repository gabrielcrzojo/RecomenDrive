import { z } from "zod";
import type { VersionMedia } from "../../versions/contract.ts";
import { mediaKinds } from "./domain.ts";
import { catalogId, catalogUrl } from "./text.ts";
import { approvedShowrooms, indexShowrooms, publicBlobOrigin, showroomPath, type ShowroomManifest } from "./showroom-manifest.ts";

const publishedMedia = z.object({
  id: catalogId,
  kind: z.enum(mediaKinds),
  url: catalogUrl,
  sourceId: catalogId,
  sourceUrl: catalogUrl,
});

export function createVersionMediaSelector(manifests: readonly ShowroomManifest[]) {
  const { byVersion, fileIds } = indexShowrooms(manifests);
  return function selectVersionMedia(versionId: string, rows: unknown[], blobOrigin?: string): VersionMedia | undefined {
    const asset = byVersion.get(versionId);
    const origin = publicBlobOrigin(blobOrigin);
    const media = rows.flatMap(row => {
      const parsed = publishedMedia.safeParse(row);
      return parsed.success ? [parsed.data] : [];
    });
    const approved = (kind: "cover" | "glb") => {
      if (!origin || !asset) return;
      const file = asset[kind];
      return media.find(row => row.kind === kind && row.id === file.id
        && row.sourceId === asset.sourceId && row.sourceUrl === asset.credits.sourceUrl
        && row.url === origin + showroomPath(file, asset));
    };

    const poster = approved("cover");
    const images: VersionMedia["images"] = poster && asset ? [{ url: poster.url, kind: "cover", credits: asset.credits }] : [];
    const seen = new Set<string>();
    for (const row of media) {
      if (row.kind === "glb" || fileIds.has(row.id)) continue;
      const url = new URL(row.url);
      if (url.pathname.startsWith("/showroom/") || seen.has(url.href)) continue;
      seen.add(url.href);
      images.push({ url: row.url, kind: row.kind });
    }
    const glb = poster && approved("glb");
    if (!images.length) return;
    return { images, ...(glb && asset && { showroom: { url: glb.url, credits: asset.credits, decoder: "draco" } }) };
  };
}

export const selectVersionMedia = createVersionMediaSelector(approvedShowrooms);
