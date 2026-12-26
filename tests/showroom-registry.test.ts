import assert from "node:assert/strict";
import { test } from "node:test";
import { approvedShowrooms, dolphinMini, dolphinMiniGl, indexShowrooms, showroomBatch, showroomPath, type ShowroomManifest } from "../src/server/catalog/showroom-manifest.ts";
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

test("registro aprovado inclui GS e GL com hashes e créditos distintos, sem liberar mídias por associação", () => {
  assert.deepEqual(approvedShowrooms, [dolphinMini, dolphinMiniGl]);
  const media = selectVersionMedia(dolphinMini.versionId, rows(dolphinMini), origin);
  assert.equal(media?.showroom?.url, origin + showroomPath(dolphinMini.glb));
  assert.deepEqual(media?.showroom?.credits, dolphinMini.credits);
  assert.equal(selectVersionMedia(second.versionId, rows(second), origin), undefined);
  assert.equal(selectVersionMedia(dolphinMiniGl.versionId, rows(dolphinMini), origin), undefined);
  const mixed = [...rows(dolphinMini), ...rows(dolphinMiniGl)];
  const gl = selectVersionMedia(dolphinMiniGl.versionId, mixed, origin);
  assert.equal(gl?.showroom?.url, origin + showroomPath(dolphinMiniGl.glb, dolphinMiniGl));
  assert.deepEqual(gl?.showroom?.credits, dolphinMiniGl.credits);
  assert.equal(selectVersionMedia(dolphinMini.versionId, mixed, origin)?.showroom?.url, media?.showroom?.url);
  assert.notEqual(gl?.showroom?.url, media?.showroom?.url);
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

test("duas variantes derivadas da mesma fonte preservam créditos e retirada isolada", () => {
  const gl: ShowroomManifest = {
    ...second,
    sourceId: dolphinMini.sourceId,
    credits: {
      ...dolphinMini.credits,
      changes: "Derivado GL fictício para o teste",
      differences: "Acabamento GL fictício para o teste",
    },
  };
  assert.equal(indexShowrooms([dolphinMini, gl]).byVersion.size, 2);
  const select = createVersionMediaSelector([dolphinMini, gl]);
  const gsRows = rows(dolphinMini);
  const glRows = rows(gl);
  const combined = [...gsRows, ...glRows];
  const gs = select(dolphinMini.versionId, combined, origin);
  const glMedia = select(gl.versionId, combined, origin);
  assert.deepEqual(gs?.showroom?.credits, dolphinMini.credits);
  assert.deepEqual(glMedia?.showroom?.credits, gl.credits);
  assert.equal(gs?.showroom?.url, origin + showroomPath(dolphinMini.glb, dolphinMini));
  assert.equal(glMedia?.showroom?.url, origin + showroomPath(gl.glb, gl));
  assert.notEqual(gs?.showroom?.url, glMedia?.showroom?.url);
  const afterGlWithdrawal = combined.filter(row => row.id !== gl.glb.id);
  assert.deepEqual(select(dolphinMini.versionId, afterGlWithdrawal, origin), gs);
  const withdrawn = select(gl.versionId, afterGlWithdrawal, origin);
  assert.equal(withdrawn?.showroom, undefined);
  assert.deepEqual(withdrawn?.images, glMedia?.images);
});

test("orçamento detalhado é excepcional, documentado e limitado a 150 mil triângulos", () => {
  const withDetail: ShowroomManifest = {
    ...second,
    glb: { ...second.glb, triangles: 142_664 },
    detailBudget: { rationale: "Malha de lataria preservada; comparação técnica revisada", evidenceUrl: "https://example.test/evidence" },
  };
  assert.equal(indexShowrooms([dolphinMini, withDetail]).byVersion.size, 2);
  const { detailBudget, ...withoutDetail } = withDetail;
  assert.throws(() => indexShowrooms([dolphinMini, withoutDetail]));
  assert.throws(() => indexShowrooms([dolphinMini, { ...withDetail, detailBudget: { ...detailBudget!, rationale: " " } }]));
  assert.throws(() => indexShowrooms([dolphinMini, { ...withDetail, detailBudget: { ...detailBudget!, evidenceUrl: "http://example.test/evidence" } }]));
  assert.doesNotThrow(() => indexShowrooms([dolphinMini, { ...withDetail, glb: { ...withDetail.glb, triangles: 150_000 } }]));
  assert.throws(() => indexShowrooms([dolphinMini, { ...withDetail, glb: { ...withDetail.glb, triangles: 150_001 } }]));
  assert.throws(() => indexShowrooms([dolphinMini, { ...withDetail, glb: { ...withDetail.glb, bytes: 4_000_001 } }]));
  assert.throws(() => indexShowrooms([dolphinMini, { ...withDetail, glb: { ...withDetail.glb, maxTextureSize: 2049 } }]));
});
