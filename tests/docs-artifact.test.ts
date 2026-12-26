import assert from "node:assert/strict";
import { mkdir, mkdtemp, rm, symlink, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import test from "node:test";
import { checkLinks } from "../docs-site/.vitepress/check-links.mts";

async function withArtifact(run: (dir: string) => Promise<void>) {
  const dir = await mkdtemp(join(tmpdir(), "rd-docs-test-"));
  try { await run(dir); } finally { await rm(dir, { recursive: true, force: true }); }
}
const validate = (outDir: string) => checkLinks({ outDir, site: { base: "/" }, cleanUrls: false });

test("documentação valida página, âncora e arquivo estático", () => withArtifact(async dir => {
  await mkdir(join(dir, "evidencias"));
  await writeFile(join(dir, "index.html"), '<a href="guia.html#escopo">Guia</a><a href="/evidencias/dados.json">Dados</a><img src="/evidencias/capa.png"><script src="/evidencias/app.js"></script>');
  await writeFile(join(dir, "guia.html"), '<h1 id="escopo">Escopo</h1><a href="https://example.org/externo">Fonte</a>');
  await writeFile(join(dir, "evidencias/dados.json"), "{}");
  await writeFile(join(dir, "evidencias/capa.png"), Buffer.from("imagem"));
  await writeFile(join(dir, "evidencias/app.js"), "void 0;");
  await validate(dir);
  await rm(join(dir, "evidencias/capa.png"));
  await assert.rejects(validate(dir), /evidencias\/capa\.png/);
}));

test("documentação rejeita arquivo sensível e não revela conteúdo de credencial", () => withArtifact(async dir => {
  await writeFile(join(dir, "index.html"), "<h1>Demo</h1>");
  await writeFile(join(dir, ".env.local"), "variavel=teste");
  await assert.rejects(validate(dir), /Arquivo não permitido.*\.env\.local/);
  await rm(join(dir, ".env.local"));
  const fakeKey = "gsk_" + "x".repeat(24);
  await writeFile(join(dir, "evidence.json"), JSON.stringify({ key: fakeKey }));
  await assert.rejects(validate(dir), error => error instanceof Error &&
    error.message.includes("evidence.json") && !error.message.includes(fakeKey));
  await rm(join(dir, "evidence.json"));
  await symlink("index.html", join(dir, "alias.html"));
  await assert.rejects(validate(dir), /Arquivo não permitido.*alias\.html/);
}));
