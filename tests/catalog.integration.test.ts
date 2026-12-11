import assert from "node:assert/strict";
import { execFile } from "node:child_process";
import { randomBytes } from "node:crypto";
import { mkdtemp, readFile, rm, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { test } from "node:test";
import { fileURLToPath } from "node:url";
import { promisify } from "node:util";
import { Pool } from "pg";
import { parseBatch } from "../src/server/catalog/contract.ts";
import type { exportCatalog } from "../src/server/catalog/repository.ts";

const execute = promisify(execFile);
const cli = fileURLToPath(new URL("../scripts/catalog.ts", import.meta.url));
const fixturePath = fileURLToPath(new URL("../data/fixtures/catalogo-sintetico.json", import.meta.url));
const fixture = parseBatch(fixturePath, JSON.parse(await readFile(fixturePath, "utf8"))).records;
const initialRevision = "sintetica-1";
const removedRevision = "sintetica-2";
type ExportedCatalog = NonNullable<Awaited<ReturnType<typeof exportCatalog>>>;

test("catálogo em PostgreSQL 17", async (context) => {
  const connectionString = process.env.TEST_DATABASE_URL;
  assert.ok(connectionString, "Defina TEST_DATABASE_URL para um PostgreSQL 17 de teste com permissão CREATE DATABASE.");
  const admin = new Pool({ connectionString, connectionTimeoutMillis: 5_000 });
  const dbName = `rd_catalog_${randomBytes(8).toString("hex")}`;
  const directory = await mkdtemp(join(tmpdir(), "recomendrive-catalog-"));
  let created = false;
  let db: Pool | undefined;
  context.after(async () => {
    try {
      await db?.end();
      if (created) await admin.query(`DROP DATABASE "${dbName}"`);
    } finally {
      await admin.end();
      await rm(directory, { recursive: true, force: true });
    }
  });

  const { rows: [server] } = await admin.query("SHOW server_version_num");
  assert.match(server.server_version_num, /^17\d{4}$/);
  await admin.query(`CREATE DATABASE "${dbName}"`);
  created = true;
  const dbUrl = new URL(connectionString);
  dbUrl.pathname = `/${dbName}`;
  const database = db = new Pool({ connectionString: dbUrl.href });

  function run(...args: string[]) {
    return execute(process.execPath, [cli, ...args], {
      env: { ...process.env, DATABASE_URL_UNPOOLED: dbUrl.href },
      timeout: 15_000,
    });
  }
  async function catalog(revision?: string) {
    const result = await run("export", ...(revision ? ["--revision", revision] : []));
    return JSON.parse(result.stdout) as ExportedCatalog;
  }
  async function batchFile(name: string, data: object) {
    const path = join(directory, `${name}.json`);
    await writeFile(path, JSON.stringify({ schemaVersion: 1, ...data }));
    return path;
  }
  async function counts() {
    const { rows: [result] } = await database.query(`SELECT
      (SELECT count(*)::int FROM catalog_revisions) AS revisions,
      (SELECT count(*)::int FROM catalog_publication) AS publications,
      (SELECT count(*)::int FROM catalog_models) AS models,
      (SELECT count(*)::int FROM catalog_versions) AS versions,
      (SELECT count(*)::int FROM catalog_sources) AS sources,
      (SELECT count(*)::int FROM catalog_evidence) AS evidence,
      (SELECT count(*)::int FROM catalog_media) AS media`);
    return result;
  }

  await context.test("aplica e repete a migração em banco vazio", async () => {
    await run("migrate");
    await run("migrate");
    assert.deepEqual(await counts(), { revisions: 0, publications: 0, models: 0, versions: 0, sources: 0, evidence: 0, media: 0 });
    await assert.rejects(run("export"), { code: 1, stderr: /Nenhuma revisão publicada/ });
  });

  await context.test("dry-run válido preserva o banco e inválido aponta campo, referência e duplicata", async () => {
    const empty = await counts();
    const { stdout } = await run("import", fixturePath, "--revision", initialRevision, "--dry-run");
    assert.deepEqual(JSON.parse(stdout), { status: "valid", revision: initialRevision, publishedRevision: null });
    assert.deepEqual(await counts(), empty);

    const invalid = await batchFile("invalido", {
      ...fixture,
      models: [...fixture.models, fixture.models[0]],
      versions: fixture.versions.map((item, index) => index === 0 ? { ...item, modelYear: 0 } : item),
      media: [{ ...fixture.media[1], sourceId: "fonte-inexistente" }],
    });
    let errorOutput = "";
    await assert.rejects(run("import", invalid, "--revision", initialRevision, "--dry-run"), (error: Error & { code: number; stderr: string }) => {
      assert.equal(error.code, 1);
      assert.ok(error.stderr.includes(invalid));
      assert.match(error.stderr, /versions\[0\]\.modelYear/);
      assert.match(error.stderr, /media\[0\]\.sourceId:.*inexistente/);
      assert.match(error.stderr, /models\[1\]\.id: chave duplicada/);
      errorOutput = error.stderr;
      return true;
    });
    await assert.rejects(run("import", invalid, "--revision", initialRevision), { code: 1, stderr: errorOutput });
    assert.deepEqual(await counts(), empty);
  });

  await context.test("rejeita arquivos com UTF-8 inválido antes de alterar o catálogo", async () => {
    const empty = await counts();
    const path = join(directory, "utf8-invalido.json");
    const sources = [{ ...fixture.sources[0], title: "Fonte UTF-8" }];
    const invalid = Buffer.from(`{\n"schemaVersion": 1,\n"sources": ${JSON.stringify(sources)}\n}`);
    invalid[invalid.indexOf("Fonte UTF-8")] = 0xff;
    await writeFile(path, invalid);

    for (const args of [["--dry-run"], []]) {
      await assert.rejects(run("import", path, "--revision", initialRevision, ...args), {
        code: 1,
        stderr: /utf8-invalido\.json: linha 3:.*UTF-8 válido/,
      });
      assert.deepEqual(await counts(), empty);
    }
  });

  await context.test("rejeita URLs que o PostgreSQL não armazena fielmente nos dois modos", async () => {
    const empty = await counts();
    const path = await batchFile("urls-invalidas", {
      ...fixture,
      sources: [{ ...fixture.sources[0], url: "https://example.invalid/a\u0000b" }, ...fixture.sources.slice(1)],
      media: [{ ...fixture.media[0], url: "https://example.invalid/a\ud800b" }],
    });
    for (const args of [["--dry-run"], []]) {
      await assert.rejects(run("import", path, "--revision", initialRevision, ...args), {
        code: 1,
        stderr: /sources\[0\]\.url:.*Unicode[^\n]*\n[^\n]*media\[0\]\.url:.*Unicode/,
      });
      assert.deepEqual(await counts(), empty);
    }
  });

  await context.test("detecta colisões Unicode de identidade e seleção nos dois modos", async () => {
    const [model] = fixture.models;
    const [version] = fixture.versions;
    const price = fixture.evidence.find((item) => item.field === "price" && item.selected);
    const energy = fixture.evidence.find((item) => item.field === "consumption" && item.selected);
    assert.ok(price && energy);
    const file = await batchFile("duplicatas-unicode", {
      ...fixture,
      models: [model, { ...model, name: "Café", id: "cafe-um" }, { ...model, name: "Cafe\u0301", id: "cafe-dois" }],
      versions: [...fixture.versions,
        { ...version, trim: "Série", id: "serie-um" }, { ...version, trim: "Se\u0301rie", id: "serie-dois" }],
      evidence: [
        { ...price, region: "Café", id: "preco-um" }, { ...price, region: "Cafe\u0301", id: "preco-dois" },
        { ...energy, protocol: "Café", id: "energia-um" }, { ...energy, protocol: "Cafe\u0301", id: "energia-dois" },
      ],
    });
    const empty = await counts();
    for (const args of [["--dry-run"], []]) {
      await assert.rejects(run("import", file, "--revision", initialRevision, ...args), (error: Error & { code: number; stderr: string }) => {
        assert.equal(error.code, 1);
        assert.match(error.stderr, /models\[2\]\.name:.*cafe-um/);
        assert.match(error.stderr, /versions\[3\]\.id:.*serie-um/);
        assert.match(error.stderr, /evidence\[1\]\.selected:.*preco-um/);
        assert.match(error.stderr, /evidence\[3\]\.selected:.*energia-um/);
        return true;
      });
      assert.deepEqual(await counts(), empty);
    }
  });

  await context.test("publica e reimporta sem alterar IDs, contagens ou data da revisão", async () => {
    const { stdout } = await run("import", fixturePath, "--revision", initialRevision);
    assert.equal(JSON.parse(stdout).status, "published");
    const original = await catalog();
    assert.deepEqual(original.sources.toSorted((a, b) => a.id.localeCompare(b.id)),
      fixture.sources.toSorted((a, b) => a.id.localeCompare(b.id)));
    assert.deepEqual(original.evidence.toSorted((a, b) => a.id.localeCompare(b.id)),
      fixture.evidence.toSorted((a, b) => a.id.localeCompare(b.id)));
    const initialCounts = await counts();
    const equivalent = await batchFile("reordenado", { ...fixture, evidence: [...fixture.evidence].reverse() });
    for (const file of [fixturePath, equivalent]) {
      const result = await run("import", file, "--revision", initialRevision);
      assert.deepEqual(JSON.parse(result.stdout), { status: "unchanged", revision: initialRevision, publishedRevision: initialRevision });
    }
    assert.deepEqual(await counts(), initialCounts);
    assert.deepEqual(await catalog(), original);

    const different = await batchFile("conteudo-diferente", { ...fixture, media: [] });
    for (const args of [[], ["--dry-run"]]) {
      await assert.rejects(run("import", different, "--revision", initialRevision, ...args), { code: 1, stderr: /revisão incompatível/ });
    }
    assert.deepEqual(await counts(), initialCounts);
  });

  await context.test("o banco protege chaves, vínculos e domínios", async () => {
    const evidenceId = "exemplo-lista-base";
    const args = [initialRevision, evidenceId];
    await assert.rejects(database.query("UPDATE catalog_evidence SET source_id = 'ausente' WHERE revision_id = $1 AND id = $2", args),
      { code: "23503", constraint: "catalog_evidence_source_fk" });
    await assert.rejects(database.query("UPDATE catalog_evidence SET model_year = 2027 WHERE revision_id = $1 AND id = $2", args),
      { code: "23503", constraint: "catalog_evidence_version_year_fk" });
    await assert.rejects(database.query("UPDATE catalog_evidence SET amount_cents = -1 WHERE revision_id = $1 AND id = $2", args),
      { code: "23514", constraint: "catalog_evidence_price" });
    await assert.rejects(database.query("UPDATE catalog_evidence SET selected = true WHERE revision_id = $1 AND id = 'exemplo-velocidade-imprensa'", [initialRevision]),
      { code: "23505", constraint: "catalog_evidence_selected_field" });
    await assert.rejects(database.query("UPDATE catalog_evidence SET condition = NULL WHERE revision_id = $1 AND id = 'exemplo-aceleracao-fabrica'", [initialRevision]),
      { code: "23514", constraint: "catalog_evidence_performance_condition" });
    await assert.rejects(database.query(`INSERT INTO catalog_models (revision_id, id, make, name)
      VALUES ($1, 'outro-id', 'MONTADORA EXEMPLO', 'vetor')`, [initialRevision]),
      { code: "23505", constraint: "catalog_model_identity" });
    await database.query(`INSERT INTO catalog_models (revision_id, id, make, name)
      VALUES ($1, 'cafe-sql', 'Montadora Exemplo', 'Café')`, [initialRevision]);
    try {
      await assert.rejects(database.query(`INSERT INTO catalog_models (revision_id, id, make, name)
        VALUES ($1, 'cafe-duplicado', 'Montadora Exemplo', $2)`, [initialRevision, "Cafe\u0301"]),
        { code: "23505", constraint: "catalog_model_identity" });
    } finally {
      await database.query("DELETE FROM catalog_models WHERE revision_id = $1 AND id = 'cafe-sql'", [initialRevision]);
    }
    for (const field of ["transmission_type", "availability", "body_style", "propulsion", "energy_carrier"]) {
      await assert.rejects(database.query(`UPDATE catalog_evidence
        SET field = $2, normalized_value = '"inventado"'::jsonb, selected = false
        WHERE revision_id = $1 AND id = 'exemplo-carroceria-base'`, [initialRevision, field]),
        { code: "23514", constraint: "catalog_evidence_category_domain" });
    }
    await assert.rejects(database.query("UPDATE catalog_media SET version_id = 'ausente' WHERE revision_id = $1", [initialRevision]),
      { code: "23503", constraint: "catalog_media_version_fk" });
  });

  await context.test("rollback integral mesmo quando a falha ocorre após atualizar o ponteiro", async () => {
    const original = await catalog();
    const beforeCounts = await counts();
    const retry = await batchFile("rollback", {
      sources: [{ ...fixture.sources[0], title: "Alteração que sofrerá rollback" }],
    });
    await database.query(`CREATE FUNCTION fail_after_catalog_writes() RETURNS trigger LANGUAGE plpgsql AS $$
      BEGIN
        IF NOT EXISTS (SELECT FROM catalog_evidence WHERE revision_id = NEW.revision_id)
           OR NOT EXISTS (SELECT FROM catalog_media WHERE revision_id = NEW.revision_id) THEN
          RAISE EXCEPTION 'a injeção ocorreu cedo demais';
        END IF;
        RAISE check_violation USING CONSTRAINT = 'rollback_injetado';
      END;
      $$;
      CREATE TRIGGER catalog_publication_rollback AFTER UPDATE ON catalog_publication
      FOR EACH ROW EXECUTE FUNCTION fail_after_catalog_writes();`);
    try {
      const valid = await run("import", retry, "--revision", removedRevision, "--dry-run");
      assert.equal(JSON.parse(valid.stdout).status, "valid");
      await assert.rejects(run("import", retry, "--revision", removedRevision), { code: 1, stderr: /23514, rollback_injetado/ });
    } finally {
      await database.query("DROP TRIGGER catalog_publication_rollback ON catalog_publication; DROP FUNCTION fail_after_catalog_writes()");
    }
    assert.deepEqual(await counts(), beforeCounts);
    assert.deepEqual(await catalog(), original);
    await assert.rejects(run("export", "--revision", removedRevision), { code: 1, stderr: /inexistente/ });
  });

  await context.test("desativa versão e mídia, preserva omissões e exporta o histórico com fontes", async () => {
    const original = await catalog();
    const retired = fixture.versions[0];
    const hidden = fixture.media[1];
    const price = fixture.evidence.find((item) => item.id === "exemplo-lista-plus")!;
    const file = await batchFile("desativacao", {
      versions: [{ ...retired, active: false }],
      media: [{ ...hidden, active: false }],
      evidence: [{ ...price, amountCents: 10_199_000, rawValue: "R$ 101.990,00" }],
    });
    const { stdout } = await run("import", file, "--revision", removedRevision);
    assert.equal(JSON.parse(stdout).status, "published");
    const current = await catalog();
    assert.equal(current.revision.id, removedRevision);
    assert.equal(current.revision.parentId, original.revision.id);
    assert.deepEqual(current.versions.filter((item) => item.active).map((item) => item.id), [fixture.versions[1].id]);
    const activeMedia = await database.query(`SELECT m.id FROM catalog_media m JOIN catalog_versions v
      ON m.revision_id = v.revision_id AND m.version_id = v.id
      WHERE m.revision_id = $1 AND m.active AND v.active`, [removedRevision]);
    assert.equal(activeMedia.rowCount, 0);
    assert.equal(current.media.find((item) => item.id === hidden.id)?.active, false);
    assert.equal(current.media.find((item) => item.id === fixture.media[0].id)?.active, true);
    assert.deepEqual(current.sources, original.sources);
    assert.deepEqual(current.models, original.models);
    assert.equal(current.evidence.length, original.evidence.length);
    assert.equal(current.evidence.find((item) => item.id === price.id)?.amountCents, 10_199_000);
    const prices = current.evidence.filter((item) => item.field === "price" && item.versionId === retired.id);
    assert.deepEqual(prices.map((item) => item.priceType).sort(), ["fipe", "list", "offer"]);
    assert.deepEqual(await catalog(initialRevision), original);

    const repeat = await run("import", fixturePath, "--revision", initialRevision);
    assert.equal(JSON.parse(repeat.stdout).publishedRevision, removedRevision);
    assert.deepEqual(await catalog(), current);
  });

  await context.test("serializa publicações concorrentes e conserva as duas alterações", async () => {
    const revisions = ["sintetica-concorrente-a", "sintetica-concorrente-b"];
    const files = await Promise.all(revisions.map((id) => batchFile(id, {
      sources: [{ ...fixture.sources[0], id, url: `https://example.invalid/${id}` }],
    })));
    await Promise.all(files.map((file, index) => run("import", file, "--revision", revisions[index])));
    const current = await catalog();
    assert.ok(revisions.includes(current.revision.id));
    assert.equal(current.revision.parentId, revisions.find((id) => id !== current.revision.id));
    assert.ok(revisions.every((id) => current.sources.some((source) => source.id === id)));
  });
});
