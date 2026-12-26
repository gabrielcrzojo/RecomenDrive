# RecomenDrive

Aplicação para ajudar quem compra carros no Brasil a encontrar e comparar versões de acordo com seu orçamento e suas prioridades. A página inicial abre sem credenciais. Descreva o carro ou abra a busca manual. Confira os filtros, ajuste os campos e envie de novo para consultar até três versões com preço de tabela e fontes. Abra a ficha de uma versão ou selecione duas ou três para comparar. Consultar versões exige um catálogo publicado no PostgreSQL. [Fichas e comparação](docs/api-recomendacoes.md#fichas-e-comparacao)

## Demo pública · MVP v0.1.0

[Abrir o RecomenDrive](https://recomendrive.vercel.app) · [Documentação e evidências](docs/index.md) · [Changelog](CHANGELOG.md) · [Tag do código v0.1.0](https://github.com/gabrielcrzojo/RecomenDrive/tree/v0.1.0)

1. Busque **Volkswagen Polo** por descrição e confira os filtros, o preço de tabela e sua fonte.
2. Abra a busca manual, ajuste o teto para R$ 90 mil e confira a explicação do vazio. Retire o filtro de modelo e use R$ 120 mil, elétrico a bateria e automático.
3. Selecione as duas versões Dolphin Mini para comparar. Abra a ficha GS, toque em **Ver em 3D**, gire o modelo e volte à imagem.
4. Consulte o [diário, seção de fechamento do dia 20](docs/diario.md) para conferir a revisão, os testes, as limitações e como reproduzir a documentação estática.

O catálogo demonstrado é `rd-19-production-1` (12 modelos, 16 versões zero-km, cinco perfis). A IA interpreta pedidos; filtros obrigatórios e ranking são executados pelo servidor. O catálogo é uma amostra curada, não todo o mercado. A busca manual continua disponível quando a interpretação está indisponível. Não são ofertas de concessionária nem recomendação financeira.

## Pré-requisitos

- Git
- Node.js 24, conforme [`.node-version`](.node-version)
- pnpm 10.28.2, conforme o campo `packageManager` de [`package.json`](package.json)

Se o pnpm ainda não estiver instalado, use o Node.js 24 para instalar a versão do projeto.

```sh
npm install --global pnpm@10.28.2
```

## Executar localmente

```sh
git clone https://github.com/gabrielcrzojo/RecomenDrive.git
cd RecomenDrive
pnpm install --frozen-lockfile
pnpm dev
```

Acesse [http://localhost:3000](http://localhost:3000). A página inicial e o build funcionam sem credenciais. Para verificar a conexão com o PostgreSQL, configure `DATABASE_URL` conforme o [`.env.example`](.env.example).

## PostgreSQL local

Com o Docker Compose instalado, crie `.env.postgres` na raiz do projeto e defina `POSTGRES_PASSWORD` com uma senha de desenvolvimento. O usuário e o banco padrão são `recomendrive`. A porta padrão é `5432` em `127.0.0.1` e pode ser alterada com `POSTGRES_PORT`.

```sh
docker compose --env-file .env.postgres up -d --wait
docker compose --env-file .env.postgres ps
```

O [Compose](compose.yaml) usa PostgreSQL 17 e persiste os dados em um volume. Em `.env.development.local`, defina `DATABASE_URL` com a URL `postgresql://recomendrive:<senha-codificada>@127.0.0.1:5432/recomendrive` e rode `pnpm dev`. O Next.js lê esse arquivo antes de `.env.local` em desenvolvimento. Use a porta configurada e codifique caracteres reservados da senha para URL. Ambos os arquivos de ambiente são ignorados pelo Git.

Para testar a indisponibilidade, pare o serviço com `docker compose --env-file .env.postgres stop postgres` e repita a consulta ao health.

## PostgreSQL no Neon

A CLI do Neon vincula o diretório ao projeto e à branch escolhidos. Para configurar o banco do ambiente local, use a branch destinada a esse ambiente.

```sh
neon link -y --no-env-pull --org-id '<id-da-organizacao>' --project-id '<id-do-projeto>' --branch '<nome-da-branch>'
neon deploy --no-env-pull
```

O [`neon.ts`](neon.ts) declara a configuração do Neon. Após vincular a branch, salve em `.env.local` apenas a URL com pool da credencial de execução em `DATABASE_URL`. A aplicação usa essa variável no servidor, com Drizzle e `pg`. Em um arquivo local gerado anteriormente pela CLI, mantenha apenas a URL de execução e mova a URL direta para o ambiente de migração.

| Ambiente | `DATABASE_URL` de execução |
| --- | --- |
| Local | PostgreSQL local ou branch Neon de desenvolvimento, em arquivo de ambiente ignorado pelo Git |
| Preview | Branch Neon isolada, com credencial própria no ambiente Preview da Vercel |
| Production | Branch de produção do Neon, com credencial própria no ambiente Production da Vercel |

Use uma URL com pool do Neon e uma credencial de privilégios mínimos em `DATABASE_URL` nos ambientes da aplicação na Vercel. Reserve `DATABASE_URL_UNPOOLED`, com conexão direta e credencial própria, para o processo de migração ou importação.

As funções da Vercel executam em São Paulo (`gru1`), na mesma região dos bancos Neon do projeto (`aws-sa-east-1`). A região está definida em [`vercel.json`](vercel.json).

### Interpretação textual no servidor

| Ambiente | `AI_ENABLED` | `GROQ_API_KEY` | `GROQ_MODEL` |
| --- | --- | --- | --- |
| Local | `false` por padrão | vazia | `openai/gpt-oss-20b` |
| CI (Playwright, busca de ponta a ponta) | `true` | fictícia, com transporte simulado | padrão |
| CI (Playwright, cenário sem credenciais) | `false` | vazia | padrão |
| Preview autorizada | `true` na branch em teste | segredo próprio, por exemplo `chave-ficticia-preview` | padrão |
| Production | `true` na demo publicada da RD-19 | segredo sensível no servidor | padrão |

A busca textual exige `AI_ENABLED=true`, `AI_LIMIT_SECRET` de pelo menos 32 bytes e a política compartilhada no PostgreSQL. O modo padrão `AI_INTERPRETER=hybrid` resolve nomes e critérios reconhecidos localmente. A chave Groq é necessária apenas para a chamada externa. Sem chave, uma frase sem interpretação local pede esclarecimento. O modo `AI_INTERPRETER=groq` encaminha os demais pedidos ao provedor e mantém a resolução nominal no catálogo. O modo manual consulta diretamente o catálogo. [Configuração e recuperação da demo](docs/operacao-demo.md)

Na Vercel, use **Settings → Environment Variables** para configurar `DATABASE_URL` como variável sensível do ambiente correspondente. Depois de criar ou atualizar a variável de Preview, gere um novo deploy de Preview e consulte `/api/health` na URL do deploy. O showroom usa `RD14_BLOB_ORIGIN` na Preview e `RD19_PRODUCTION_BLOB_ORIGIN` em Production após autorização. [Publicação e recuperação do showroom](docs/producao-3d.md#showroom-na-preview)

### Health do banco

Com a aplicação em execução, rode `curl -i http://localhost:3000/api/health`. A rota executa `SELECT 1` a cada requisição e retorna `200` com `{"status":"ok"}` quando o banco responde. Se a URL estiver ausente, o banco estiver indisponível ou a verificação expirar, retorna `503` com `{"status":"unavailable"}`.

O driver tem até 4 s para adquirir uma conexão e até 2,5 s para executar uma consulta. O prazo de conexão acomoda a retomada do compute Neon após ociosidade. O health mantém o prazo total de 5 s desde o início do handler e a busca mantém o prazo de 4,5 s após a leitura do corpo. O tempo observado pelo cliente também inclui a rede e o início da aplicação.

## Manutenção do catálogo

Defina `DATABASE_URL_UNPOOLED` no terminal de manutenção com a URL direta e a credencial de escrita do banco escolhido. Execute as migrações em um único processo por banco antes de importar. Para experimentar com a fixture, use um banco descartável separado do catálogo curado. A importação preserva os registros omitidos no lote seguinte, inclusive as versões sintéticas. [Lote sintético](data/fixtures/catalogo-sintetico.json)

```sh
pnpm catalog:migrate
pnpm catalog:import data/fixtures/catalogo-sintetico.json --revision sintetica-1 --dry-run
pnpm catalog:import data/fixtures/catalogo-sintetico.json --revision sintetica-1
pnpm --silent catalog:export --revision sintetica-1 > /tmp/catalogo-sintetico-exportado.json
```

`catalog:export` sem `--revision` exporta a revisão atual. Ao mudar o schema, execute `pnpm catalog:generate --name <nome>` e versione o SQL e os metadados gerados. [Contrato do lote](data/README.md)

## Verificações

Execute os comandos abaixo na raiz do repositório após instalar as dependências. A [CI](.github/workflows/ci.yml) executa as verificações automatizadas em pull requests e em pushes para `main`, incluindo auditoria de dependências com bloqueio de alertas altos ou críticos. A validação real da RD-16 usa uma Preview autorizada.

### Lint

```sh
pnpm lint
```

### Tipos

```sh
pnpm typecheck
```

### Build da aplicação

```sh
pnpm build
```

### Build da documentação

```sh
pnpm docs:build
```

O build da documentação é independente do build da aplicação e não requer catálogo nem chave de IA. Ele gera HTML em `docs-site/.vitepress/dist/` e falha se um link interno apontar para uma página, âncora ou arquivo inexistente, ou se o artefato contiver arquivo sensível, link simbólico ou padrões conhecidos de credencial. A verificação não substitui revisão de conteúdo e segredos.

Para visualizar o resultado estático, execute o comando abaixo e abra a URL informada no terminal.

```sh
pnpm docs:preview
```

### Testes automatizados

Com o PostgreSQL 17 local de teste em execução, defina `TEST_DATABASE_URL` com a URL TCP direta e uma credencial de teste com permissão para criar bancos. Rode o build da aplicação antes dos testes da rota.

```sh
pnpm build
pnpm test
```

A CI usa um serviço PostgreSQL 17 descartável em cada execução. Cada suíte também tem um comando próprio.

- `node --test tests/recommendations.test.ts` valida o [contrato de busca](docs/contrato-busca.md) com exemplos offline, sem banco ou chave.
- `node --test tests/groq.test.ts tests/groq-transport.test.ts` verifica a conversão da resposta da Groq em filtros e perguntas e a rejeição de respostas inválidas, usando exemplos locais. A suíte também cobre limites, cancelamento e logs do transporte. [Contrato de saída](docs/contrato-busca.md#saída-estruturada-da-groq-na-rd-08)
- `node --test tests/text-limits.integration.test.ts` usa a aplicação compilada, o PostgreSQL de teste e transporte simulado para verificar os limites compartilhados, concorrência, privacidade e recuperação manual. [Matriz da RD-18](docs/operacao-demo.md#ensaio-local)
- `pnpm test:health` testa o prazo global com relógio simulado e o contrato HTTP contra a aplicação compilada e o PostgreSQL, incluindo ausência de configuração, lentidão de conexão e consulta, falha e recuperação. [Cenários do health](tests/health.integration.test.ts)
- `pnpm test:catalog` testa o importador em um banco vazio com nome aleatório que a suíte remove ao final. Pode rodar antes do build da aplicação. [Cenários do catálogo](docs/catalogo.md#verificação)
- `node --test tests/ranking.test.ts tests/catalog-search.integration.test.ts` verifica ordenação, razões, cobertura e leitura durante uma publicação. A integração cria bancos separados para a amostra, a [ampliação brasileira](docs/ampliacao-rd-11.md) e a fixture sintética. `node --test tests/versions.test.ts` cobre a validação de fichas e a comparabilidade das medições.

Para testar no navegador, instale o Chromium e execute a suíte após o build. Defina `TEST_DATABASE_URL` como na suíte de integração. O Playwright cria dois bancos descartáveis. A porta 3100 serve a amostra brasileira com transporte Groq simulado e a porta 3102 serve a ampliação `rd-11-br-1` para a busca local sem chave da Groq, fichas e comparação. A porta 3101 verifica as falhas sem chave e sem banco.

```sh
pnpm exec playwright install chromium
pnpm build
pnpm test:e2e
```

Em 320 px, o Chromium exercita a busca por teclado, a equivalência dos modos, a ficha, a comparação e a navegação até as fontes. Os cenários conferem o retorno do foco, a remoção de versão, a limpeza de seleção em nova busca e a recuperação após um resultado vazio. A suíte também simula respostas atrasadas, revisão expirada e recuperação de falhas. [Cenários do navegador](tests/e2e/smoke.spec.ts) · [Revisão móvel](docs/diario.md#revisao-movel-rd-15)

O teste do showroom intercepta a mídia da ficha, verifica abertura explícita, retorno à imagem e recuperação de falhas. O comando `pnpm showroom:stage` confere e prepara os objetos do piloto para a Preview. [Comandos e smoke real da RD-14](docs/producao-3d.md#showroom-na-preview)

A avaliação do piloto usa `pnpm pilot:evaluate mock` com o mesmo PostgreSQL de teste. A CI roda `pnpm pilot:evaluate rules rd17` para conferir a política atual. Os comandos `pnpm pilot:evaluate rules tetos-combinados` e `pnpm pilot:evaluate rules cambios-por-carroceria` verificam as alternativas sem Groq. [API, corpus e modo Groq](docs/api-recomendacoes.md)

### Validação do candidato à release

Para reproduzir a avaliação histórica da RD-16, use o SHA documentado. Com `TEST_DATABASE_URL` e a chave da Groq no ambiente do avaliador, use `RD16_REPORT=/tmp/rd16-corpus.json pnpm --silent pilot:evaluate hybrid` para registrar os 24 casos. Para medir a Preview, configure o deploy, a revisão e o acesso do Chromium conforme o roteiro e execute `node scripts/measure-preview.ts`. Use novos caminhos de saída a cada rodada. [Procedimento da RD-16](docs/api-recomendacoes.md#validacao-rd-16)

O site estático também é disponibilizado como artefato `documentacao-<SHA>` da [CI](https://github.com/gabrielcrzojo/RecomenDrive/actions/workflows/ci.yml), com retenção de 30 dias e acesso por conta GitHub conforme as permissões do repositório. Baixe, descompacte e sirva a pasta por HTTP; o arquivo `release-build.json` identifica o commit documental e a execução. O índice Markdown acima continua acessível sem baixar o artefato.

## Estrutura

| Caminho | Responsabilidade |
| --- | --- |
| [`src/app/`](src/app/) | Rotas e layout do Next.js App Router |
| [`src/recommendations/`](src/recommendations/) | Contrato de busca e adaptador simulado |
| [`src/server/`](src/server/) | Conexão PostgreSQL usada pelas rotas do servidor |
| [`drizzle/`](drizzle/) | Migrações e histórico do schema |
| [`data/`](data/) | Contrato, fixture sintética e [amostra brasileira curada](docs/amostra-catalogo.md) |
| [`scripts/`](scripts/) | Manutenção do catálogo, avaliação do corpus e medição da Preview |
| [`scripts/3d/`](scripts/3d/) | Diagnóstico do Blender e inspeção offline de GLBs para a [produção 3D](docs/producao-3d.md) |
| [`tests/`](tests/) | Contrato de busca offline, integração com PostgreSQL e testes de navegador |
| [`docs/`](docs/index.md) | Requisitos, decisões, planejamento e diário do projeto |
| [`docs-site/.vitepress/`](docs-site/.vitepress/) | Configuração e validação do site estático |
| [`.github/`](.github/) | CI e templates de issues e pull requests |

## Contribuir

Toda alteração deve atualizar ou confirmar a documentação correspondente. Consulte o [guia de contribuição](docs/contribuicao.md) para decidir onde registrar a mudança e quais evidências incluir no PR.

A prova de conceito opcional de monitoramento usa MLflow e SQLite para os traces da API e as métricas do piloto. [Configuração e validação local](docs/api-recomendacoes.md#monitoramento-local-com-mlflow)
