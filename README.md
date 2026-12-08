# RecomenDrive

Use Git, Node.js 24 e pnpm 10.28.2 (via Corepack ou npm install -g pnpm@10.28.2).

```sh
git clone https://github.com/gabrielcrzojo/RecomenDrive.git
cd RecomenDrive
pnpm install --frozen-lockfile
pnpm dev
```

Abra http://localhost:3000. A página em src/app funciona sem banco ou arquivo de ambiente.

## Verificação

Execute pnpm lint, pnpm typecheck e pnpm build na raiz.

## Documentação

Após instalar as dependências, execute pnpm docs:build separadamente. O VitePress usa docs/ como fonte e docs-site/.vitepress/config.mts como configuração. Links internos para páginas inexistentes interrompem o build. Use pnpm docs:preview para consultar o resultado de docs-site/.vitepress/dist/.
