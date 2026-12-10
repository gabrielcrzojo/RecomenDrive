# Catálogo e publicação

A migração inicial para PostgreSQL 17 e os comandos de manutenção do catálogo preparam a coleta e a normalização da amostra brasileira. [RD-03](https://github.com/gabrielcrzojo/RecomenDrive/issues/3) · [Contrato em `data/`](https://github.com/gabrielcrzojo/RecomenDrive/blob/main/data/README.md) · [RD-04](https://github.com/gabrielcrzojo/RecomenDrive/issues/4)

O lote de trabalho é validado com dry-run. A aplicação faz uma nova cópia da revisão em uma transação e muda a publicação após gravar todos os registros. A cópia mantém IDs comerciais, observações concorrentes e vínculos desativados. A aplicação leitora usa o ID atual de `catalog_publication`. O exportador de manutenção também pode consultar revisões anteriores. [RF-07](./requisitos.md#rf-07)

O modelo registra identidade comercial, preço de tabela em centavos, medições de energia comparáveis, lacunas, histórico e condições de desempenho. [BR-01](./requisitos.md#br-01) · [BR-02](./requisitos.md#br-02) · [BR-05](./requisitos.md#br-05) · [BR-08](./requisitos.md#br-08) · [BR-09](./requisitos.md#br-09) · [ADR-05](./requisitos.md#adr-05)

## Verificação

`pnpm test:catalog` roda contra um banco PostgreSQL 17 vazio criado pela suíte. O teste usa a mesma interface de linha de comando da manutenção e verifica estes cenários.

| Cenário | Resultado conferido |
| --- | --- |
| Migração | Aplicação e nova execução em banco vazio. O PostgreSQL rejeita duplicidade, vínculo inexistente e valores fora dos domínios testados. |
| Dry-run | A fixture retorna `status: "valid"` com `publishedRevision: null`. Um lote inválido retorna código 1 e aponta `versions[0].modelYear`, `media[0].sourceId` e `models[1].id`. As contagens permanecem zeradas. |
| Reimportação | A primeira execução retorna `status: "published"` e a repetição retorna `status: "unchanged"`. IDs, contagens e data de publicação permanecem iguais. Conteúdo diferente com a mesma revisão retorna código 1. |
| Rollback | Um gatilho de teste retorna `23514, rollback_injetado` depois da gravação de evidências. As contagens e a revisão publicada permanecem iguais às anteriores. |
| Histórico | Após desativação, a versão e a mídia deixam o conjunto ativo. A revisão anterior continua exportável com os valores e as fontes originais. |
| Concorrência | Duas importações simultâneas são publicadas em sequência. A última revisão incorpora as duas alterações. |

- [Migração gerada pelo Drizzle](https://github.com/gabrielcrzojo/RecomenDrive/blob/main/drizzle/0000_catalog.sql).
- [Fixture sintética](https://github.com/gabrielcrzojo/RecomenDrive/blob/main/data/fixtures/catalogo-sintetico.json).
- [Exportação de exemplo com fontes sintéticas](https://github.com/gabrielcrzojo/RecomenDrive/blob/main/data/examples/catalogo-sintetico-exportado.json).
- [Testes de integração](https://github.com/gabrielcrzojo/RecomenDrive/blob/main/tests/catalog.integration.test.ts).
