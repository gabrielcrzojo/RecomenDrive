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

Acesse [http://localhost:3000](http://localhost:3000). Variáveis de ambiente são opcionais nesta etapa. O arquivo [`.env.example`](.env.example) serve de referência para futuras configurações.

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
| [`docs/`](docs/index.md) | Requisitos, decisões, planejamento e diário do projeto |
| [`docs-site/.vitepress/`](docs-site/.vitepress/) | Configuração e validação do site estático |
| [`.github/`](.github/) | CI e templates de issues e pull requests |

## Contribuir

Toda alteração deve atualizar ou confirmar a documentação correspondente. Consulte o [guia de contribuição](docs/contribuicao.md) para decidir onde registrar a mudança e quais evidências incluir no PR.
