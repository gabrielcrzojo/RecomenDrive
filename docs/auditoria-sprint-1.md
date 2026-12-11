# Auditoria técnica pós-Sprint 1

**11/12/2026 · CONDITIONAL GO.** A base permite começar a RD-06. Antes de ligar a leitura à RD-07, o mantenedor deve fechar o critério de elegibilidade de uma revisão incompleta e os casos ambíguos do contrato. A revisão curada testada tem os seis IDs esperados e todos os campos obrigatórios. A auditoria não encontrou P0. O único P1 é a fronteira entre publicação administrativa e elegibilidade para recomendação.

## Revisão analisada

A `main` do GitHub estava em `adecb6c51a937c4df7a38f872145dfd471d737fa`. O checkout inicial era `chore/rd-05-triagem-piloto-3d` em `7addccbf7c11da69f2f4a0faa10215c3ded413bf`, limpo e com a mesma árvore da `main` remota. A `main` local em `40c8728` tinha um commit próprio. A branch `chore/post-sprint-1-technical-review` partiu da referência remota atualizada. As correções estão no checkout local. [Commit da main](https://github.com/gabrielcrzojo/RecomenDrive/commit/adecb6c51a937c4df7a38f872145dfd471d737fa)

A revisão cobriu requisitos e decisões, planejamento v1.2, issues #1–5, PRs #7–11, discussões e CI, fontes e dados do catálogo, código, scripts, testes e configuração versionada. Os comentários recuperados incluem a validação final da Preview em #2. A busca no GitHub retornou as cinco issues fechadas da Sprint 1 e nenhuma issue correspondente à RD-06–RD-10. [Planejamento](./planejamento.md#sprint-2) · [Validação final da Preview em #2](https://github.com/gabrielcrzojo/RecomenDrive/issues/2#issuecomment-7598768386)

## Arquitetura e qualidade

| Área | Implementação conferida | Consequência para a evolução |
| --- | --- | --- |
| Aplicação | Next.js 16.5.1 App Router, React 19.3.1, TypeScript estrito e Tailwind 4.3.5. A rota `/` é estática e o layout e a página são Server Components. `/api/health` é uma rota Node dinâmica com `no-store` e resposta reduzida ao estado. | Formulário e viewer podem hidratar apenas quando houver interação. O catálogo, as credenciais e a futura integração Groq cabem no servidor. |
| Persistência | PostgreSQL 17 com pg 8.23.1 e Drizzle 0.45.4. O pool é criado sob demanda e reutilizado por instância. O handler faz `SELECT 1`. | O catálogo pode ganhar um ponto de leitura SQL com a revisão fixada por pedido. O exportador administrativo já tem responsabilidades próprias. |
| Manutenção | O CLI valida JSON com Zod, mescla por ID, grava o snapshot e muda o ponteiro na mesma transação. O dry-run é somente leitura com snapshot consistente. Um lock serializa publicações inclusive na primeira revisão. | A gravação integral favorece histórico e rollback transacional na escala prevista. Filtragem pode aproveitar o schema atual. |
| Documentação e 3D | VitePress compila Markdown versionado em pipeline independente. O Blender roda a preparação offline. A triagem preserva fontes e hashes e os originais ficam fora do Git. | Comparação, showroom e a integração Groq dependem das próximas entregas. A UI atual funciona sem esses componentes. |

O código próprio é pequeno e coeso. O contrato de ingestão e o schema são os módulos mais densos. As regras escalares aparecem no Zod e no SQL por razões diferentes, com domínio compartilhado em `domain.ts` e testes que exercitam as duas fronteiras. A validação de identidade usa a mesma normalização Unicode do banco. Preservar esses limites tem benefício maior que consolidar tudo em uma abstração genérica. Não apareceu uso de `any` ou supressão TypeScript no código próprio revisado. As assertions localizam a fronteira de JSON, enum e chaves do contrato. A mescla usa mapas e valida referências em memória. A ordenação para o hash depende do tamanho do lote. Os inserts são paginados em 500 linhas por tabela dentro da transação. [Requisitos e ADRs](./requisitos.md) · [Repositório do catálogo](https://github.com/gabrielcrzojo/RecomenDrive/blob/adecb6c/src/server/catalog/repository.ts#L38) · [Schema](https://github.com/gabrielcrzojo/RecomenDrive/blob/adecb6c/src/server/catalog/schema.ts)

## Rastreabilidade da Sprint 1

| Issue e critério de aceite | Implementação, teste e evidência | Situação |
| --- | --- | --- |
| **RD-01 #1** · Clone limpo, instalação, lint, tipos e build em Node 24 | Stack e lockfile fixados. Passaram em cópia limpa e nos checks do PR #7 e da main. | Atendido |
| RD-01 · Rota inicial sem credenciais | `/` estática. Chromium com credenciais vazias em 320, 390 e 1.280 px. | Atendido |
| RD-01 · Site independente e links para seções | `docs:build` passou. O verificador aceitou âncora válida e rejeitou separadamente página e âncora inexistentes. | Atendido |
| RD-01 · Checks verdes e templates | Templates em `.github` e execução conferida no GitHub Actions. | Atendido |
| **RD-02 #2** · Compose com volume vazio e health 200 | PostgreSQL 17.12 descartável e inicialização do Compose com volume vazio. A suíte verificou 200 pelo TCP. | Atendido |
| RD-02 · 503 com banco indisponível ou URL ausente | Resposta JSON sanitizada e sem cache. Cobertos conexão interrompida, resposta bloqueada, prazo global e recuperação na mesma instância. | Atendido |
| RD-02 · Preview isolada sem chave de IA | Comentário final confirma 200 no deploy do merge de #8 com credencial exclusiva de Preview. O metadata atual lista `DATABASE_URL` sensível para Preview e o deploy do PR #11 está READY. | Atendido com evidência histórica de runtime |
| RD-02 · Matriz, segregação e diagnóstico | README, `.env.example` e entradas separadas no código. Os grants atuais do Neon e o health dos deploys deste corte ficam sem revalidação direta. | Atendido no repositório |
| **RD-03 #3** · Migração PostgreSQL 17 e constraints | Migração e nova execução em banco vazio. Testes de integridade e enum. `catalog:generate` não detectou alterações no schema. A atualização 0000 → 0001 sobre revisão existente tem evidência no PR #9. | Atendido |
| RD-03 · Dry-run válido sem escrita e inválido localizado | Testes da CLI em PostgreSQL checam contagens, campo, referência, duplicata, URL, Unicode e entrada malformada. | Atendido |
| RD-03 · Reimportação e rollback | Reimportação manteve IDs, publicação e data. Rollback injetado depois da atualização do ponteiro preservou o estado. Publicações simultâneas conservaram as duas alterações. | Atendido |
| RD-03 · Desativação, histórico, revisão e fontes | Testes verificam versão e mídia inativas e exportam revisão anterior com fontes. A reprodução da RD-04 também preservou a exportação anterior byte a byte. | Atendido |
| **RD-04 #4** · Lote separado, dry-run e carga de seis versões de quatro modelos | Carga reproduzida em PostgreSQL 17.12. Dry-run válido, aplicação publicada, repetição inalterada e cinco coleções iguais ao export versionado por ID. | Atendido |
| RD-04 · Preço em centavos, variante e campos obrigatórios | 84/84 campos obrigatórios, 34 fontes e 207 observações. Confirmados os preços GL e GS na fonte BYD. Os Volkswagen usam as referências históricas identificadas no relatório. | Atendido para a amostra revisada |
| RD-04 · Cobertura, lacunas e conflitos | 148/151 aplicáveis, 5 não aplicáveis. Carga dos dois Dolphin e 0–100 da Strada seguem em revisão. Referências e medições concorrentes estão preservadas. | Atendido |
| RD-04 · IDs para triagem | IDs conferidos na revisão exportada e no manifesto para o Polo Track e o Dolphin GS. | Atendido |
| **RD-05 #5** · Dois pareceres de direitos, fidelidade e integridade | Origem, licença declarada, variante, métricas e comparação por vista no manifesto. Polo reprovado por incompatibilidade. | Atendido |
| RD-05 · Piloto ou encaminhamento verificável | Hash do original Dolphin verificado. Licença CC BY 4.0 declarada no item e no arquivo. Uso autorizado pelo mantenedor como base para a RD-13. | Atendido para triagem |
| RD-05 · Reprodução e vistas | Os três GLBs foram reimportados e validados. Reexportação com threads automáticas reproduziu o SHA-256 do ensaio no ambiente de teste. Vistas autorizadas estão versionadas. | Atendido |

[RD-01 / PR #7](https://github.com/gabrielcrzojo/RecomenDrive/pull/7) · [RD-02 / PR #8](https://github.com/gabrielcrzojo/RecomenDrive/pull/8) · [RD-03 / PR #9](https://github.com/gabrielcrzojo/RecomenDrive/pull/9) · [RD-04 / PR #10](https://github.com/gabrielcrzojo/RecomenDrive/pull/10) · [RD-05 / PR #11](https://github.com/gabrielcrzojo/RecomenDrive/pull/11)

## Achados e encaminhamentos

| Prioridade e localização | Causa, evidência e impacto | Tratamento, esforço, risco e validação |
| --- | --- | --- |
| **P1 · Cobertura de publicação** · `src/server/catalog/validate.ts:104` e `:130` | O contrato permite lotes parciais e a validação verifica a consistência dos registros presentes. Um dry-run de versão ativa sem evidência retornou `valid`. A mesma validação precede a gravação efetiva. A amostra atual está completa nos campos A. Novas cargas podem tornar a recomendação inconsistente se o leitor equiparar `active` a elegibilidade. Probabilidade média ao automatizar cargas ou ampliar o catálogo. | Antes de RD-07, definir com o mantenedor onde a cobertura obrigatória é garantida. Testar ausência de preço, campo desconhecido e aplicação parcial sobre a amostra. Estimativa de 2–4 h. Risco médio se o contrato de manutenção ficar mais restritivo. |
| **P2 · Codificação da ingestão** · `scripts/catalog.ts:26` na baseline | A leitura direta como string substituía bytes inválidos antes da validação. Um lote JSON mal codificado retornou `valid` no dry-run. O operador poderia gravar texto alterado em fonte ou evidência. Probabilidade baixa, ligada a conversões de curadoria. | Corrigido com validação dos bytes antes do parse e diagnóstico com arquivo e linha. Teste em dry-run e importação com contagens preservadas. Esforço inferior a 1 h e risco baixo para arquivos UTF-8 válidos. |
| **P2 · Fixture em banco curado** · `README.md:71` e `docs/amostra-catalogo.md:78` na baseline | Os exemplos podiam ser seguidos no mesmo banco e o merge preserva IDs omitidos. Dados sintéticos continuariam ativos junto da amostra. Probabilidade média no primeiro setup. | Documentados bancos distintos e o ponto de partida da carga curada. Conferir os seis IDs após importação. Esforço inferior a 1 h e risco baixo. |
| **P2 · Ferramentas de desenvolvimento** · `pnpm-lock.yaml`, caminhos `vitepress > vite` e `drizzle-kit > esbuild` | `pnpm audit` reportou uma ocorrência alta, oito moderadas e uma baixa em nove avisos. A alta está ligada ao editor via Vite em Windows. Outros avisos têm condições específicas do servidor de desenvolvimento ou da configuração. `pnpm audit --prod` retornou zero. Probabilidade depende de exposição do servidor de desenvolvimento. | Manter uso local e entregar a documentação compilada. Avaliar atualização compatível do VitePress ou Drizzle Kit quando disponível. Uma mudança de versão principal requer aprovação e builds da documentação e do catálogo. Estimativa de 1–3 h, risco médio. [Vite](https://github.com/advisories/GHSA-587h-7wmj-h5pm) · [esbuild](https://github.com/advisories/GHSA-67mh-4wv8-2f99) |
| **P2 · Espera e execução da manutenção** · `scripts/catalog.ts:15` e `src/server/catalog/repository.ts:63` | Há timeout de conexão, mas o lock de publicação pode esperar sem limite sob configuração padrão. O migrador lê o histórico antes de abrir sua transação e pressupõe uma instância. A comparação NFC de 0001 também pode exigir saneamento antes de atualizar um banco que tenha executado só 0000 e tenha colisões. A main recebeu as duas migrações juntas. Probabilidade baixa com operador único. | Documentada migração por um único processo. Avaliar política de timeout e retry quando houver automação concorrente. Testar lock retido, retry e upgrade com dados representativos. Estimativa de 1–2 h, risco médio ao limitar operações legítimas. |
| **P2 · Rastreabilidade do planejamento e 3D** · `docs/planejamento.md:9` e `docs/producao-3d.md:16` na baseline | O plano externo traz RD-06–10, mas o índice de sprints pulava a Sprint 2. O guia 3D descrevia dois commits anteriores à entrega. Probabilidade alta de um novo colaborador adotar a referência errada. | Resumo versionado da Sprint 2 e estado atualizado da produção 3D. O mantenedor vincula as issues quando forem abertas. Esforço inferior a 1 h e risco baixo. Validação por build e links. |
| **P2 · Evidência operacional de Production** · `README.md:47` e `.github/workflows/ci.yml:21` | Vercel confirmou Production READY para `adecb6c`. O inventário de variáveis do projeto retornou apenas `DATABASE_URL` sensível de Preview. CI usa credencial de teste com permissão de criar bancos. Permissões da credencial de execução, conectividade Production e recuperação de catálogo em nuvem seguem sem comprovação nesta auditoria. | O mantenedor de infraestrutura deve confirmar o runtime de Production, a separação Neon e as permissões antes do smoke público. Em Preview, testar leitura permitida e escrita negada para a função de execução em ambiente descartável. Estimativa de 1–2 h após acesso, risco baixo para verificação de metadados. |
| **P3 · Verificação de configuração** · `package.json:11` e `tsconfig.json:26` na baseline | `neon.ts` ficava fora do lint e do conjunto de arquivos da checagem de tipos. Erros locais poderiam escapar até o uso da CLI do Neon. | Incluído nos dois checks. Esforço inferior a 30 min, risco baixo, validado por lint e tipos. |
| **P3 · Reproduzir bytes do ensaio 3D** · `docs/triagem-piloto-3d.md:53` | Fixar 1, 2 ou 4 threads produziu hashes diferentes da exportação com threads automáticas. A origem e os hashes dos arquivos inspecionados permaneceram verificáveis. | Registrada a configuração do ensaio e a checagem a repetir ao mudar de ambiente. Esforço inferior a 30 min, risco baixo. A publicação depende da RD-13 e RD-14. |

## Desempenho

### Página inicial

Em Chromium 160.0.8195.19, 21 navegações com cache vazio em 320, 390 e 1.280 px retornaram 200, sem rolagem horizontal, erro JS ou chamadas externas. Cinco arquivos JS somaram **137.261 B comprimidos** e 460.076 B após descompressão. CSS e HTML transferiram 1.999 B e 1.974 B. LCP p75 foi 272 ms no ensaio móvel com CPU 4×, 80 ms de latência e 1,6 Mbit/s e 48 ms no desktop local. CLS foi zero. O teste valida a home estática sem serviços e o tamanho inicial do runtime do Next. INP representativo e métricas de campo ficam pendentes. Os módulos de IA, banco, curadoria e 3D não participam da UI inicial.

### Health

| Condição no build de referência | Resultado |
| --- | --- |
| Primeira chamada no processo local | 227,8 ms |
| 30 sequenciais | p50 2,94 ms, p95 5,19 ms, uma sessão no PostgreSQL |
| 40 simultâneas | p50 88,77 ms, p95 95,26 ms, dez sessões no PostgreSQL |
| Inatividade de 5,5 s | Zero sessões. Nova chamada em 24,94 ms, HTTP 200. |
| Handshake ou resposta da consulta retida | HTTP 503 em aproximadamente 2,51 s. A mesma instância voltou a responder 200. |
| Verificação pendente em relógio simulado | HTTP 503 ao atingir o prazo de 5 s. |

`Promise.race` limita a resposta HTTP. O timeout de aquisição expira esperas do pool. Na versão instalada, o erro de consulta leva `Pool.query` a liberar e descartar o cliente, encerrando o socket ativo. As dez sessões correspondem ao máximo padrão por instância e o hook da Vercel gerencia conexões ociosas na suspensão. O teste mediu o processo local e o limite de conexões nesse processo. Cold start Fluid Compute, retomada da branch Neon e capacidade agregada ficam sem medição. Reavaliar o pool quando o produto tiver uma consulta real concorrendo pelo mesmo limite. [Pool do pg](https://node-postgres.com/apis/pool) · [Pool na Vercel](https://vercel.com/kb/guide/connection-pooling-with-functions) · [Pooling Neon](https://neon.com/docs/connect/connection-pooling)

### Catálogo

A consulta de prova fixou a revisão publicada e usou versão ativa, preço de tabela nacional conhecido e câmbio selecionado, com teto inclusivo de R$ 130.000. Devolveu o Tera Comfort na amostra. Esse SQL é uma medição descartável, parcial em relação à RD-07. Cinco execuções de `EXPLAIN (ANALYZE, BUFFERS)` após `ANALYZE` deram os resultados abaixo em PostgreSQL 17.12 local.

| Revisão | Linhas elegíveis na prova | Execução SQL p50 | Buffers compartilhados quentes |
| --- | ---: | ---: | ---: |
| 6 versões e 207 evidências | 1 | 0,44 ms | 48 |
| 600 versões e 20.700 evidências sintéticas derivadas | 100 | 4,52 ms | 4.824 |

A CLI publicou a revisão de seis versões em 735 ms e exportou em 592 ms. No lote ampliado, dry-run, aplicação e exportação levaram cerca de 1,00 s, 5,03 s e 1,12 s, incluindo o processo Node. A exportação de 600 versões gerou 22,5 MB de JSON legível. Snapshots acumulam armazenamento linear por revisão. O volume de evidências e a leitura integral importam mais para a manutenção que para o fluxo de recomendação projetado. A chave única `revision_id, id, model_year` sustenta a FK da evidência. Mantê-la evita perder a integridade de ano-modelo. Os índices parciais já dão acesso a seleções de preço, energia e demais campos. A medição orienta manter o esquema e medir a consulta completa antes de adicionar índices ou cache. [Catálogo](./catalogo.md) · [Índices parciais no PostgreSQL](https://www.postgresql.org/docs/17/indexes-partial.html)

Os tempos são de laboratório e a mudança de codificação afeta somente a CLI. Nenhuma alteração de desempenho foi proposta para a home, o health ou o SQL. O RNF-01 exige um fluxo ainda futuro, com p95 de até 3 s em pelo menos 30 buscas reais na Preview e saída manual em até 5 s.

## Segurança, dependências e infraestrutura

- A rota pública recebe um health sem payload e usa SQL fixo. A CLI recebe dados validados e parametriza valores das consultas. Sob carga, o health usa o banco a cada chamada. Preparo de limites de payload, frequência, orçamento do provedor e logs sanitizados pertence à superfície da futura busca.
- A varredura por padrões de chaves GitHub, Groq, Vercel, AWS, chaves privadas e URLs PostgreSQL fora de loopback não encontrou correspondências nos 117 blobs únicos alcançáveis pelas referências analisadas. `.env.example` contém chave vazia. O código lê `DATABASE_URL` no runtime e `DATABASE_URL_UNPOOLED` somente no CLI. As verificações locais usaram bancos descartáveis.
- A CI tem `contents: read`, roda em PR comum e push para `main`, e usa valores de teste locais. Cache de pnpm está habilitado. As Actions usam tags de versão principal. Fixar SHA e desabilitar credenciais persistentes de checkout é dívida P3. A imagem PostgreSQL 17 Alpine usa tag de linha principal. Fixar digest só ganha valor com política de atualização e verificação.
- `@neon/config` participa da configuração do Neon. `@neon/env` está declarado sem import no código auditado. Confirmar sua necessidade com a CLI antes de remover. VitePress compila separadamente. Ainda não há upload de artefato do site da documentação no run de referência. A publicação planejada do ADR-06 deve trazer evidência de artefato ou hospedagem autorizada.
- Rollback de app na Vercel e de dados são operações independentes. O catálogo tem histórico e exportação. O CLI ainda não oferece comando para republicar uma revisão anterior. Antes da demo pública, ensaiar a recuperação em Preview, documentar quem pode alterar o ponteiro, verificar a revisão após a operação e estabelecer o rollback da mídia.

[Workflow da CI](https://github.com/gabrielcrzojo/RecomenDrive/blob/adecb6c/.github/workflows/ci.yml) · [Configuração PostgreSQL](./catalogo.md) · [Uso seguro de Actions](https://docs.github.com/en/actions/reference/security/secure-use)

## Preparação para IA

A sequência RD-06 → RD-07/RD-08 → RD-09 → RD-10 permite estabilizar o contrato antes de compor UI e provedor. Para RF-01–04 e RF-08, um DTO fechado e validado deve distinguir invalidez, esclarecimento, falta de cobertura, zero elegíveis, limite, falha de IA e falha de catálogo. Preservar o texto quando a UI abre o modo manual. A Groq documenta saída estruturada estrita para `openai/gpt-oss-20b`. Zod ainda valida semântica e limites. O modelo interpreta, o SQL aplica obrigatórios e TypeScript calcula ranking e razões a partir da revisão oficial. [RF-01](./requisitos.md#rf-01) · [RF-08](./requisitos.md#rf-08) · [ADR-02](./requisitos.md#adr-02) · [Groq](https://console.groq.com/docs/structured-outputs)

Para BR-01–09, o schema preserva variante, ano, centavos, fonte e data, carga em kg, porta-malas em litros, estados de equipamento e medições por ciclo. A RD-07 deve filtrar todos os requisitos por AND, usar preço de tabela e teto inclusivo, excluir nulos exigidos, contar ISOFIX só com `known/true` e prender todas as leituras à mesma revisão. Consumo do Polo usa PBEV 2025, parte da amostra usa 2026 e os elétricos têm consumo combinado em MJ/km. Agrupar comparáveis por combustível, ciclo, unidade e protocolo. A especificação já prevê pesos 3/2/1, mínimo de dois valores comparáveis, nulo com zero e desempate por preço/ID. Fechar também o caso de faixa de normalização igual a zero. Velocidade máxima permanece informativa. [Regras de negócio](./index.md#regras-de-negocio) · [Medições da amostra](./amostra-catalogo.md#medicoes-de-energia)

A RD-08 precisa de adaptador substituível, timeout que deixe margem para o restante do backend, observabilidade sem texto bruto e erros 429 ou de indisponibilidade tipados. O plano limita o texto a 500 caracteres úteis, o corpo a 4 KB e propõe uma tentativa, 4 s de timeout do provedor e 450 tokens de saída. Tratar a entrada do usuário e a saída do provedor como dados não confiáveis, separar instruções do texto e manter ferramentas, SQL e credenciais fora do alcance do modelo. Modo manual usa o mesmo motor e independe da chave. O plano prevê modelo configurável, adaptador simulado em CI e corpus com 24 casos em português. RNF-02, RNF-05 e RNF-01 terão evidências separadas de interpretação, filtragem, custo e latência quando houver fluxo testável. [RNF-01](./requisitos.md#rnf-01) · [RNF-02](./requisitos.md#rnf-02) · [RNF-05](./requisitos.md#rnf-05)

## Preparação para 3D

| Arquivo inspecionado no Blender 5.3.0 | Bytes | Triângulos | Textura maior |
| --- | ---: | ---: | ---: |
| Polo 170 TSI original | 18.259.136 | 340.031 | 1.024 px |
| Dolphin Mini original | 25.765.968 | 250.568 | 2.048 px |
| Dolphin Mini ensaio | 3.126.548 | 98.832 | 2.048 px |

Khronos glTF Validator 2.0.0-dev.3.10 reportou zero erros e zero avisos para os três arquivos. A extensão Draco no ensaio ficou fora da cobertura do validador. A reimportação confirmou a decodificação. O inspetor rejeitou arquivo inválido e preservou um relatório já existente. O GLB preliminar tem recursos internos e cabe no orçamento. Frestas, cabine exposta e detalhes do GS seguem para refinamento. A CC BY do Dolphin exige atribuição, licença e indicação de alterações, com revisão de materiais de terceiros. A RD-13 deve aprovar o exterior fechado, hash, métricas, materiais e quatro vistas. A RD-14 pode usar o vínculo de mídia existente mais o manifesto de publicação. Deve testar Blob com MIME/CORS e decoder, rotação em celular, zero transferência de GLB antes da abertura e recuperação por pôster, foto ou placeholder. [Triagem](./triagem-piloto-3d.md) · [Produção e critérios](./producao-3d.md#fluxo-de-producao-e-aceite) · [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/)

O fluxo auditado ocorreu offline, em processo Blender dedicado e com execução automática desabilitada. Mantém originais, intermediários e publicados separados. O MCP é opcional para inspeção interativa. Rodin, Hunyuan, Tripo, Meshy e TRELLIS seguem como experimentos de produção, sujeitos a confirmação de licença, custo e fidelidade. A Sprint 2 pode avançar em paralelo à organização dos ativos.

## Checks locais e CI

| Verificação | Antes da correção | Depois da correção |
| --- | --- | --- |
| `pnpm install --frozen-lockfile` | Passou, Node 24.24.0 e pnpm 10.28.2 | Passou com o mesmo lockfile |
| `pnpm lint` e `pnpm typecheck` | Passaram | Passaram com `neon.ts` incluído |
| `pnpm build` | Passou com Turbopack e ambiente sem credenciais | Passou |
| `pnpm docs:build` | Passou e o verificador rejeitou página e âncora de teste inválidas | Passou com a documentação atualizada |
| `pnpm test` | 18 passaram | 19 passaram |
| `pnpm test:catalog` | 10 passaram | 11 passaram |
| `pnpm test:health` | 8 passaram | 8 passaram |
| `pnpm test:e2e` | 1 passou após instalar o Chromium exigido pelo Playwright | 1 passou |
| `pnpm audit` e `pnpm audit --prod` | 1 alta, 8 moderadas e 1 baixa em tooling. Produção sem avisos retornados. | Mesmo lockfile |
| `git diff --check` | Sem problemas | Sem problemas |

A primeira instalação sem elevação encontrou o cache do pnpm somente leitura. A repetição em cópia limpa, com acesso ao cache, terminou. O Playwright exigiu uma revisão de Chromium diferente da já instalada. A versão correta foi instalada em diretório temporário. O pnpm emitiu aviso de scripts de esbuild ignorados. Lint, tipos, builds e testes passaram com a política existente. Os checks locais usaram PostgreSQL 17.12 descartável e Chromium. O histórico da CI não equivale a uma execução remota sobre as correções locais. [CI da main](https://github.com/gabrielcrzojo/RecomenDrive/actions/runs/48798900016) · [CI do PR #11](https://github.com/gabrielcrzojo/RecomenDrive/actions/runs/48795514439)

Na main, o job de referência levou 66 s. A instalação congelada levou 2 s, o build da app 5 s, o build da documentação 3 s, os testes com banco 15 s e a instalação do Chromium 13 s. Localmente, o build inicial levou cerca de 5 s e a suíte de integração 19,6 s. A instalação local inicial levou 10,8 s e a repetição com cache aquecido cerca de 1 s. O cache do pnpm é proporcional ao projeto. [Etapas da CI](https://github.com/gabrielcrzojo/RecomenDrive/actions/runs/48798900016/job/150031296551)

## Correções e revisão final

- A CLI rejeita bytes UTF-8 inválidos desde a fronteira do arquivo, antes de Zod ou PostgreSQL. O teste novo valida os dois modos e ausência de gravação.
- Lint e verificação de tipos incluem `neon.ts`.
- README e documentação do catálogo registram a separação de fixture/curadoria, o migrador único e a validação de codificação. O planejamento versionado inclui os IDs e dependências da Sprint 2. O guia descreve a triagem atual e o manifesto registra as condições de reprodução.
- Os ADRs, requisitos e regras de negócio conferidos preservam o conteúdo e os IDs. A revisão final independente comparou conformidade com as normas locais e aderência ao escopo.

**Conformidade.** A revisão independente confirmou compatibilidade para arquivos UTF-8 válidos e recomendou apontar o guia 3D ao contrato corrente. O link foi atualizado.

**Escopo.** A revisão independente pediu a linha do erro de codificação conforme RF-07 e os pré-requisitos da Groq no resumo da Sprint 2. A correção informa a linha nos dois modos e o planejamento inclui flag, chave no servidor, modo manual e smoke autorizado.

## Quality Gate e decisões

| Prazo | Responsável | Condição ou decisão |
| --- | --- | --- |
| Início da RD-06 | Mantenedor e implementação | Abrir e vincular RD-06–10 à Sprint 2 com a sequência do plano. Fixar `rd-04-amostra-br-2` como referência inicial de aceite em banco sem fixture sintética. |
| Antes da RD-07 | Mantenedor e dados | Aprovar a fronteira de cobertura da revisão, a precedência de preço nacional/UF, a semântica de câmbio e a relação entre `active` e disponibilidade. Registrar como distinguir falta de cobertura de zero elegíveis. |
| Antes do smoke real da RD-08/RD-10 | Infraestrutura e IA | Confirmar revisão curada e leitura com privilégios mínimos na Preview. Configurar chave Groq somente no ambiente autorizado e validar timeout, 429 e modo manual. Medir o fluxo pelo RNF-01. |
| Antes da demo pública e das etapas RD-13/RD-14 | Infraestrutura e 3D | Verificar Production, recuperação de app e catálogo, publicação do GLB revisado, carregamento explícito e fallback. |

Decisões que precisam de aprovação antes da implementação incluem endurecer o contrato de publicação, trocar a versão principal de ferramenta de documentação por causa dos avisos e alterar o mecanismo operacional de rollback. Permanecem adiáveis os índices adicionais, projeção de busca, ajuste de pool com carga real, upload da documentação estática, fixação de Actions por SHA e normalização e viewer 3D já planejados para a Sprint 3.

## Avaliação por dimensão

As notas medem a entrega disponível e as evidências da auditoria. A decisão considera o P1 e as condições acima.

| Dimensão | Nota | Justificativa |
| --- | ---: | --- |
| Qualidade de código | 8,5/10 | Fronteiras legíveis, código compacto e tipos estritos. Ingestão e persistência compartilham invariantes que exigem testes dos dois lados. |
| Arquitetura | 9/10 | App Router, manutenção separada e revisões imutáveis pelo CLI acomodam as próximas entregas. Leitura do produto ainda depende da RD-07. |
| Performance | 8/10 | Home, health e SQL medidos no local, inclusive rajada e 600 versões. Sem dados de campo, cold start Neon/Vercel ou busca real. |
| Banco de dados | 8,5/10 | Migração alinhada, FKs, centavos, rollback e concorrência testados. A cobertura obrigatória da recomendação ainda precisa de fronteira explícita. |
| Segurança | 8/10 | Runtime sem aviso reportado, segredos fora das entradas versionadas inspecionadas, resposta sanitizada. Avisos de desenvolvimento e grants reais ficam pendentes. |
| Testes | 8,5/10 | Suítes exercitam CLI, PostgreSQL, falhas e navegador. O fluxo futuro de busca, dados curados em CI e runtime na Preview ainda pedem evidências. |
| Infraestrutura | 8/10 | CI verificável, deploys READY, Compose e separação prevista. Production e recuperação ainda carecem de ensaio operacional. |
| Documentação | 9/10 | IDs estáveis, contratos e evidências rastreáveis, links validados. Faltam issues da Sprint 2 e destino do HTML estático. |
| Preparação para IA | 8/10 | IA como intérprete, limites planejados e fonte determinística no catálogo. Contrato semântico, prova de provedor e avaliação ainda futuros. |
| Preparação para 3D | 8,5/10 | Dois candidatos auditados, ensaio reproduzido e original rastreável. Aceite visual, atribuição final, lazy load e mobile dependem da Sprint 3. |
| Prontidão para a Sprint 2 | 8/10 | RD-06 pode iniciar com amostra íntegra e checks verdes. Início da leitura de produção depende das condições do Quality Gate. |
