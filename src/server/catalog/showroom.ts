import { z } from "zod";
import type { VersionMedia } from "../../versions/contract.ts";
import { catalogId, catalogUrl } from "./text.ts";
import { dolphinMini, publicBlobOrigin, showroomPath } from "./showroom-manifest.ts";

const publishedMedia = z.object({
  id: catalogId,
  kind: z.enum(["cover", "photo", "glb"]),
  url: catalogUrl,
  sourceId: catalogId,
  sourceUrl: catalogUrl,
});

export function selectVersionMedia(versionId: string, rows: unknown[], previewBlobOrigin?: string): VersionMedia | undefined {
  const origin = publicBlobOrigin(previewBlobOrigin);
  const media = rows.flatMap(row => {
    const parsed = publishedMedia.safeParse(row);
    return parsed.success ? [parsed.data] : [];
  });
  const approved = (kind: "cover" | "glb") => {
    if (!origin || versionId !== dolphinMini.versionId) return;
    const file = dolphinMini[kind];
    return media.find(row => row.kind === kind && row.id === file.id
      && row.sourceId === dolphinMini.sourceId && row.sourceUrl === dolphinMini.credits.sourceUrl
      && row.url === origin + showroomPath(file));
  };

  const poster = approved("cover");
  const images: VersionMedia["images"] = media.flatMap(row => {
    if (row.kind === "glb" || row.id === dolphinMini.cover.id || new URL(row.url).pathname === showroomPath(dolphinMini.cover)) return [];
    return [{ url: row.url, kind: row.kind }];
  });
  if (poster) images.unshift({ url: poster.url, kind: "cover", credits: dolphinMini.credits });
  const glb = poster && approved("glb");
  if (!images.length) return;
  return { images, ...(glb && { showroom: { url: glb.url, credits: dolphinMini.credits, decoder: "draco" } }) };
}
