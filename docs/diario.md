# Diário

## 07/12/2026

A [RD-01](https://github.com/gabrielcrzojo/RecomenDrive/issues/1) criou uma página estática para permitir o primeiro teste sem credenciais. O VitePress passou a ler diretamente os requisitos em Markdown. A CI do commit inicial aprovou a instalação congelada, o lint, os tipos e os dois builds. [Execução da CI](https://github.com/gabrielcrzojo/RecomenDrive/actions/runs/47974481380)

## 08/12/2026

A revisão da [RD-01](https://github.com/gabrielcrzojo/RecomenDrive/issues/1) reorganizou o README e definiu como atualizar a documentação junto com cada mudança. O build estático passou a validar os links para seções no HTML gerado, preservando os IDs existentes.

Na [RD-02](https://github.com/gabrielcrzojo/RecomenDrive/issues/2), `GET /api/health` retornou `200` no PostgreSQL 17 do Compose inicializado com volume vazio e nas branches Neon de produção e Preview, com a aplicação executada localmente. O endpoint retornou `503` após parar o Compose, com a URL ausente e com uma conexão sem resposta. O retorno a `200` após religar o Compose foi validado com a mesma instância da aplicação. `npm run build` passou com Turbopack em um contêiner Node.js 24.

O build da Preview na Vercel concluiu com sucesso e o health retornou `{"status":"ok"}` com a credencial exclusiva da branch Neon `preview`. A URL usa a autenticação da Vercel. [Health da Preview](https://recomendrive-gx577zcop-gabrieldacruzteixeiraojo-6507.vercel.app/api/health)

## 10/12/2026

A RD-03 adicionou a migração, o importador transacional e a exportação por revisão. A suíte de integração passou em PostgreSQL 17 descartável. A instalação congelada, o lint, a verificação de tipos e o build da documentação passaram. O build padrão da aplicação passou em um contêiner Node.js 24 sem arquivos de ambiente. [RD-03](https://github.com/gabrielcrzojo/RecomenDrive/issues/3) · [Evidências do catálogo](./catalogo.md)

A suíte do health passou a rodar junto com a do catálogo na configuração de CI. Na execução local com PostgreSQL 17, os 16 testes passaram. O endpoint retornou `503` em 2,51 s quando a resposta à consulta foi bloqueada e em 2,51 s quando o handshake ficou pendente. A mesma instância voltou a retornar `200` após a recuperação. O prazo de 5 s passou no teste com relógio simulado. [Escopo das verificações](./contribuicao.md#o-que-verificar-antes-do-pr)

## 11/12/2026

A revisão de teste `rd-04-amostra-br-2` consolidou a amostra da RD-04 com seis versões brasileiras e 98,0% de cobertura dos campos aplicáveis. A segunda busca confirmou o consumo do Polo Track no PBEV 2025 e o comprimento e a altura dos dois Tera nas fichas de lançamento. A importação preservou a revisão anterior e os IDs para a triagem 3D. [Amostra e validação da RD-04](./amostra-catalogo.md)

A RD-05 reprovou o Polo 170 TSI para o Track da amostra. O GLB do Dolphin Mini foi importado no Blender. A exportação provisória coube no orçamento com 3.126.548 bytes e 98.832 triângulos. O mantenedor autorizou seu uso exclusivamente como base para RD-13, com o padrão visual do Ddiaz Design como referência de acabamento. A publicação depende da revisão das vistas do modelo refinado. [Manifesto dos dois candidatos](./triagem-piloto-3d.md)

## 12/12/2026

Na [RD-09](https://github.com/gabrielcrzojo/RecomenDrive/issues/16), o Chromium percorreu a busca com teclado em uma janela de 320 × 740 px e PostgreSQL 17 descartável. Com o transporte Groq simulado, o pedido “Automático até R$ 130 mil e porta-malas grande” expôs o teto de R$ 130.000,00, o câmbio automático e a prioridade de porta-malas. O reenvio manual devolveu a mesma resposta na revisão `rd-04-amostra-br-2`, incluindo os IDs, a ordem, os preços e as fontes das três versões.

Ao trocar o teto para R$ 0,29, a API recebeu 29 centavos e o formulário exibiu o vazio com a frase preservada. Limpar o teto e reenviar trouxe resultados novamente. A tecla Enter abriu a URL do preço com foco visível e o conteúdo coube na largura da janela. O teste interceptou a navegação externa para validar o destino sem depender do site da fonte. [Cenários executáveis](https://github.com/gabrielcrzojo/RecomenDrive/blob/main/tests/e2e/smoke.spec.ts)

### Avaliação da RD-10 {#avaliacao-rd-10}

Em 12/12/2026, na base integrada `55da5bb`, o avaliador usou Node 24, PostgreSQL 17 local descartável e a revisão `rd-04-amostra-br-2`. Com `pnpm --silent pilot:evaluate mock`, o mock da RD-06 reconheceu RD10-01 a RD10-05. RD10-06 a RD10-24 retornaram `ai_unavailable` porque essas frases não constam do repertório. Foram 5/24 interpretações exatas e 2/30 obrigatórios explícitos preservados nos casos claros. A consulta direta conferiu em 20/20 pedidos, incluindo ordem e cobertura, com zero violações em 23 versões retornadas. [Método e corpus](./api-recomendacoes.md#reproduzir-a-avaliacao)

No commit `4d27b49`, a execução local de `node --env-file=.env scripts/evaluate-pilot.ts groq` usou o modelo real `openai/gpt-oss-20b`, PostgreSQL isolado e os mesmos rótulos. Foram **20/24** interpretações exatas (meta 22), **30/30** obrigatórios preservados e **0/23** violações. As divergências ocorreram no intérprete: ISOFIX adicional em RD10-02, prioridade e código de esclarecimento em RD10-05, prioridades em RD10-21 e RD10-22. As consultas manuais conferiram em todos os 20 casos. A execução terminou com código 1 pela meta de interpretação. Na RD-16, IA deve rever esses campos e repetir o mesmo corpus antes da liberação textual. [Saída por ID e método](/rd-10/resultados.txt)

No smoke local, o cliente mediu do envio do POST à leitura do JSON, com Next compilado em processo novo, home já aberta, PostgreSQL 17 local e Groq real. Primeira busca textual RD10-01: 625 ms. O manual equivalente levou 12 ms e trouxe os mesmos três IDs na mesma ordem. A correção para 29 centavos levou 11 ms e retornou vazio. Duas buscas simultâneas levaram 14 ms (manual) e 544 ms (texto com esclarecimento). Em outro processo com IA desligada, o texto retornou 503 e o fallback manual recuperou os três resultados. [Sete respostas sanitizadas](/rd-10/smoke-local.json)

A Vercel publicou a [Preview deste commit](https://vercel.com/gabrieldacruzteixeiraojo-6507/recomendrive/45RwRuNXgp9r37EyishzVY3nzfun). A primeira tentativa manual via POST sem sessão recebeu HTTP 401 da proteção em 422 ms. Na [Preview da branch](https://recomendrive-git-docs-rd-1-49ea9c-gabrieldacruzteixeiraojo-6507.vercel.app), o navegador abriu a aplicação e enviou RD10-01. A tela informou indisponibilidade da interpretação e preservou a frase. O fallback manual com os três critérios exibiu Tera Comfort, Dolphin Mini GL e GS nessa ordem na revisão `rd-04-amostra-br-2`. Corrigir o teto para R$ 0,29 exibiu zero elegíveis. A causa da indisponibilidade textual na Preview ainda exige confirmação. Infraestrutura e IA devem verificar a configuração da branch e repetir a equivalência com a Groq real disponível antes da liberação. A amostra local contém cinco buscas com IA habilitada e duas com IA desligada. Na release, QA deve medir pelo menos 30 buscas representativas no ambiente de destino para aferir p95 de até 3 s e reportar primeira chamada e duas simultâneas separadamente. [RNF-01](./requisitos.md#rnf-01) · [RNF-02](./requisitos.md#rnf-02)
