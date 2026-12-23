# Catálogo e publicação

A migração inicial para PostgreSQL 17 e os comandos de manutenção do catálogo preparam a coleta e a normalização da amostra brasileira. [RD-03](https://github.com/gabrielcrzojo/RecomenDrive/issues/3) · [Dicionário do catálogo](./dicionario-catalogo.md) · [RD-04](https://github.com/gabrielcrzojo/RecomenDrive/issues/4)

O lote de trabalho é validado com dry-run. A aplicação faz uma nova cópia da revisão em uma transação e muda a publicação após gravar todos os registros. A cópia mantém IDs comerciais, observações concorrentes e vínculos desativados. A aplicação leitora usa o ID atual de `catalog_publication`. O exportador de manutenção também pode consultar revisões anteriores. [RF-07](./requisitos.md#rf-07)

O modelo registra identidade comercial, preço de tabela em centavos, medições de energia comparáveis, lacunas, histórico e condições de desempenho. [BR-01](./requisitos.md#br-01) · [BR-02](./requisitos.md#br-02) · [BR-05](./requisitos.md#br-05) · [BR-08](./requisitos.md#br-08) · [BR-09](./requisitos.md#br-09) · [ADR-05](./requisitos.md#adr-05)

A [amostra brasileira](./amostra-catalogo.md) registra a curadoria, a cobertura por campo, os IDs para triagem 3D e as evidências da revisão de teste.

## Ampliação brasileira RD-11

A [matriz da RD-11](./ampliacao-rd-11.md) registra as fontes, as lacunas e os casos de busca da revisão `rd-11-br-1`. O lote incremental pressupõe `rd-04-amostra-br-2` como revisão publicada. Use um PostgreSQL 17 isolado para evitar que o importador incorpore registros de outra publicação.

1. Em banco vazio, defina `DATABASE_URL_UNPOOLED` e [carregue a amostra RD-04](./amostra-catalogo.md#validacao-da-revisao). Guarde a exportação inicial da revisão.
2. Confira que a exportação sem `--revision` indica `rd-04-amostra-br-2` e que contém quatro modelos e seis versões ativas. Rode o dry-run abaixo. Prossiga quando retornar `valid` com `publishedRevision: "rd-04-amostra-br-2"`.
3. Publique e exporte a ampliação. Repetir o mesmo lote e ID retorna `unchanged`. Para publicar conteúdo diferente, use um novo ID. Após erro, confira o ponteiro com a exportação da revisão atual.

```sh
pnpm catalog:import data/curadoria/ampliacao-rd-11.json --revision rd-11-br-1 --dry-run
pnpm catalog:import data/curadoria/ampliacao-rd-11.json --revision rd-11-br-1
pnpm --silent catalog:export --revision rd-11-br-1 > /tmp/rd-11-br-1.json
```

A busca usa o preço de tabela conhecido com `region: "BR"`. Se faltar um valor conhecido para `BR`, a busca usa o preço de tabela conhecido sem região das revisões antigas. Ambos exigem seleção e verificação. Preço regional, FIPE e oferta ficam fora do filtro de orçamento.

## Recuperar uma publicação {#recuperacao}

Use a conexão direta de manutenção do ambiente afetado. Exporte a publicação atual e a revisão de referência. Em caso de importação rejeitada, confira se a exportação atual conserva a revisão e os registros anteriores à tentativa. O importador atualiza a publicação na mesma transação dos dados.

```sh
pnpm --silent catalog:export > "$ATUAL"
pnpm --silent catalog:export --revision "$REVISAO_DE_REFERENCIA" > "$REFERENCIA"
```

Para corrigir uma publicação já aplicada, compare as exportações por ID estável. Prepare um lote com os registros completos a corrigir. Desmarque seleções posteriores incompatíveis com `selected: false` e desative versões ou mídias inseridas por engano com `active: false`. Confirme os vínculos e as fontes no dry-run. Omitir um registro conserva o seu estado na revisão atual. Reaplicar um ID antigo com o mesmo lote retorna `unchanged` e preserva o ponteiro atual.

```sh
pnpm catalog:import "$LOTE_DE_CORRECAO" --revision "$NOVA_REVISAO" --dry-run
pnpm catalog:import "$LOTE_DE_CORRECAO" --revision "$NOVA_REVISAO"
pnpm --silent catalog:export > "$PUBLICADO"
```

Confira na última exportação o novo ID, a revisão pai e os registros corrigidos. Repita a busca e abra a ficha na mesma revisão. Se a correção envolver mídia do GS, confira também o resultado esperado na ficha e a URL do objeto vinculada. A recuperação de versão da aplicação segue a implantação do ambiente. O catálogo e a mídia têm suas próprias revisões. [Retirada da mídia](./producao-3d.md#retirar-a-midia) · [ADR-05](./requisitos.md#adr-05)

## Verificação

`pnpm test:catalog` roda contra um banco PostgreSQL 17 vazio criado pela suíte. O teste usa a mesma interface de linha de comando da manutenção e verifica estes cenários.

| Cenário | Resultado conferido |
| --- | --- |
| Migração | Aplicação e nova execução em banco vazio. O PostgreSQL rejeita vínculos inexistentes, identidades Unicode duplicadas e valores fora dos domínios de transmissão, disponibilidade, carroceria, propulsão e vetor energético. |
| Atualização da migração | Em teste local, a aplicação da migração 0001 sobre um banco com a 0000 e uma revisão sintética publicada preservou a exportação byte a byte. |
| Dry-run | A fixture retorna `status: "valid"` com `publishedRevision: null`. Um lote inválido retorna código 1 e aponta `versions[0].modelYear`, `media[0].sourceId` e `models[1].id`. As contagens permanecem zeradas. |
| Codificação | Dry-run e importação rejeitam arquivos com bytes inválidos em UTF-8 e preservam as contagens do banco. |
| Colisões Unicode | Os dois modos rejeitam grafias equivalentes em modelos, versões, regiões de preço e protocolos de energia, com o campo de cada conflito. |
| Reimportação | A primeira execução retorna `status: "published"` e a repetição retorna `status: "unchanged"`. IDs, contagens e data de publicação permanecem iguais. Conteúdo diferente com a mesma revisão retorna código 1. |
| Rollback | Um gatilho de teste retorna `23514, rollback_injetado` depois da gravação de evidências e mídia e da atualização do ponteiro. As contagens e a revisão publicada permanecem iguais às anteriores. |
| Histórico | Após desativação, a versão e a mídia deixam o conjunto ativo. A revisão anterior continua exportável com os valores e as fontes originais. |
| Concorrência | Duas importações simultâneas são publicadas em sequência. A última revisão incorpora as duas alterações. |

- [Migração gerada pelo Drizzle](https://github.com/gabrielcrzojo/RecomenDrive/blob/main/drizzle/0000_catalog.sql).
- [Migração de unicidade Unicode e domínios de evidência](https://github.com/gabrielcrzojo/RecomenDrive/blob/main/drizzle/0001_catalog_domains.sql).
- [Fixture sintética](https://github.com/gabrielcrzojo/RecomenDrive/blob/main/data/fixtures/catalogo-sintetico.json).
- [Exportação de exemplo com fontes sintéticas](https://github.com/gabrielcrzojo/RecomenDrive/blob/main/data/examples/catalogo-sintetico-exportado.json).
- [Testes de integração](https://github.com/gabrielcrzojo/RecomenDrive/blob/main/tests/catalog.integration.test.ts).
- [Execução da integração no PR #9](https://github.com/gabrielcrzojo/RecomenDrive/actions/runs/48660087183/job/149558347398#step:11:1).
