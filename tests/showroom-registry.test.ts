import assert from "node:assert/strict";
import { test } from "node:test";
import { approvedShowrooms, dolphinMini, indexShowrooms, showroomBatch, showroomPath, type ShowroomManifest } from "../src/server/catalog/showroom-manifest.ts";
import { createVersionMediaSelector, selectVersionMedia } from "../src/server/catalog/showroom.ts";

const origin = "https://rd14test.public.blob.vercel-storage.com";
// Deliberately fictitious fixture, never added to the production registry.
const second: ShowroomManifest = {
  ...dolphinMini,
  assetId: "teste-outro-exterior", versionId: "teste-outra-versao", sourceId: "teste-fonte",
  credits: { ...dolphinMini.credits, sourceUrl: "https://example.test/model", author: "Autor fictício" },
  cover: { ...dolphinMini.cover, id: "teste-capa", sha256: "a".repeat(64) },
  glb: { ...dolphinMini.glb, id: "teste-glb", sha256: "b".repeat(64) },
};
function rows(asset: ShowroomManifest) {
  return showroomBatch(origin, asset).media.map(row => ({ ...row, sourceUrl: asset.credits.sourceUrl }));
}

test("registro publicado mantém apenas GS e conserva URLs e créditos originais", () => {
  assert.deepEqual(approvedShowrooms, [dolphinMini]);
  const media = selectVersionMedia(dolphinMini.versionId, rows(dolphinMini), origin);
  assert.equal(media?.showroom?.url, origin + showroomPath(dolphinMini.glb));
  assert.deepEqual(media?.showroom?.credits, dolphinMini.credits);
  assert.equal(selectVersionMedia(second.versionId, rows(second), origin), undefined);
  assert.equal(selectVersionMedia("byd-dolphin-mini-g1-2027-gl-30-08-kwh", rows(dolphinMini), origin), undefined);
});

test("dois manifestos aprovados isolam URLs, créditos, versão e retirada de mídia", () => {
  const select = createVersionMediaSelector([dolphinMini, second]);
  const mixed = [...rows(dolphinMini), ...rows(second)];
  for (const asset of [dolphinMini, second]) {
    const media = select(asset.versionId, mixed, origin);
    assert.equal(media?.images.length, 1);
    assert.equal(media?.showroom?.url, origin + showroomPath(asset.glb, asset));
    assert.deepEqual(media?.showroom?.credits, asset.credits);
  }
  const [cover, glb] = rows(second);
  assert.equal(select(second.versionId, [glb], origin), undefined);
  assert.equal(select(second.versionId, [cover], origin)?.showroom, undefined);
  assert.equal(select(second.versionId, rows(dolphinMini), origin), undefined);
  assert.equal(select(second.versionId, mixed, undefined), undefined);
  assert.equal(select(second.versionId, mixed, "https://other.public.blob.vercel-storage.com"), undefined);
});

test("hash, fonte e capa não aprovada não liberam 3D nem contornam fallback", () => {
  const select = createVersionMediaSelector([dolphinMini, second]);
  const [cover, glb] = rows(second);
  for (const fake of [
    { ...glb, url: glb.url.replace(second.glb.sha256, "c".repeat(64)) },
    { ...glb, sourceId: "outra-fonte" },
    { ...glb, sourceUrl: "https://example.test/other" },
  ]) assert.equal(select(second.versionId, [cover, fake], origin)?.showroom, undefined);
  const unapproved = { ...cover, id: "capa-nao-aprovada" };
  const photo = { ...cover, id: "foto", kind: "photo", url: "https://example.test/photo.jpg" };
  const selected = select(second.versionId, [unapproved, glb, photo, photo], origin);
  assert.deepEqual(selected, { images: [{ url: photo.url, kind: "photo" }] });
});

test("registro não aceita identidades duplicadas ou orçamento acima do limite", () => {
  for (const other of [
    { ...second, versionId: dolphinMini.versionId },
    { ...second, assetId: dolphinMini.assetId },
    { ...second, cover: { ...second.cover, id: dolphinMini.cover.id } },
    { ...second, glb: { ...second.glb, bytes: 4_000_001 } },
    { ...second, glb: { ...second.glb, triangles: 120_001 } },
    { ...second, glb: { ...second.glb, maxTextureSize: 2049 } },
    { ...second, cover: { ...second.cover, sha256: "invalid" } },
    { ...second, approval: { by: "", date: "2026-12-26" } },
    { ...second, sourceId: dolphinMini.sourceId },
    { ...second, credits: { ...second.credits, sourceUrl: "http://example.test/model" } },
  ]) assert.throws(() => indexShowrooms([dolphinMini, other]));
});
