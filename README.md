# RecomenDrive

Aplicação para ajudar quem compra carros no Brasil a encontrar e comparar versões de acordo com seu orçamento e suas prioridades. A primeira entrega disponibiliza a página inicial e a estrutura do projeto. A rota `/` funciona sem banco, credenciais ou serviços externos.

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

Use uma URL com pool do Neon e uma credencial de privilégios mínimos em `DATABASE_URL`. Reserve `DATABASE_URL_UNPOOLED`, com conexão direta e credencial própria, para o processo de migração ou importação. Cadastre apenas `DATABASE_URL` nos ambientes da aplicação na Vercel.

`GROQ_API_KEY` fica reservada à futura integração de IA nos ambientes autorizados.

Na Vercel, use **Settings → Environment Variables** para configurar `DATABASE_URL` como variável sensível do ambiente correspondente. Depois de criar ou atualizar a variável de Preview, gere um novo deploy de Preview e consulte `/api/health` na URL do deploy.

### Health do banco

Com a aplicação em execução, rode `curl -i http://localhost:3000/api/health`. A rota executa `SELECT 1` a cada requisição e retorna `200` com `{"status":"ok"}` quando o banco responde. Se a URL estiver ausente ou o banco estiver indisponível, retorna `503` com `{"status":"unavailable"}`. A aquisição da conexão e a consulta têm limite de 2,5 s cada, somando até 5 s para a comunicação com o banco. Em caso de `503`, confira a variável do ambiente, o status do serviço no Compose ou da branch no Neon e a disponibilidade de um deploy com a configuração atualizada.

## Verificações

Execute os comandos abaixo na raiz do repositório após instalar as dependências. A [CI](.github/workflows/ci.yml) executa as mesmas verificações em pull requests e em pushes para `main`.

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

O build da documentação é independente do build da aplicação. Ele gera HTML em `docs-site/.vitepress/dist/` e falha se um link interno apontar para uma página ou âncora inexistente.

Para visualizar o resultado estático, execute o comando abaixo e abra a URL informada no terminal.

```sh
pnpm docs:preview
```

## Estrutura

| Caminho | Responsabilidade |
| --- | --- |
| [`src/app/`](src/app/) | Rotas e layout do Next.js App Router |
| [`src/server/`](src/server/) | Conexão PostgreSQL usada pelas rotas do servidor |
| [`docs/`](docs/index.md) | Requisitos, decisões, planejamento e diário do projeto |
| [`docs-site/.vitepress/`](docs-site/.vitepress/) | Configuração e validação do site estático |
| [`.github/`](.github/) | CI e templates de issues e pull requests |

## Contribuir

Toda alteração deve atualizar ou confirmar a documentação correspondente. Consulte o [guia de contribuição](docs/contribuicao.md) para decidir onde registrar a mudança e quais evidências incluir no PR.
