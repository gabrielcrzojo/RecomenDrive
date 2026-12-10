# Diário

## 07/12/2026

A [RD-01](https://github.com/gabrielcrzojo/RecomenDrive/issues/1) criou uma página estática para permitir o primeiro teste sem credenciais. O VitePress passou a ler diretamente os requisitos em Markdown. A CI do commit inicial aprovou a instalação congelada, o lint, os tipos e os dois builds. [Execução da CI](https://github.com/gabrielcrzojo/RecomenDrive/actions/runs/47974481380)

## 08/12/2026

A revisão da [RD-01](https://github.com/gabrielcrzojo/RecomenDrive/issues/1) reorganizou o README e definiu como atualizar a documentação junto com cada mudança. O build estático passou a validar os links para seções no HTML gerado, preservando os IDs existentes.

Na [RD-02](https://github.com/gabrielcrzojo/RecomenDrive/issues/2), `GET /api/health` retornou `200` no PostgreSQL 17 do Compose inicializado com volume vazio e nas branches Neon de produção e Preview, com a aplicação executada localmente. O endpoint retornou `503` após parar o Compose, com a URL ausente e com uma conexão sem resposta. O retorno a `200` após religar o Compose foi validado com a mesma instância da aplicação. `npm run build` passou com Turbopack em um contêiner Node.js 24.

O build da Preview na Vercel concluiu com sucesso e o health retornou `{"status":"ok"}` com a credencial exclusiva da branch Neon `preview`. A URL usa a autenticação da Vercel. [Health da Preview](https://recomendrive-gx577zcop-gabrieldacruzteixeiraojo-6507.vercel.app/api/health)
