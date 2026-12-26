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

## 14/12/2026

Em 14/12/2026, a comparação local a partir de `e7ae13e` usou Node 24, PostgreSQL 17 descartável, `rd-04-amostra-br-2` e o modelo real `openai/gpt-oss-20b` nos dois modos. A Groq direta acertou 22/24, preservou 29/30 obrigatórios e reportou 18.903 tokens em 24 chamadas (16.181 de entrada e 2.722 de saída). O híbrido acertou 24/24, preservou 30/30 e reportou 1.580 tokens em duas chamadas (1.337 de entrada e 243 de saída). As regras resolveram 22 casos, o que reduziu as chamadas em 91,7% e os tokens reportados em 91,6%. A Groq direta divergiu em RD10-05 (volume mínimo de porta-malas) e RD10-21 (carroceria e prioridades). Os dois modos tiveram 20/20 consultas manuais conformes e zero violações em 23 versões retornadas. A medição cobre os 24 pedidos do piloto. [Comando e métricas registradas no MLflow](./api-recomendacoes.md#comparar-groq-e-regras-locais)

### Comparação fora da RD-10 {#comparacao-fora-rd-10}

Os 18 pedidos sintéticos foram rotulados antes da execução, com seis paráfrases, seis negações e seis casos ambíguos ou que exigem esclarecimento. A rodada usou o modelo real `openai/gpt-oss-20b` nos dois modos e as regras da comparação anterior. O teste avaliou filtros, ordem das prioridades e código de esclarecimento. [Corpus, critérios e comando](./api-recomendacoes.md#pedidos-fora-da-rd-10)

Na primeira comparação, a Groq direta acertou 12/18 e reportou 14.614 tokens em 18 chamadas. O híbrido acertou 13/18 e evitou quatro chamadas. Na tentativa híbrida, a Groq respondeu HTTP 400 sem informar o uso de tokens em EXT-16, sobre duas motorizações alternativas. O MLflow manteve essa execução com uso informado em 13 das 14 chamadas e sem total de tokens.

A repetição do híbrido completou as 14 medições de uso e acertou 13/18 novamente. Foram 9.570 tokens de entrada e 2.173 de saída, uma redução de 19,6% no total em relação à Groq direta. Quatro pedidos foram resolvidos corretamente pelas regras, com três paráfrases e um esclarecimento. Os erros nos casos encaminhados ao modelo variaram entre as rodadas.

| Categoria | Groq direta | Híbrido na repetição | Chamadas evitadas | Tokens direta | Tokens híbrido |
| --- | --- | --- | --- | --- | --- |
| Paráfrases | 6/6 | 5/6 | 3 | 4.807 | 2.405 |
| Negações | 4/6 | 4/6 | 0 | 4.813 | 4.946 |
| Ambiguidades e esclarecimentos | 2/6 | 4/6 | 1 | 4.994 | 4.392 |

As duas negações que pediam excluir opções fora do contrato (EXT-10 e EXT-11) divergiram nos dois modos. O orçamento de parcela com exigência de assentos (EXT-18) foi esclarecido nas duas rodadas híbridas, em ambas após encaminhamento à Groq. A redução de 91,6% em tokens da RD-10 caiu para 19,6% neste conjunto, cuja composição inclui mais pedidos que exigem o modelo.

### Exclusões e ambiguidades em pedidos inéditos {#avaliacao-exclusoes}

O corpus de 12 pedidos foi rotulado antes das chamadas. A comparação usou o mesmo modelo real, `openai/gpt-oss-20b`, com uma cópia do híbrido anterior e a implementação atual. As respostas foram julgadas pelo mesmo contrato ampliado, que passa a representar as exclusões. [Corpus e comando](./api-recomendacoes.md#exclusoes-e-ambiguidades)

| Métrica | Híbrido anterior | Híbrido atualizado |
| --- | --- | --- |
| Acerto | 5/12 | 9/12 |
| Exclusões | 0/4 | 4/4 |
| Negações | 3/4 | 3/4 |
| Ambiguidades | 2/4 | 2/4 |
| Chamadas à Groq | 12 | 4 |
| Tokens de entrada | 8.153 | 3.905 |
| Tokens de saída | 2.009 | 612 |
| Tokens totais | 10.162 | 4.517 |

Os oito casos resolvidos pelas regras eliminaram 66,7% das chamadas e o consumo de tokens caiu 55,55%. O ganho de acerto veio das exclusões. Nas ambiguidades, a consulta à Groq caiu de quatro para duas chamadas. O modelo ainda divergiu no código de esclarecimento do pedido com tetos condicionais (EXC-12).

Na rodada de Groq direta, o provedor informou tokens em oito das doze chamadas. As respostas HTTP 400 e 429 impediram um total comparável. A repetição também apresentou esses retornos e foi encerrada após a medição voltar a ficar incompleta. A comparação entre os dois híbridos tem uso informado em todas as chamadas.

### Tetos diferentes por carroceria {#avaliacao-tetos-condicionais}

Em oito pedidos inéditos rotulados antes da execução, o híbrido atualizado acertou 8/8, incluindo 6/6 com tetos condicionais. O híbrido anterior acertou 6/8 e 4/6, respectivamente. O novo intérprete montou localmente a pergunta com o teto de cada carroceria e preservou os filtros comuns. O anterior usou seis chamadas, com 5.923 tokens de entrada e 1.272 de saída. O atualizado usou zero chamadas e zero tokens neste conjunto. [Corpus e comando](./api-recomendacoes.md#tetos-por-carroceria)

A comparação completa configurou o GPT-OSS 120B nos dois híbridos depois que o 20B retornou HTTP 429 nas seis chamadas do anterior. Com o 120B, as seis chamadas do anterior tiveram uso reportado. O atualizado também acertou 8/8 sem chamadas na execução configurada com o 20B, que segue como modelo padrão. A rodada antiga do 20B ficou registrada como incompleta e não entrou na comparação de acerto ou de consumo.

### Busca com tetos combinados {#avaliacao-tetos-combinados}

A consulta reúne as versões que atendem ao teto da própria carroceria e aos filtros comuns. A ordenação e o limite de três resultados se aplicam à lista unificada. Na revisão `rd-04-amostra-br-2`, os seis pedidos inéditos tiveram 6/6 interpretações exatas e 6/6 consultas com os IDs e a cobertura esperados. A avaliação registrou zero chamadas à Groq e zero tokens. Os casos incluíram teto exato, diferença de um centavo, carrocerias com o mesmo teto, filtros compartilhados e busca vazia. [Corpus e comando](./api-recomendacoes.md#tetos-por-carroceria)

### Câmbio e teto por carroceria {#avaliacao-cambios-por-carroceria}

A busca aplica o câmbio e o teto próprios de cada alternativa antes de ordenar a lista comum. Na revisão `rd-04-amostra-br-2`, o corpus inédito teve 6/6 interpretações exatas e 6/6 consultas com os IDs e a cobertura esperados. O MLflow registrou zero chamadas à Groq e zero tokens. Entre os casos, automático genérico aceitou o elétrico de marcha única, a exigência de CVT excluiu o automático convencional e ISOFIX e lugares permaneceram como condições compartilhadas. [Corpus e comando](./api-recomendacoes.md#cambio-por-carroceria)

### Revisão para o PR da RD-10 {#revisao-pr-rd-10}

Na branch `docs/rd-10-avaliacao-api`, sobre a base `55da5bb` e com os refinamentos locais do PR, Node 24 e PostgreSQL 17 descartável, o híbrido final acertou 24/24, preservou 30/30 obrigatórios e teve 20/20 consultas manuais conformes e 0/23 violações na revisão `rd-04-amostra-br-2`. As regras resolveram 23 pedidos. RD10-02 foi a única chamada a `openai/gpt-oss-20b` e reportou 1.340 tokens. O registro da rodada de 14/12 descreve a implementação anterior. [Saída desta rodada por pedido](/rd-10/resultados-hibrido.txt)

A revisão corrigiu escopo de câmbio em alternativas, preservação de tetos ao pedir esclarecimento e compatibilidade entre propulsão e câmbio. As duas suítes com alternativas entram na CI como avaliações por regras sem Groq. O navegador testa a edição dos limites e a validação do formulário antes de reenviar.

A verificação local em Node 24 passou na instalação congelada com pnpm 10.28.2, lint, tipos, build da aplicação, build da documentação, 58 testes Node e 11 testes Playwright. A consulta manual do mock conferiu em 20/20 casos. Os dois corpora de alternativas passaram em 6/6 cada no modo `rules`. O build padrão terminou com código 0 e os testes passaram sobre o artefato, embora o Turbopack tenha emitido um aviso interno de limpeza de uma tarefa.

Na Preview de `64e970d`, a busca textual de RD10-01 retornou `ai_unavailable`. O fallback manual consultou `rd-04-amostra-br-2` e a correção para R$ 0,29 deixou zero versões elegíveis. O smoke da RD-08 havia comprovado o adaptador isolado com Groq real. A validação integrada foi concluída em 21/12. [Deploy testado na RD-10](https://vercel.com/gabrieldacruzteixeiraojo-6507/recomendrive/9hvWbw97bXhkymEc3NmdFcdgqLrJ) · [PR da RD-08](https://github.com/gabrielcrzojo/RecomenDrive/pull/20) · [Evidência da validação integrada](#smoke-integrado-preview-rd-10)

## 17/12/2026 · Revisão da Sprint 2 {#revisao-sprint-2}

A revisão partiu de `56bb15f`, integração da RD-10. O prazo da rota passou a cobrir interpretação e catálogo, o ranking passou a aplicar o desempate previsto para somas que diferem por arredondamento e os esclarecimentos preservam critérios independentes. O formulário permite recuperar a interpretação depois de editar o rascunho manual durante a consulta. [Contrato](./contrato-busca.md) · [Entrada da Sprint 3](./planejamento.md#sprint-3)

Com Node 24.24.0, pnpm 10.28.2 e PostgreSQL 17.12 descartável, `node --env-file=.env scripts/evaluate-pilot.ts hybrid` registrou **24/24** interpretações exatas, **30/30** obrigatórios preservados, **20/20** consultas conformes e **0/23** violações na revisão `rd-04-amostra-br-2`. As regras resolveram 23 casos. A única chamada, RD10-02, recebeu HTTP 200 da Groq em 599 ms com `openai/gpt-oss-20b` e reportou 1.364 tokens. O mock confirmou as 20 consultas manuais e os dois corpora de alternativas passaram em 6/6 cada no modo `rules`. [Comandos e método](./api-recomendacoes.md#reproduzir-a-avaliacao)

No smoke HTTP local sobre o build, a primeira busca de RD10-01 com `AI_INTERPRETER=groq` levou 765 ms do envio do POST à leitura do JSON. O provedor confirmou HTTP 200 em 640 ms. A consulta manual equivalente levou 12 ms e devolveu a mesma resposta na revisão `rd-04-amostra-br-2`. A correção para R$ 0,29 retornou vazio em 10 ms. Em um segundo processo, com IA desligada, o texto retornou HTTP 503 em 90 ms e o manual recuperou os três resultados em 41 ms. Foram cinco buscas no ambiente local. A validação integrada da Preview ocorreu em 21/12. [Evidência da Preview](#smoke-integrado-preview-rd-10)

Passaram instalação congelada, lint, tipos, build estático com verificação de links, 60 testes Node e 11 cenários Playwright. O Turbopack falhou ao abrir uma porta interna no ambiente de execução. `pnpm build --webpack` gerou o artefato usado nas suítes e no smoke HTTP. Para a RD-13, o arquivo original do Dolphin Mini 2024 foi localizado e conferido. Seu SHA-256 e seus 25.765.968 bytes coincidem com o manifesto da RD-05. [Medição e reprodução](./triagem-piloto-3d.md#medicao-e-reproducao)

## 21/12/2026 · Smoke integrado da RD-10 na Preview {#smoke-integrado-preview-rd-10}

O cenário de fechamento da Sprint 2 passou no navegador autenticado com o pedido RD10-01, “Automático até R$ 130 mil e porta-malas grande”. A Preview de teste foi gerada a partir do commit `56bb15f` na branch `chore/smoke-sprint-2-preview`, com `AI_ENABLED=true` e `AI_INTERPRETER=groq` restritas a essa branch. O log de 19:45 BRT da primeira busca registra `interpreted`, HTTP 200 do provedor em **583 ms** e o modelo `openai/gpt-oss-20b`. [Deploy com Groq](https://vercel.com/gabrieldacruzteixeiraojo-6507/recomendrive/3QKQRoRppHcF24yiCmgeAmCoNuHJ) · [Roteiro do teste](./api-recomendacoes.md#smoke-integrado-na-preview)

| Cenário | Resultado observado | Tempo no navegador |
| --- | --- | ---: |
| Primeira busca textual com Groq | `ok`. Teto de 13.000.000 centavos, `automatic`, prioridade `luggage_space` e três versões na revisão `rd-04-amostra-br-2`. | 2.641 ms |
| Busca manual no mesmo deploy | `ok`. Mesma revisão, filtros, ordem e preços da busca textual. | 1.486 ms |
| Correção para 29 centavos | `empty`, `no_eligible`. O teto corrigido e a frase original continuaram visíveis. | 525 ms |
| Busca textual com IA desligada | `ai_unavailable`. O log indica que o provedor não foi chamado. A frase original permaneceu no formulário. | — |
| Recuperação manual com IA desligada | `ok`. Mesma revisão, ordem e preços com os três filtros preenchidos manualmente. | — |

Os três resultados apareceram nesta ordem: `vw-tera-g1-2026-170-tsi-a6-comfort` por R$ 126.990,00, `byd-dolphin-mini-g1-2027-gl-30-08-kwh` por R$ 118.990,00 e `byd-dolphin-mini-g1-2027-gs-38-88-kwh` por R$ 119.990,00. Os IDs correspondem aos cards na amostra publicada. [IDs e fontes da revisão](./amostra-catalogo.md) · [Deploy de fallback, commit `a5a4a9d`](https://vercel.com/gabrieldacruzteixeiraojo-6507/recomendrive/8EDWqmemnn4adjR25YuEpnbqSaG1)

Foram cinco buscas em dois deploys. Os tempos de interface incluem a automação, do início do acionamento do botão à leitura do resultado renderizado. A aferição do p95 permanece na RD-16, com pelo menos 30 buscas representativas na Preview e medições separadas da primeira chamada e de duas simultâneas. [RNF-01](./requisitos.md#rnf-01)

### Primeira conexão na Preview do PR #23 {#primeira-conexao-preview-pr-23}

Na primeira busca do PR #23 às 19:54 BRT, a Groq respondeu HTTP 200 em 376 ms e o catálogo retornou `catalog_unavailable`. O Neon registrou a retomada do compute da Preview entre 19:54:29 e 19:54:30 BRT. A função rodava em `iad1` e abriu a conexão com o banco em `aws-sa-east-1` durante essa retomada. O modo manual e a repetição textual funcionaram depois. A exceção original da leitura foi descartada pela aplicação, então a sequência confirma a retomada, mas deixa sem confirmação qual limite do driver disparou. [Deploy anterior](https://vercel.com/gabrieldacruzteixeiraojo-6507/recomendrive/qRymhrCBj8RAQzv7s2Pc7GrEig42)

A região mudou para São Paulo (`gru1`). O primeiro teste nessa região, após suspensão do Neon, ainda falhou. A Groq respondeu HTTP 200 em 588 ms e o catálogo encerrou em 2.508 ms, no limite anterior de 2,5 s. O teste local com handshake adiado em 2,8 s cobre esse cenário. A aquisição da conexão passa a ter até 4 s, a consulta mantém 2,5 s e a rota mantém o prazo total de 4,5 s. O log de falha do catálogo registra duração e motivo sanitizado, inclusive o timeout encapsulado pelo driver. [Preview que reproduziu a falha](https://vercel.com/gabrieldacruzteixeiraojo-6507/recomendrive/Hjve4MheHg4HNNWksPT8B6K5bhiV) · [Prazo da rota](./contrato-busca.md#saida-estruturada-da-groq-na-rd-08)

## 22/12/2026 · Candidato visual do Dolphin Mini GS {#candidato-dolphin-mini-rd-13}

Na base `c4b4de5` e na revisão de catálogo `rd-11-br-1`, a implementação da RD-13 confirmou o SHA-256 do original e preparou um exterior dedicado ao GS 2027. A r01 estabeleceu o fechamento da cabine e da parte inferior, mas excedeu a meta de triângulos. A r02 coube no orçamento e restaurou a leitura da óptica, mas apresentou ondulações nos reflexos da tampa. A r03 reservou mais geometria nos painéis de maior reflexo e refinou o miolo das rodas. [Issue #26](https://github.com/gabrielcrzojo/RecomenDrive/issues/26) · [Manifesto e comparação antes/depois](./manifesto-dolphin-mini-gs.md#antes-e-depois)

A r03 pesa **1.165.296 bytes**, tem **113.421 triângulos** e duas texturas embutidas de até 2.048 px por dimensão. A reimportação limpa no Blender e a decodificação Draco confirmaram os recursos e os eixos. O relatório Khronos apresentou zero erros e zero avisos. As capturas incluem as quatro vistas, detalhe de roda e farol, parte inferior e uma volta em incrementos de 10°. O aceite visual e o crédito aguardam parecer do mantenedor para o hash registrado. [Validador Khronos](/rd-13/khronos-r03.json) · [Vistas creditadas](/rd-13/vistas-r03.jpg) · [Detalhes](/rd-13/detalhes-r03.jpg) · [Órbita](/rd-13/orbita-r03.jpg)

Com Node 24.24.0, pnpm 10.28.2 e PostgreSQL 17 descartável, passaram a instalação congelada, lint, tipos, build da aplicação, build da documentação, 68 testes Node e 16 testes Playwright com Chromium. `pilot:evaluate mock` conferiu 20/20 consultas manuais e devolveu 19 interpretações indisponíveis no repertório fixo do mock. `pilot:evaluate rules tetos-combinados` e `pilot:evaluate rules cambios-por-carroceria` conferiram 6/6 interpretações e 6/6 consultas cada. Os limites de publicação, o contrato do lote e as verificações do README continuam aplicáveis ao fluxo. [Comandos do projeto](https://github.com/gabrielcrzojo/RecomenDrive/blob/main/README.md#verificações) · [Contrato da avaliação](./api-recomendacoes.md#reproduzir-a-avaliacao)

### 22/12/2026 · Reflexos do capô e da tampa na r04 {#reflexos-r04}

A comparação do GLB r03 com a malha intermediária mostrou que a redução introduzia ondulações nos reflexos dos dois painéis. A r04 fixa a geometria do capô e da tampa durante a simplificação. As vistas sob a mesma faixa de luz mostram a transição mais uniforme perto dos faróis e a faixa inferior da tampa regularizada. As capturas foram refeitas a partir do GLB reimportado. [Comparação direta](/rd-13/reflexos-r04.jpg) · [Quatro vistas](/rd-13/vistas-r04.jpg) · [Detalhes](/rd-13/detalhes-r04.jpg) · [Órbita](/rd-13/orbita-r04.jpg)

A r04 tem **1.167.412 bytes**, **113.907 triângulos** e duas texturas embutidas de até 2.048 px. O Khronos reportou zero erros e zero avisos. A preparação e a exportação repetidas produziram o mesmo SHA-256. Em 22/12/2026, Gabriel (`gabrielcrzojo`) aprovou o visual e os créditos da r04 para o hash registrado no manifesto. [Aceite da r04](./manifesto-dolphin-mini-gs.md#aceite) · [Khronos](/rd-13/khronos-r04.json) · [Medição das normais](/rd-13/normais-r04.json)

Com Node 24.24.0, pnpm 10.28.2 e PostgreSQL 17 descartável, passaram instalação congelada, lint, tipos, build da aplicação, build estático da documentação, 68 testes Node e 16 cenários Playwright no Chromium. O mock conferiu 20/20 consultas manuais e sinalizou as 19 interpretações fora de seu repertório fixo. Os cenários de tetos e câmbios por carroceria conferiram 6/6 cada em modo `rules`. [Verificações do projeto](https://github.com/gabrielcrzojo/RecomenDrive/blob/main/README.md#verificações)

## 22/12/2026 · Primeira implementação do showroom da RD-14

A branch `feat/rd-14-showroom-3d` partiu do aceite `2e7bd38`. O catálogo de teste usa `rd-11-br-1` como base. A vista de três quartos renderizada a partir do GLB r04 aprovado foi conferida como pôster, com SHA-256 e tamanho registrados. No PostgreSQL 17 descartável, o lote passou pelo dry-run, pela importação, pela exportação e pela reexecução idempotente. Uma nova revisão desativou o GLB e manteve o pôster na ficha do GS. A simulação de falha no upload do pôster reteve a saída do lote. A repetição reutilizou o GLB e enviou apenas o pôster. [Issue #27](https://github.com/gabrielcrzojo/RecomenDrive/issues/27) · [Comandos de publicação e retirada](./producao-3d.md#showroom-na-preview)

No Chromium 160, em 320 × 740 px, a busca, a comparação, a ficha e o foco no botão produziram zero requisições de GLB. O primeiro Enter iniciou a transferência. Com as URLs interceptadas, o r04 decodificou com Draco 1.5.7 e girou por teclado após nova tentativa. O teste injetou 404, falha no download do decoder e troca de versão durante a transferência. A suíte padrão também verificou GLB inválido e imagem indisponível.

Passaram a instalação congelada, lint, tipos, os dois builds, 69 testes Node e 17 Playwright. `pilot:evaluate mock` conferiu 20/20 consultas manuais com 19 interpretações fora do repertório fixo. Os dois cenários `rules` conferiram 6/6 interpretações e consultas cada. [Comandos do projeto](https://github.com/gabrielcrzojo/RecomenDrive/blob/main/README.md#verificações)

## 22/12/2026 · Publicação do showroom na Preview {#publicacao-rd-14}

O Blob público `recomendrive-rd14-preview`, em São Paulo, recebeu o GLB r04 e o pôster em caminhos com SHA-256. A branch `rd-14-showroom-preview` nasceu da Preview do Neon. A curadoria da RD-11 foi aplicada sobre `rd-04-amostra-br-2`, que já estava publicada nessa base. Na RD-14, a Vercel usou o papel de leitura `rd14_showroom_reader` e a origem desse Blob nos deploys de Preview da branch Git `feat/rd-14-showroom-3d`. O smoke usou o commit `474dcf9`. [Deploy testado](https://recomendrive-ogmcm4s54-gabrieldacruzteixeiraojo-6507.vercel.app) · [Issue #27](https://github.com/gabrielcrzojo/RecomenDrive/issues/27)

Os dois downloads passaram na verificação a partir da origem do deploy antes da importação. O GLB retornou HTTP 200, `model/gltf-binary`, CORS `*` e 1.167.412 bytes. O pôster retornou HTTP 200, `image/jpeg`, CORS `*` e 86.760 bytes. Os SHA-256 coincidiram com o manifesto no terminal e no Chromium. O dry-run, a exportação e a reimportação idempotente passaram para `rd-14-preview-1` e `rd-14-preview-2`. Entre elas, `rd-14-retirada-1` removeu o controle 3D da ficha e preservou o pôster, os créditos e os dois objetos no Blob. [Rede sanitizada, hashes e revisões](/rd-14/rede-preview.json)

O Playwright abriu o deploy protegido com Chromium 160 em um Pixel 7 emulado de 412 × 839 px. Com cache desativado, houve zero requisições de GLB durante a busca, a comparação, a abertura das fichas e o foco no botão. O toque iniciou a transferência e o Draco 1.5.7 decodificou o modelo. A câmera percorreu 489° em três gestos. A ficha GL e a comparação ficaram sem o controle 3D. O retorno ao pôster restaurou o foco. Falhas interceptadas no download do GLB e na imagem preservaram a comparação. O ensaio móvel usou emulação. [Vista inicial](/rd-14/preview-00.png) · [163°](/rd-14/preview-163.png) · [326°](/rd-14/preview-326.png) · [489°](/rd-14/preview-489.png)

Na revisão do PR #32, a ficha passou a ignorar URLs de imagem repetidas, preservar a atribuição do modelo junto à foto alternativa e liberar o modelo decodificado ao fechar o visualizador. O teste de navegador verifica o cancelamento da transferência pela aplicação e a troca de um pôster indisponível por uma foto. A confirmação em aparelho físico ficou para o mantenedor, pois a sessão de teste só tinha um dispositivo emulado. O roteiro da Preview descreve como repetir a volta de 360° por toque e registrar o aparelho e o navegador. [Revisão no GitHub](https://github.com/gabrielcrzojo/RecomenDrive/pull/32) · [Roteiro da Preview](./producao-3d.md#publicar-e-ativar-os-vinculos)

## 23/12/2026 · Revisão móvel da RD-15 {#revisao-movel-rd-15}

A execução local usa a aplicação da integração da RD-14, commit `06612b0772915f64d392cb332beec470c5fad9a8`, com as regressões da RD-15. Em 22/12/2026, a RD-14 registrou o ensaio emulado na Preview. Em 23/12/2026, Gabriel abriu a Preview revisada no iPhone e enviou um vídeo e duas capturas do showroom do GS. [Issue #28](https://github.com/gabrielcrzojo/RecomenDrive/issues/28) · [Sprint 3](./planejamento.md#sprint-3)

| Ambiente | Commit e revisão publicada | Navegador, sistema e dispositivo | Entrada e cache |
| --- | --- | --- | --- |
| Playwright local | `06612b0772915f64d392cb332beec470c5fad9a8`, `rd-11-br-1` em PostgreSQL 17 descartável | Chromium 160.0.8195.19 headless, Fedora 43 x86_64, viewport desktop de 320 × 740 px | Teclado. Contexto novo, cache HTTP desabilitado ao ativar a interceptação de rede. |
| Preview da RD-14, evidência de 22/12 | `474dcf9853c76522509abce8b1a7e08a77ab22e0`, `rd-14-preview-2` | Chromium 160.0.8195.19, Pixel 7 emulado em 412 × 839 px. Sistema do host ausente do registro de rede | Toque emulado, cache desativado. [Deploy](https://recomendrive-ogmcm4s54-gabrieldacruzteixeiraojo-6507.vercel.app) · [Registro sanitizado](/rd-14/rede-preview.json) |
| Preview revisada, aparelho físico em 23/12 | `2e6c68a`, `rd-14-preview-2`. [Deploy](https://recomendrive-pmu3ipzko-gabrieldacruzteixeiraojo-6507.vercel.app) | iPhone 13 Pro Max, navegador integrado do ChatGPT. Versão do iOS, versão do navegador e viewport em CSS px não aferidas. | Toque. Condição de cache não aferida. |

**Identidade da mídia.** GL `byd-dolphin-mini-g1-2027-gl-30-08-kwh` e GS `byd-dolphin-mini-g1-2027-gs-38-88-kwh`. O vínculo 3D do GS é `dolphin-mini-gs-br-2027-exterior-glb` e o pôster é `dolphin-mini-gs-br-2027-exterior-cover`. O manifesto registra 1.167.412 bytes e SHA-256 `a45edd9a0fc7523dad14671b53df455879b4388eb656c6087c377418df6fadbc` para o GLB r04. A conferência do hash consta no ensaio emulado de 22/12 e na verificação dos arquivos usados pelo teste local. [IDs e filtros RD-11](./ampliacao-rd-11.md#busca-manual-e-casos-para-comparacao) · [Manifesto e créditos](./manifesto-dolphin-mini-gs.md#aceite)

### Chromium a 320 px

Use Tab e Shift+Tab para navegar entre os controles, Espaço para marcar versões e Enter ou Espaço para acionar botões. No campo de preço, edite o texto. Nos seletores nativos, use as setas e Home para mudar o valor. Ao abrir uma fonte em nova aba, feche essa aba para voltar à ficha. O Playwright intercepta a URL esperada para reproduzir essa navegação sem depender da disponibilidade da fonte externa.

| Cenário | Passos | Esperado | Observado | Evidência | Estado |
| --- | --- | --- | --- | --- | --- |
| Busca manual, ficha e fonte | Busque sedã automático até R$ 121.190. Abra a ficha do Onix Plus Turbo AT e sua fonte. Feche a aba da fonte, volte com Shift+Tab para **Fechar** e acione com Enter. | Rótulos identificam a versão e o ano-modelo. Fonte corresponde ao mesmo preço e versão. O foco volta à fonte na ficha e depois ao botão da ficha. | Onix Plus Turbo AT 2026, preço de R$ 121.190,00, linha da tabela nacional e autonomia indisponível. Ordem, foco visível e retorno confirmados. | [Ficha](/rd-15/ficha-320.png) | Passou |
| Corrigir filtro e comparar dois | Mantenha sedã e teto e mude câmbio para sem preferência. Selecione o Turbo AT e o 1.0 MT, nessa ordem. Compare, confira fontes e retire o Turbo AT. | A comparação segue a ordem dos cartões, com rótulos, unidades e fontes associados às colunas. Ao restar uma versão, o foco volta à caixa removida. | Colunas 1.0 MT e Turbo AT, referências da tabela nas pp. 9 e 10, unidades L e kg. A caixa do Turbo AT perdeu a marcação e recebeu o foco. | [Comparação de dois](/rd-15/comparacao-2-320.png) | Passou |
| Comparar três, retirar e refazer | Busque hatch manual até R$ 100.000. Marque Mobi, Argo e HB20, compare e retire a versão do meio. Feche o painel e refaça a busca com os mesmos filtros. | A comparação mantém os dois IDs restantes e suas fontes. O foco vai para **Fechar**, depois **Comparar**. Nova busca limpa a seleção. | Argo saiu, fontes de Mobi e HB20 mantiveram a ordem, foco visível no painel e caixas coerentes ao fechar. **Comparar** voltou a ficar desabilitado na nova busca. | [Comparação de três](/rd-15/comparacao-3-320.png) | Passou |
| Vazio e recuperação | Troque o teto dos hatches para R$ 0,29 e busque. Em seguida restaure R$ 100.000 e envie com Espaço. | Vazio orienta a ajustar filtros. Após corrigir, três cartões aparecem na mesma revisão e sem seleção. | Vazio sem cartões nem diálogo. A correção recuperou as três versões em `rd-11-br-1`, sem rolagem horizontal. | Cenário **ficha e comparação de duas ou três versões por teclado em 320 px** | Passou |
| Ciclos incompatíveis | Compare os dois sedãs por teclado. O teste usa resposta controlada de 12 km/L urbano para uma versão e 14 km/L rodoviário para a outra. Avance com Tab até as duas fontes. | Cada medição fica no seu ciclo, com unidade, fonte e aviso de comparação direta suspensa. | Duas linhas distintas, aviso de diferença de ciclo e foco visível nas duas fontes da economia. | Cenário **exibe consumo urbano e rodoviário em grupos distintos com o motivo** | Passou |
| Falha de ficha e recuperação | Intercepte a rota de fichas com 503 e depois com resposta incompleta. Tente novamente. Simule revisão expirada e repita a busca pela ação do painel. | A ficha incompleta é rejeitada, a nova tentativa recupera a fonte e a nova busca usa o último filtro enviado. | A ficha recuperou a fonte após duas falhas injetadas. A revisão expirada levou à busca anterior, preservou o rascunho do filtro e moveu o foco ao aviso. | Cenário **mensagem recuperável, retorno inválido e revisão expirada** | Passou |

Para repetir, use o checkout da RD-15 e siga as [verificações do projeto](https://github.com/gabrielcrzojo/RecomenDrive/blob/main/README.md#verificações) com Chromium instalado. A suíte carrega a amostra e a ampliação em um banco descartável. Use um diretório de saída existente para guardar as capturas. [Alterações em `tests/e2e/smoke.spec.ts`](https://github.com/gabrielcrzojo/RecomenDrive/pull/33/files)

```sh
RD12_EVIDENCE_DIR="$EVIDENCIAS" pnpm test:e2e -g 'fichas e comparação com a RD-11'
```

### Rotação e recuperação na Preview

#### Evidências do teste no iPhone {#relato-iphone-rd-15}

A primeira captura mostra o GS renderizado. O vídeo de 7,9 s começa de frente, passa por um lado, pela traseira e pelo outro lado, e termina em três quartos dianteiros. Os créditos a tonielpro520 e à licença CC BY 4.0 seguem visíveis. A gravação tem 512 × 838 pixels. O ângulo em graus e a ação de voltar ao pôster ficaram sem registro. Uma segunda captura, posterior, mostra o pôster com os créditos.

As imagens foram recortadas para mostrar o showroom. A sequência reúne cinco quadros do vídeo em ordem cronológica, em um PNG sem áudio. [GS renderizado](/rd-15/iphone-gs-3d.png) · [Pôster e créditos](/rd-15/iphone-poster-creditos.png) · [Sequência da rotação](/rd-15/iphone-rotacao-quadros.png)

Gabriel, mantenedor do projeto, confirmou no iPhone a comparação GL/GS, a ficha do GL sem botão 3D, a rotação por toque e o retorno à imagem. A gravação e as capturas documentam parte do ensaio. A comparação, a ausência do botão no GL e o acionamento de **Voltar à imagem** constam do relato. O ângulo do giro e a rede no aparelho ficaram sem aferição.

#### Reteste e evidências pendentes {#reteste-e-evidencias-pendentes}

O mantenedor transferiu para a Sprint 4 a captura de rede em aparelho físico com cache frio e o bloqueio controlado com recuperação do GLB. [Planejamento da Sprint 4](./planejamento.md#sprint-4) · [Passo a passo no iPhone](#capturar-rede-no-iphone)

| Cenário | Passos | Esperado | Observado | Evidência | Estado |
| --- | --- | --- | --- | --- | --- |
| Preview emulada, carregamento e rotação | Compare GL e GS, abra a ficha GS, foque **Ver em 3D** e acione por toque. Faça uma volta e volte ao pôster. | Zero GLB antes da ação, transferência do r04 na ativação, órbita de ao menos 360°, créditos e retorno. | Emulação da RD-14 registrou zero requisições antecipadas, HTTP 200 com SHA-256 conferido e 489° em três gestos. O retorno restaurou pôster e foco. | [Rede](/rd-14/rede-preview.json) · [0°](/rd-14/preview-00.png) · [163°](/rd-14/preview-163.png) · [326°](/rd-14/preview-326.png) · [489°](/rd-14/preview-489.png) | Passou |
| Recuperação automatizada, mídia interceptada | Execute o cenário **showroom da RD-14**. Injete erro no GLB e no pôster, tente novamente e troque de ficha durante outra transferência. | O fluxo preserva imagem ou alternativa, créditos e acesso à fonte do preço. A transferência em curso é cancelada ao fechar. | O Chromium verificou o fluxo com mídia simulada e repetiu o ensaio com os bytes conferidos do GLB r04, pôster e Draco 1.5.7. Houve zero requisições antes da abertura. Após 404, falha do decoder e transferência cancelada, a nova abertura decodificou o r04 e permitiu girar por teclado. | [Rede local sanitizada](/rd-15/rede-local-r04.json) · [Posição inicial](/rd-15/r04-posicao-inicial.png) · [Giro por teclado](/rd-15/r04-giro-por-teclado.png) · [Comando](./producao-3d.md#showroom-na-preview) | Passou |
| Aparelho físico, rotação e créditos do GS | Abra a ficha do GS, acione **Ver em 3D**, gire o carro por toque e confira a atribuição. | O GS renderiza, responde ao toque e mantém os créditos visíveis durante a rotação. | O GS renderizou. A gravação mostra vistas da frente, dos lados e da traseira, com créditos durante a rotação. O ângulo ficou sem medição. | [GS renderizado](/rd-15/iphone-gs-3d.png) · [Quadros da rotação](/rd-15/iphone-rotacao-quadros.png) | Passou |
| Aparelho físico, retorno ao pôster | Após girar o GS, toque em **Voltar à imagem** e confira o pôster e a atribuição. | A ficha volta a mostrar o pôster com os créditos e permanece acessível. | O mantenedor confirmou o retorno à imagem. O pôster aparece em captura posterior. O acionamento de **Voltar à imagem** ficou sem registro visual. | Relato do mantenedor · [Pôster e créditos](/rd-15/iphone-poster-creditos.png) | Passou por relato |
| Aparelho físico, comparação de GL e GS | Busque os dois elétricos, selecione GL e GS e abra a comparação. | A comparação exibe as duas versões na revisão da busca. | O mantenedor confirmou a comparação GL/GS no aparelho. | Relato do mantenedor | Passou por relato |
| Aparelho físico, rede com cache frio | Inicie a captura de rede com cache frio antes de carregar a Preview. Abra a ficha GS, observe a rede e acione **Ver em 3D**. | Zero requisições de GLB antes do toque. A primeira transferência corresponde ao r04 do manifesto após a ativação. | A condição do cache ficou sem aferição. Sem captura física para verificar a ordem das requisições, a transferência ou o SHA-256 do arquivo recebido no iPhone. | Anexar rede sanitizada antes e depois da ativação e conferir o arquivo servido. | Pendente na Sprint 4 |
| Aparelho físico, ficha sem mídia 3D | Abra a ficha do Dolphin Mini GL. Volte e abra o GS. | A ficha GL permanece acessível e sem **Ver em 3D**. O GS mantém seu vínculo. | O mantenedor confirmou a ficha do GL sem botão 3D e a abertura do GS. | Relato do mantenedor | Passou por relato |
| Aparelho físico, transferência bloqueada | Em sessão controlada, bloqueie apenas a URL do GLB no inspetor remoto. Acione **Ver em 3D**, confira o erro e abra a fonte da ficha. Remova o bloqueio e tente novamente. | Imagem e créditos continuam disponíveis, a ficha e sua fonte respondem e a nova tentativa abre o r04. | Ensaio em aparelho físico diferido pelo mantenedor. | Anexar rede sanitizada e capturas do erro e da recuperação. | Pendente na Sprint 4 |

#### Capturar a rede e testar a recuperação no iPhone {#capturar-rede-no-iphone}

1. No iPhone, abra **Ajustes → Apps → Safari → Avançado** e ligue **Inspetor Web**. No Safari do Mac, abra **Safari → Ajustes → Avançado** e habilite os recursos para desenvolvedores. Conecte o iPhone por cabo, desbloqueie-o e confirme a confiança no Mac se o iOS solicitar. Abra a Preview no **Safari do iPhone**. No Mac, escolha **Desenvolvedor → [seu iPhone] → [a aba da Preview]**. [Apple · Inspecionar iOS](https://developer.apple.com/documentation/safari-developer-tools/inspecting-ios) · [Apple · Ativar recursos de desenvolvedor](https://developer.apple.com/documentation/safari-developer-tools/enabling-developer-features) · [Preview do ensaio anterior](https://recomendrive-pmu3ipzko-gabrieldacruzteixeiraojo-6507.vercel.app)
2. No inspetor da aba do iPhone, abra **Network**, habilite **Ignore Cache** e **Preserve Log**, limpe a lista e recarregue a página no iPhone. Use a busca manual com **Elétrico a bateria**, câmbio **Automático** e teto de **R$ 120.000**. Anote a revisão exibida na busca. Compare GL e GS, feche a comparação e abra a ficha do GS. Filtre por `.glb` e capture a lista vazia com o botão **Ver em 3D** ainda disponível. Mantenha o inspetor aberto durante o ensaio. [WebKit · Aba Network](https://webkit.org/web-inspector/network-tab/)
3. Toque em **Ver em 3D** no iPhone. Aguarde o modelo abrir e capture a linha do `GET` para o GLB. O esperado é HTTP 200, MIME `model/gltf-binary` e tamanho do recurso de **1.167.412 bytes**. Use **Resource Size** para o tamanho do corpo e registre **Transfer Size** separadamente se estiver disponível. Gire o modelo, confira os créditos e toque em **Voltar à imagem**. Se o inspetor permitir salvar o GLB, confira o SHA-256 no Terminal do Mac com `shasum -a 256 arquivo.glb`. Se for preciso baixar o mesmo URL separadamente para calcular o hash, identifique o download como uma conferência independente. [Manifesto e SHA-256 da r04](./manifesto-dolphin-mini-gs.md#aceite)
4. No inspetor do Mac, use **Block Request URL** no recurso GLB recém-carregado para bloquear apenas aquele arquivo. No iPhone, toque em **Ver em 3D** de novo. Registre a requisição bloqueada e a mensagem da ficha. Confira o pôster, os créditos e o acesso à fonte do preço. Volte à ficha, desative o bloqueio em **Sources → Local Overrides** e toque em **Tentar 3D novamente**. Registre a nova transferência bem-sucedida e o modelo renderizado. Se o bloqueio ficar ativo ao repetir, encerre o ensaio desativando-o. [WebKit · Local Overrides](https://webkit.org/web-inspector/local-overrides/)
5. Anexe os recortes de antes, depois, bloqueio e recuperação. Inclua data, modelo do iPhone, versão do iOS, Safari, largura CSS, URL da Preview, commit, revisão e condição de cache. Para cada requisição, registre fase, método, caminho do GLB, status ou erro e bytes observados. Compartilhe só o recorte sanitizado e as capturas, com cookies, tokens, credenciais e consultas pessoais removidos.

### Decisão da revisão do dia 15

O mantenedor deu aceite funcional à RD-15 e congelou o escopo da Sprint 3 na busca, na comparação e na rotação do GS. O aceite usa a validação por teclado em Chromium, a emulação da RD-14 e a confirmação funcional do mantenedor no iPhone. A captura de rede em aparelho físico com cache frio e o teste de bloqueio e recuperação do GLB foram diferidos por decisão do mantenedor para a Sprint 4. Avaliação de latência real, testes com participantes e promoção ficam para as etapas seguintes. [Planejamento](./planejamento.md#sprint-3) · [Evidências do iPhone](#relato-iphone-rd-15) · [Reteste na Sprint 4](#reteste-e-evidencias-pendentes)

Se houver bloqueio de teclado, troca de identidade, GLB antes da ativação ou falha sem recuperação, registre na [issue #28](https://github.com/gabrielcrzojo/RecomenDrive/issues/28) o cenário, impacto, passos, esperado, observado, evidência, responsável e condição de reteste. Vincule a correção à linha afetada da matriz e repita o cenário com o commit e a revisão corrigidos. O estado do cenário segue pendente enquanto faltar evidência.

### Verificações locais

| Comando | Resultado |
| --- | --- |
| `pnpm install --frozen-lockfile`, `pnpm lint`, `pnpm typecheck`, `pnpm build` | Passaram com Node.js 24.24.0 e pnpm 10.28.2. |
| `pnpm docs:build` e `pnpm docs:preview` | Build passou com checagem de links. No Chromium, o índice abriu o dicionário, os fluxos, as ADRs e a matriz. O retorno ao planejamento, os links das cinco issues e o carregamento das evidências locais foram conferidos. |
| `pnpm test` e `pnpm test:e2e` | 69 testes Node e 17 cenários Playwright passaram com PostgreSQL 17.12. O cenário do showroom também passou com o GLB r04, o pôster e o Draco 1.5.7 interceptados. |
| `pnpm pilot:evaluate mock` | 20/20 consultas manuais conformes. O mock sinalizou 19 interpretações fora do repertório. |
| `pnpm pilot:evaluate rules tetos-combinados` e `pnpm pilot:evaluate rules cambios-por-carroceria` | 6/6 interpretações e consultas conformes em cada cenário. |

## Revisão técnica antes da Sprint 4 {#preparacao-sprint-4}

A revisão partiu do commit `5621440`, que integrou a RD-15 à `main`. O preço dos Yaris Cross passou a mostrar a precisão mensal da fonte. A ficha valida ISOFIX de série com `true` e representa ausência comprovada com o estado `absent`. Cada linha de consumo ou autonomia que explica uma incompatibilidade usa as medições mais próximas. [PR da RD-15](https://github.com/gabrielcrzojo/RecomenDrive/pull/33) · [Contrato de fichas](./api-recomendacoes.md#fichas-e-comparacao)

O catálogo `rd-11-br-1` mantém campos sem observação selecionada como **Indisponível**, inclusive autonomia em versões da ampliação sem evidência selecionada de não aplicação. Uma alteração desses estados depende de curadoria e de nova publicação. [Cobertura da RD-11](./ampliacao-rd-11.md#cobertura-por-campo) · [Critérios da Sprint 4](./planejamento.md#entrada-sprint-4)

Em 23/12/2026, a instalação congelada, lint, tipos e build da documentação passaram. O Chromium abriu o planejamento da Sprint 4 e o tutorial a partir do índice estático. O ambiente local impediu o Turbopack de abrir uma porta interna. A aplicação foi compilada com `pnpm build --webpack` para as suítes.

Com PostgreSQL 17 descartável, passaram 70 testes Node e 18 cenários Playwright. O cenário do showroom também passou separadamente com os bytes conferidos do GLB r04, o pôster e o decoder Draco 1.5.7 interceptados. O avaliador confirmou 20/20 consultas manuais no mock, com 19 interpretações fora do repertório, e 6/6 interpretações e consultas em cada cenário de regras locais. O mantenedor deve capturar a rede com cache frio e testar o bloqueio e a recuperação no iPhone antes da publicação da demo na RD-19. [Verificações do projeto](https://github.com/gabrielcrzojo/RecomenDrive/blob/main/README.md#verificações) · [Reteste no iPhone](#capturar-rede-no-iphone)

## Validação do candidato à release da RD-16 {#validacao-rd-16}

Em 24/12/2026, a validação começou pelo SHA `d9b2c0ea8365caefaff9511e9689879e067e59b0` da `main`. A CI passou com PostgreSQL 17 descartável, inclusive o Playwright. O candidato usa o modo híbrido e o modelo `openai/gpt-oss-20b`. [Issue #35](https://github.com/gabrielcrzojo/RecomenDrive/issues/35) · [Execução da CI](https://github.com/gabrielcrzojo/RecomenDrive/actions/runs/51494195025) · [Roteiro de validação](./api-recomendacoes.md#validacao-rd-16)

### Série histórica e consultas

Uma execução local de `RD16_REPORT=docs/public/rd-16/corpus-hibrido.json node --env-file=.env scripts/evaluate-pilot.ts hybrid` usou a chave no processo do avaliador e um banco descartável com `rd-04-amostra-br-2`. Os 24 rótulos mantiveram os resultados da rodada híbrida final da RD-10. [Relatório por ID](/rd-16/corpus-hibrido.json) · [Resultado anterior](/rd-10/resultados-hibrido.txt)

| Medida | RD-10 | RD-16 |
| --- | ---: | ---: |
| Interpretações e esclarecimentos exatos | 24/24 | 24/24 |
| Obrigatórios preservados nos casos claros | 30/30 | 30/30 |
| Consultas manuais conformes | 20/20 | 20/20 |
| Versões inelegíveis entre as retornadas | 0/23 | 0/23 |

As regras resolveram 23 pedidos. A chamada de RD10-02 recebeu HTTP 200 da Groq em 991 ms, com 1.313 tokens reportados. O resultado preservou os filtros vazios do rótulo. Houve zero falhas operacionais e zero divergências de consulta. A execução manual usou os filtros originais em cada caso claro.

### Verificações locais

| Comando | Resultado |
| --- | --- |
| `pnpm install --frozen-lockfile`, `pnpm lint`, `pnpm typecheck`, `pnpm docs:build` | Passaram com Node 24.24.0 e pnpm 10.28.2. |
| `pnpm build` | O host bloqueou a porta interna do Turbopack. O Webpack falhou ao ler a configuração do TypeScript. O build padrão passou na CI e com `node node_modules/next/dist/bin/next build` em contêiner Node 24.23.0 isolado. |
| `pnpm test` | 70 testes passaram com PostgreSQL 17.12. Os oito casos da RD-11 confirmaram revisão, ordem, cobertura e preços. O Onix Plus Turbo AT entrou com 12.119.000 centavos e saiu com 12.118.999. |
| `pnpm exec playwright install chromium`, `pnpm test:e2e` | 18 cenários passaram, incluindo texto simulado, manual, vazio, esclarecimento, comparação de duas e três versões e recuperação do showroom. |
| `pnpm pilot:evaluate mock` | 5/24 interpretações exatas, 19 fora do repertório, 20/20 consultas conformes e 0/23 versões inelegíveis. |
| `pnpm pilot:evaluate rules tetos-combinados` e `pnpm pilot:evaluate rules cambios-por-carroceria` | 6/6 interpretações e consultas conformes em cada conjunto. |

### Ensaio do coletor

Em uma cópia local com transporte simulado, o PostgreSQL descartável recebeu a ampliação e um lote de teste do showroom com o ID `rd-14-preview-2`. O coletor manteve 30 observações, inclusive HTTP 429 em EXT-06 e HTTP 503 em EXT-08. A 29ª duração conferiu com a ordenação independente. O teste encurtou os intervalos e registrou a primeira chamada e o par em campos separados. Em EXT-04, os modos devolveram a mesma revisão, filtros, IDs ordenados e preços. Após um HTTP 503 interceptado, a interface ofereceu o manual em 4.388 ms e recuperou os mesmos resultados.

Em um teste local separado com atraso de 6 s no transporte do provedor, o servidor encerrou a interpretação em 4.006 ms. O cliente leu o HTTP 503 com `ai_unavailable` em 4.338 ms. O Chromium mostrou a opção manual em 4.356 ms. O teto de R$ 130 mil recuperou Mobi Like, Argo Drive e HB20 Comfort na revisão de teste.

### Preview da RD-16 em 24/12/2026 {#preview-rd-16}

A Vercel publicou o SHA `d9b2c0ea8365caefaff9511e9689879e067e59b0` em `gru1` na branch `chore/rd-16-validacao-release`. A configuração de Preview dessa branch usa `AI_ENABLED=true`, `AI_INTERPRETER=hybrid` e `GROQ_MODEL=openai/gpt-oss-20b`, com a chave sensível de Preview no servidor. A conexão com pool usa o papel de leitura `rd14_showroom_reader` na branch Neon `rd-14-showroom-preview`. [Deploy na Vercel](https://vercel.com/gabrieldacruzteixeiraojo-6507/recomendrive/nDYy7C61dKMmUAJvsDCRQUp5xLaa) · [Preview protegida](https://recomendrive-dahy2qmbw-gabrieldacruzteixeiraojo-6507.vercel.app) · [Procedimento da RD-16](./api-recomendacoes.md#validacao-rd-16)

O health respondeu HTTP 200. A busca pelos elétricos devolveu GL e GS na revisão `rd-14-preview-2`. A ficha do GS confirmou a mesma revisão, o pôster e o GLB r04 com Draco. A conferência dos arquivos públicos coincidiu com os hashes do manifesto e os tamanhos de 86.760 e 1.167.412 bytes, respectivamente. O catálogo continha 16 versões ativas. [Mídia aprovada](./producao-3d.md#showroom-na-preview)

No Chromium, entre 12:20:48 e 12:21:22 BRT, o **p95 foi de 686 ms em 30 buscas**, dentro da meta de 3 s. A 29ª duração foi a do RD10-02, que recebeu HTTP 503. A série preservou essa falha e incluiu 20 respostas com versões, cinco vazias e quatro esclarecimentos. Nenhum pedido atingiu o timeout do cliente. A maior duração foi 729 ms. [RNF-01](./requisitos.md#rnf-01)

O servidor registrou cinco eventos `groq.interpretation` associados aos IDs de requisição do Chromium. Nos demais 25 pedidos, a aplicação respondeu HTTP 200 e as regras do SHA publicado resolveram os textos integralmente. A verificação cruzou a execução dessas regras com a ausência de evento da Groq para os respectivos IDs. [Contrato do intérprete](./contrato-busca.md#saida-estruturada-da-groq-na-rd-08)

| Pedido | Cliente (ms) | Interpretação no servidor (ms) | HTTP da Groq | Resposta da aplicação |
| --- | ---: | ---: | ---: | --- |
| RD10-02 | 686 | 595 | 400 | 503 · `ai_unavailable` |
| EXT-02 | 584 | 494 | 200 | 200 · `empty` |
| EXT-04 | 532 | 440 | 200 | 200 · `ok` |
| EXT-06 | 594 | 426 | 200 | 200 · `ok` |
| EXT-08 | 729 | 536 | 200 | 200 · `ok` |

O HTTP 400 do provedor interrompeu a interpretação de RD10-02 antes da consulta. O log registrou o código e a duração. A causa específica da rejeição ficou indeterminada. Os dois retestes do mesmo pedido no mesmo deploy retornaram HTTP 200 com a revisão esperada. A falha original permanece na série. [Dados por requisição, inclusive os retestes](/rd-16/preview.json)

#### Medições fora do p95

| Observação | Pedido | Cliente (ms) | Interpretação no servidor (ms) | HTTP da Groq e da aplicação |
| --- | --- | ---: | ---: | --- |
| Primeira busca após 300.061 ms sem buscas do coletor | RD10-02 | 1.461 | 542 | 200 |
| Par simultâneo, início às 12:26:25.512 BRT | RD10-02 | 608 | 404 | 200 |
| Par simultâneo, início às 12:26:25.513 BRT | EXT-04 | 608 | 430 | 200 |

#### Equivalência e recuperação

No Chromium a 320 px, o envio de EXT-04 pelo formulário acionou a Groq real. O servidor registrou `interpreted`, HTTP 200 e 437 ms para `openai/gpt-oss-20b`. O formulário exibiu câmbio automático e as prioridades de menor preço e maior porta-malas, nessa ordem. O reenvio manual manteve os filtros, a revisão `rd-14-preview-2`, os IDs e os preços em centavos.

| Ordem | ID | Preço em centavos |
| ---: | --- | ---: |
| 1 | `chevrolet-onix-plus-g2-2026-10t-a6-turbo-at` | 12.119.000 |
| 2 | `vw-tera-g1-2026-170-tsi-a6-comfort` | 12.699.000 |
| 3 | `byd-dolphin-mini-g1-2027-gl-30-08-kwh` | 11.899.000 |

O teste de recuperação interceptou uma busca textual no navegador e devolveu HTTP 503 com `ai_unavailable` após 4 s. A interface exibiu a opção manual em **4.411 ms** desde o envio. O formulário consultou o catálogo da Preview e recuperou as três versões com os mesmos preços. O encerramento do servidor em atraso de transporte foi medido no ensaio local. Na Preview, o erro real de RD10-02 chegou ao cliente em 686 ms. [Tempos e resultados dos três envios](/rd-16/preview.json)

Os oito casos manuais da RD-11 passaram na mesma Preview, com a revisão, os IDs ordenados, a cobertura e os preços da curadoria. O teto de 12.119.000 centavos incluiu o Onix Plus Turbo AT. Com 12.118.999 centavos, a busca retornou `empty` e `no_eligible`. [Matriz de referência](./ampliacao-rd-11.md#busca-manual-e-casos-para-comparacao) · [Resultados por caso](/rd-16/preview.json)

### Investigação e reteste de RD10-02 em 24/12/2026 {#reteste-rd10-02}

O log da Preview original, às 12:20:49 BRT, registrou HTTP 400 da Groq em 595 ms. O adaptador encerrava a resposta antes de ler o código de erro. A consulta ao catálogo só começaria após uma interpretação válida. [Registro original](/rd-16/preview.json)

O adaptador do SHA `d9b2c0e` enviou “Viajo com crianças” à Groq em duas rodadas locais de diagnóstico, com `openai/gpt-oss-20b`, esquema estrito, esforço baixo e limite de 450 tokens. O corpo permaneceu idêntico nas sete chamadas. A Groq devolveu HTTP 400 na quarta chamada da primeira rodada e na terceira da segunda. Nos dois casos, o código foi `json_validate_failed`. Na segunda reprodução, o JSON gerado omitiu `excludeIsofix`. O esquema exige esse campo com valor `null` quando a pessoa não expressa o critério. Essa omissão explica a segunda reprodução. O registro da Preview original permite confirmar apenas o HTTP 400. [Esquema estrito da Groq](https://console.groq.com/docs/structured-outputs) · [Rótulo RD10-02](/rd-10/corpus.json)

Das cinco respostas HTTP 200, três coincidiram com os filtros vazios do rótulo. A correção em `489b0a9` trata o contexto de viagem com crianças pelas regras locais do híbrido e mantém exigências explícitas. O adaptador passou a registrar o código `json_validate_failed` quando a Groq o devolve. O log exclui a geração rejeitada e o texto do pedido. [BR-04](./requisitos.md#br-04) · [Contrato de busca](./contrato-busca.md#saida-estruturada-da-groq-na-rd-08)

Na nova Preview, entre 12:34:02 e 12:34:10 BRT, o Chromium fez seis buscas na revisão `rd-14-preview-2`. A aplicação respondeu HTTP 200 em todas. O único evento `groq.interpretation` correspondeu ao controle EXT-04, com HTTP 200 da Groq em 455 ms. [Deploy corrigido](https://vercel.com/gabrieldacruzteixeiraojo-6507/recomendrive/6SqhQEahXWpEog5kAvXt1o1sdbu2) · [Dados do reteste](/rd-16/reteste-rd10-02.json)

| Caso | Tempo do cliente (ms) | Resultado |
| --- | ---: | --- |
| RD10-02, três envios | 1.400, 95 e 89 | Filtros vazios pelas regras locais |
| Manual com filtros vazios | 89 | Mesma revisão, IDs ordenados e preços |
| Viagem com crianças e ISOFIX de série | 93 | `requiresIsofix: true` |
| EXT-04 | 611 | Groq, câmbio automático e prioridades de menor preço e maior porta-malas |

As três buscas RD10-02 e a manual devolveram Mobi Like, Argo Drive e HB20 Comfort, nessa ordem, por 7.906.000, 9.299.000 e 9.614.000 centavos. O reteste foi pontual. O p95 de 686 ms corresponde à série original de 30 buscas do SHA `d9b2c0e`.

Na validação local da correção, `pnpm pilot:evaluate rules` acertou 24/24 pedidos, preservou 30/30 obrigatórios, confirmou 20/20 consultas e retornou 0/23 versões inelegíveis. A instalação congelada, o lint, os tipos, o build em contêiner Node 24 e o build da documentação passaram. O PostgreSQL 17 descartável sustentou 72 testes Node e 18 cenários Playwright. O mock confirmou as 20 consultas manuais e os dois conjuntos de alternativas passaram em 6/6 cada.

### Validação completa do candidato corrigido {#validacao-corrigida-rd-16}

Em 24/12/2026, a rodada completa usou o SHA `489b0a9275d535200bde577178a639c68822e606`. A Preview em São Paulo usou o modo híbrido, `openai/gpt-oss-20b` e o catálogo de leitura da branch Neon `rd-14-showroom-preview`. O health respondeu HTTP 200. A aplicação devolveu `rd-14-preview-2` na busca e na ficha do Dolphin Mini GS, com o pôster e o GLB r04 do manifesto. [Deploy corrigido](https://vercel.com/gabrieldacruzteixeiraojo-6507/recomendrive/6SqhQEahXWpEog5kAvXt1o1sdbu2) · [Roteiro da RD-16](./api-recomendacoes.md#validacao-rd-16)

No banco histórico descartável, uma execução de `pilot:evaluate hybrid` usou os mesmos 24 rótulos e a revisão `rd-04-amostra-br-2`. O híbrido acertou **24/24**, preservou **30/30** obrigatórios e confirmou **20/20** consultas manuais, com **0/23** versões inelegíveis. As regras locais resolveram os 24 casos, inclusive RD10-02. A rodada anterior encaminhou esse pedido à Groq. [Corpus do candidato corrigido](/rd-16/corpus-hibrido-489b0a9.json) · [Rodada anterior](/rd-16/corpus-hibrido.json)

O Chromium enviou 30 buscas sequenciais entre 13:46:02 e 13:46:36 BRT. Foram 21 respostas com versões, cinco vazias e quatro esclarecimentos, sem falhas ou timeouts. O **p95 foi de 635 ms**, a 29ª duração em ordem crescente, abaixo do alvo de 3 s. O máximo foi 819 ms. A série original de 686 ms permanece registrada para comparação. [RNF-01](./requisitos.md#rnf-01)

Os logs confirmaram quatro chamadas à Groq por ID de requisição. As regras locais resolveram as outras 26 buscas, conforme a execução no mesmo SHA e a ausência de eventos do provedor para esses IDs.

| Pedido | Cliente (ms) | Interpretação no servidor (ms) | HTTP da Groq |
| --- | ---: | ---: | ---: |
| EXT-02 | 819 | 727 | 200 |
| EXT-04 | 574 | 410 | 200 |
| EXT-06 | 634 | 428 | 200 |
| EXT-08 | 635 | 469 | 200 |

As três medições adicionais retornaram HTTP 200 com a revisão `rd-14-preview-2` e ficaram fora do cálculo do p95.

| Observação | Pedido | Rota | Cliente (ms) |
| --- | --- | --- | ---: |
| Primeira busca após 300.100 ms de ociosidade | RD10-02 | Regras | 822 |
| Par simultâneo, início às 13:51:38.447 BRT | RD10-02 | Regras | 200 |
| Par simultâneo, início às 13:51:38.448 BRT | EXT-04 | Groq | 609 |

O reenvio de EXT-04 pela interface confirmou HTTP 200 da Groq em 460 ms no servidor. O formulário manual preservou o câmbio automático, a ordem das prioridades, a revisão, os três IDs ordenados e os preços. Após um HTTP 503 simulado no navegador com atraso de 4 s, a interface ofereceu a busca manual em **4.407 ms** e recuperou as mesmas versões e preços. O ensaio de atraso no transporte do servidor foi local.

Os oito casos manuais da RD-11 confirmaram revisão, IDs, ordem, cobertura e preços da curadoria na Preview. O teto de 12.119.000 centavos incluiu o Onix Plus Turbo AT e o de 12.118.999 centavos retornou vazio. [Tempos, rotas e consultas por caso](/rd-16/preview-489b0a9.json) · [Matriz da RD-11](./ampliacao-rd-11.md#busca-manual-e-casos-para-comparacao)

A repetição local passou na instalação congelada, lint, tipos, build da documentação, build da aplicação em contêiner Node 24, 72 testes Node e 18 cenários Playwright com PostgreSQL 17 descartável. O mock confirmou 20/20 consultas manuais e sinalizou 19 pedidos fora do repertório. Os dois conjuntos de alternativas passaram em 6/6 cada. Os ensaios físicos no iPhone seguem na RD-19.

### Timeout do servidor na Preview e classificação das falhas {#timeout-preview-rd-16}

Em 24/12/2026, às 18:57 BRT, o ensaio usou um deploy de Preview do SHA `0af5993` em `gru1`. O comando de build desse deploy substituiu o transporte da Groq apenas para o pedido sintético `RD16delay` por uma espera de 6 s que respeita o sinal de cancelamento. O navegador enviou o pedido ao backend sem interceptar a resposta. O teste preservou os prazos de 4 s do adaptador e 4,5 s da rota. [Deploy do ensaio](https://vercel.com/gabrieldacruzteixeiraojo-6507/recomendrive/2Qqgo6pTGMeGjjYajTPMxFrpfCYi) · [Contrato de busca](./contrato-busca.md#saida-estruturada-da-groq-na-rd-08)

O evento `groq.interpretation` registrou `ai_unavailable` em **4.002 ms**, sem resposta do provedor. O Chromium leu o HTTP 503 em **4.233 ms** e exibiu a opção manual em **4.247 ms** desde o envio. O cliente recebeu a resposta completa antes do limite de 5 s. A correlação usou o ID da requisição. Os tempos do cliente e do servidor vêm de relógios independentes. [RNF-01](./requisitos.md#rnf-01)

Antes e depois do timeout, o formulário manual consultou o teto de R$ 130 mil na revisão `rd-14-preview-2`. A recuperação levou 161 ms e devolveu os mesmos IDs e preços na ordem Mobi Like, Argo Drive e HB20 Comfort. O ensaio ficou fora da série de 30 buscas.

O avaliador passou a separar a falha operacional do catálogo da divergência de uma resposta válida. O teste de regressão confirmou que `catalog_unavailable` deixa `manual.result` nulo e que uma revisão diferente recebe `divergente`. A execução de `pnpm --silent pilot:evaluate rules` confirmou 24/24 interpretações, 30/30 obrigatórios preservados, 20/20 consultas conformes e 0/23 versões inelegíveis. [Campos do relatório](./api-recomendacoes.md#validacao-rd-16)

### Conferência das evidências da RD-16

O código da aplicação em `src/` tem a mesma árvore Git nos commits `489b0a9` (série de latência), `0af5993` (ensaio de timeout) e `29c7a9d` (CI com a correção do relatório). A comparação também confirmou igualdade de `package.json`, `pnpm-lock.yaml`, `vercel.json`, `tsconfig.json` e `postcss.config.mjs`. A Preview de timeout acrescentou a espera controlada no transporte durante o build. [CI com Playwright](https://github.com/gabrielcrzojo/RecomenDrive/actions/runs/51674288519)

Nas duas séries publicadas, o coletor aguardou 1 s após a 30ª resposta antes de cronometrar os cinco minutos de ociosidade. Na série corrigida, os 300.100 ms registrados correspondem a cerca de 301 s desde a última resposta. O coletor agora aplica a pausa de 1 s apenas entre buscas da série. O p95 continua baseado nos 30 tempos do cliente. Os relógios do Chromium e da Vercel apresentaram diferenças nas marcas de horário, por isso a correlação usou o ID da requisição. [Série corrigida](/rd-16/preview-489b0a9.json)

## 25/12/2026 · Matriz da RD-17 {#matriz-rd-17}

**Amostra de usuários em 25/12/2026** — zero participantes. O mantenedor ainda precisa organizar as sessões. Nenhuma tarefa foi observada com pessoas. A revisão técnica cobriu as três tarefas localmente e na Preview. [Issue #36](https://github.com/gabrielcrzojo/RecomenDrive/issues/36) · [Casos da RD-11](./ampliacao-rd-11.md#busca-manual-e-casos-para-comparacao) · [Teclado na RD-15](#revisao-movel-rd-15)

### Revisão técnica

O Codex executou o Playwright em Fedora 43, Chromium 160.0.8195.19 headless, viewport de 320 × 740 px. A busca manual, as fichas e a comparação usaram teclado. O cenário do showroom usou cliques para preparar a busca e simular falhas, depois teclado para abrir o GS, girar, voltar à imagem e consultar o GL.

A base foi o SHA `0fd255c0857628042d95cd7d08dfe9f387555994` do merge da RD-16. O reteste incluiu a alteração em `src/app/globals.css` da branch `fix/rd-17-testes-usuarios`. O PostgreSQL 17.12 descartável serviu `rd-11-br-1`. O navegador interceptou a fonte de preço e a mídia do GS. Os hashes do pôster e do GLB r04 locais coincidiram com o manifesto. [CI da base](https://github.com/gabrielcrzojo/RecomenDrive/actions/runs/51823340384) · [Manifesto](./manifesto-dolphin-mini-gs.md#aceite)

| Tarefa e passos | Esperado | Observado no reteste local | Evidência |
| --- | --- | --- | --- |
| Preço · buscar sedã automático até R$ 121.190,00, abrir a ficha e a fonte, reduzir o teto em R$ 0,01 e restaurar | Identificar o Onix Plus Turbo AT, reconhecer o vazio e recuperar a mesma versão | O preço e o link da ficha coincidiram com o cartão. A referência apontou para a tabela nacional, p. 10, linha 5A69HT R8B. A R$ 121.189,99 a tela orientou a ajustar os filtros. O teto original recuperou o Onix com a mesma fonte. O foco voltou ao link e depois ao botão da ficha. | [Ficha](/rd-17/ficha-320.png) |
| Comparação · buscar hatch manual com cinco lugares até R$ 100.000,00, comparar Mobi e Argo, incluir HB20 e retirar Argo | Identificar valores e ausências por versão e preservar as duas restantes | A comparação passou de duas para três versões e voltou a duas. Mobi e Argo exibiram 400 kg de carga útil. O HB20 exibiu “Indisponível”. Após a remoção, o painel manteve Mobi e HB20 com suas fontes. O foco voltou a **Fechar** e depois a **Comparar**. | [Duas versões](/rd-17/hatches-2-320.png) · [Três versões](/rd-17/comparacao-3-320.png) · [Carga útil](/rd-17/carga-util-depois.png) |
| Showroom · buscar elétricos a bateria automáticos até R$ 120.000,00, abrir GS, acionar **Ver em 3D**, girar, voltar e abrir GL | Preservar imagem, créditos, navegação e acesso ao GL | O GLB só foi solicitado após a ativação. Tab levou ao modelo com foco visível e a seta esquerda mudou o ângulo. **Voltar à imagem** restaurou o pôster, os créditos e o foco em **Ver em 3D**. Escape devolveu o foco ao cartão. A ficha GL abriu sem botão 3D. | [Pôster e créditos](/rd-17/rd14-poster-320.png) · [Inicial](/rd-17/rd14-modelo-320.png) · [Giro](/rd-17/rd14-modelo-girado-320.png) · [Rede local](/rd-17/rd14-rede-local.json) |

**Acabamento na comparação.** Em 320 px, a linha de carga útil do Mobi e do Argo juntava a unidade ao link em “400 kgFonte”. A leitura ficava mais difícil, mas era possível identificar cada versão e abrir sua fonte. A correção coloca o valor em uma linha própria. O Codex repetiu a comparação com o build limpo e confirmou a separação na captura e no Playwright. Nenhum bloqueio apareceu na revisão técnica local. [Antes](/rd-17/carga-util-antes.png) · [Depois](/rd-17/carga-util-depois.png)

A instalação congelada, o lint, os tipos, o build da aplicação em contêiner Node 24, os 74 testes Node e os 18 cenários Playwright passaram. O mock confirmou 20/20 consultas manuais e as regras locais confirmaram 6/6 casos em cada conjunto de alternativas. Para repetir as capturas, use `RD12_EVIDENCE_DIR` e as [variáveis de mídia da RD-14](./producao-3d.md#showroom-na-preview).

### Reteste na Preview {#reteste-preview-rd-17}

Em 25/12/2026, o Codex repetiu o roteiro por teclado no navegador integrado do ChatGPT a 320 × 740 px. O primeiro deploy respondeu ao health, mas a busca pelo Onix retornou vazio em `rd-04-amostra-br-2`. A revisão antiga impedia testar o sedã. A configuração da branch da RD-17 passou a usar a conexão de leitura do catálogo ampliado e a origem pública do Blob do showroom, ambas restritas à Preview. O novo deploy do mesmo SHA `906541cbef9124e262005a2087ced2f28918797f` serviu `rd-14-preview-2`. [Primeiro deploy](https://recomendrive-owtcrebg8-gabrieldacruzteixeiraojo-6507.vercel.app) · [Preview corrigida](https://recomendrive-hye3myv2o-gabrieldacruzteixeiraojo-6507.vercel.app) · [PR #41](https://github.com/gabrielcrzojo/RecomenDrive/pull/41) · [CI do candidato](https://github.com/gabrielcrzojo/RecomenDrive/actions/runs/51824805218)

| Tarefa | Reteste técnico na Preview | Resultado |
| --- | --- | --- |
| Preço e ficha | O Onix Plus Turbo AT apareceu por R$ 121.190,00. O link da ficha abriu o PDF da Chevrolet. O foco voltou à fonte e depois ao botão da ficha. Com R$ 121.189,99, a busca orientou a ajustar os filtros. Restaurar o teto recuperou o Onix. | Passou |
| Comparação | Mobi, Argo e HB20 apareceram por R$ 79.060,00, R$ 92.990,00 e R$ 96.140,00. A comparação passou de dois a três e voltou a dois após retirar o Argo. Os 400 kg ficaram separados da fonte nas duas versões Fiat. O HB20 exibiu “Indisponível”. O foco voltou a **Fechar** e depois a **Comparar**. | Passou |
| Showroom | O GS abriu em 3D. A seta esquerda mudou a vista frontal para lateral com foco visível. **Voltar à imagem** restaurou o pôster de 1000 × 620 px, os créditos de tonielpro520, a licença CC BY 4.0 e o foco em **Ver em 3D**. A ficha GL abriu sem controle 3D e devolveu o foco ao cartão. | Passou |

O reteste confirmou a correção visual do PR #41 e a recuperação dos três fluxos. Nenhum bloqueio permaneceu na Preview corrigida. As capturas da matriz anterior documentam o ensaio local. [Registro do reteste no PR](https://github.com/gabrielcrzojo/RecomenDrive/pull/41)

### Sessões e entrega à RD-19

O mantenedor deve convidar duas ou três pessoas quando disponíveis e usar a mesma [Preview autorizada](https://recomendrive-hye3myv2o-gabrieldacruzteixeiraojo-6507.vercel.app) e as mesmas tarefas para todas. Identifique cada sessão por P01, P02 ou P03. Registre data, SHA, revisão, dispositivo, navegador e método de entrada. Peça uma tentativa antes de oferecer ajuda e anote por tarefa se a pessoa concluiu sem ajuda, com ajuda ou falhou.

Para cada problema, registre passos, esperado, observado, impacto, gravidade e próximo passo. Um bloqueio impede concluir a tarefa, identificar a versão ou o preço ou continuar pelo teclado ou pela alternativa ao 3D. Um desvio importante com conclusão é relevante. Uma dificuldade de leitura com tarefa compreensível é acabamento. Vincule a correção ao PR e repita a tarefa na Preview corrigida. Identifique quem fez o reteste técnico se a pessoa não puder voltar.

O mantenedor deve entregar à RD-19 o SHA final, a matriz com os resultados reais, as pendências e a decisão por fluxo. Um bloqueio reproduzível impede o aceite do fluxo afetado. A RD-19 também mantém o reteste físico de rede e recuperação da RD-15.

### Busca textual após o relato do mantenedor {#busca-textual-rd-17}

Em 25/12/2026, o mantenedor informou que a busca manual funcionou e que a tentativa de encontrar “Volkswagen Polo” pelo nome falhou. O relato do mantenedor complementa a [matriz da RD-17](#matriz-rd-17). A amostra de sessões observadas continua em zero. O mantenedor ainda precisa organizar os convites. Os resultados abaixo são de revisão técnica, sem atribuição de sessões P01 a P03.

Na Preview `d1b7647`, revisão `rd-14-preview-2`, a reprodução técnica confirmou T-Cross e Tera para SUV automático até R$ 130 mil, os dois Dolphin Mini para elétrico a bateria automático até R$ 120 mil e a prioridade de eficiência urbana para “Quero um carro econômico para usar na cidade”. Os pedidos de conforto para a família e de carro esportivo e potente geraram filtros vazios e devolveram Mobi, Argo e HB20.

| Tarefa | Impacto e gravidade | Decisão e reteste local |
| --- | --- | --- |
| Buscar Volkswagen Polo | Bloqueio da busca nominal. O modelo publicado ficava fora da consulta por nome. | Resolver marca, modelo e acabamento na revisão publicada. O Polo Track apareceu por R$ 96.690,00. Com teto de R$ 90 mil, a busca deu vazio. |
| Descrever conforto ou esportividade | Problema relevante. A lista genérica sugeria que os critérios haviam sido atendidos. | Pedir esclarecimento e abrir os filtros. Ambos os pedidos ficaram sem cartões. |
| Informar viagem com crianças | Problema relevante. O contexto sem critério podia gerar uma lista genérica. | Pedir esclarecimento. Com ISOFIX explícito, aplicar apenas esse requisito. |

O mantenedor pediu regras locais para nomes e critérios verificáveis. O formulário permite revisar o nome e o orçamento. O Codex repetiu o fluxo em Chromium a 320 px com a revisão `rd-11-br-1`, PostgreSQL 17.12 e a busca textual habilitada sem chave da Groq. A suíte de integração confirmou o limite por cliente, a consulta nominal com a cota externa cheia e a recuperação manual. [Contrato da correção](./contrato-busca.md#nomes-rd-17) · [Política da RD-18](./operacao-demo.md)

A [rodada histórica da RD-16](#validacao-corrigida-rd-16) registrou 24/24 interpretações com os rótulos originais. Ao repetir `pnpm pilot:evaluate rules` na correção, o resultado foi 23/24. A única divergência foi RD10-02, “Viajo com crianças”. O rótulo original previa filtros vazios. A avaliação separada `pnpm pilot:evaluate rules rd17` usa a nova expectativa de esclarecimento e confirmou 24/24 interpretações, 30/30 obrigatórios, 19/19 consultas manuais e zero violações em 20 versões. O corpus e as evidências anteriores permanecem históricos.

Na revisão do [PR #43](https://github.com/gabrielcrzojo/RecomenDrive/pull/43), o mantenedor pediu que a tela explique o vazio do Polo. A busca com teto de R$ 90 mil mostra o menor preço de tabela que atende aos demais filtros, R$ 96.690,00, e sua fonte. **Editar orçamento** devolve o foco ao teto e preserva o modelo. Se o câmbio automático também for obrigatório, a versão manual fica fora e a resposta orienta a revisar os filtros. A integração verificou o preço e a fonte durante uma publicação concorrente e manteve a distinção entre preço, nome ausente e cobertura insuficiente. [Contrato do vazio](./contrato-busca.md#nomes-rd-17)

O mantenedor deve repetir a busca nominal, o teto de R$ 90 mil e os pedidos sem critério na Preview do PR de correção. O aceite e a entrega do SHA final à RD-19 dependem desse reteste e da decisão por fluxo.

## 25/12/2026 · Preparação da RD-19 {#rd-19}

**Decisão de Gabriel e do Codex para a [issue #38](https://github.com/gabrielcrzojo/RecomenDrive/issues/38)** — promoção pendente. A base `21cae4b18a10eb9219c3eff7f6ab815a151f4e51` integra o PR #43. O PR da RD-19 identifica o SHA do candidato, a CI e o deploy de Preview. O mantenedor precisa confirmar os responsáveis pela Vercel e pelo Neon, o acesso e a janela de Production. A Vercel já registrava o deploy de `main` `dpl_ECeMj5sgJtHuT94bukMRnqfYWtTE` como Production, com o alias de branch. Antes de qualquer operação, confira o alias público e o deploy efetivamente ativo. [CI da base](https://github.com/gabrielcrzojo/RecomenDrive/actions/runs/51867760058) · [Preview anterior da RD-17](https://recomendrive-1saiar1cu-gabrieldacruzteixeiraojo-6507.vercel.app)

A RD-16 registrou 24/24 no corpus histórico. A RD-17 ajustou o rótulo de RD10-02 e encerrou com **zero participantes**. O reteste técnico do PR #43 cobriu nome, orçamento e esclarecimento. A RD-18 registrou p95 de 1.273 ms e quatro chamadas reais na série de 30 buscas. Os resultados pertencem aos commits daqueles ensaios. [RD-16](#validacao-corrigida-rd-16) · [RD-17](#matriz-rd-17) · [PR #43](https://github.com/gabrielcrzojo/RecomenDrive/pull/43) · [RD-18](./operacao-demo.md)

### Ensaio local de recuperação

Em 25/12/2026, o Codex usou dois builds Next.js em loopback, PostgreSQL 17.12 descartável e IA desligada. O ensaio alternou a base e o candidato com `VERCEL_ENV=preview` no processo local. As exportações de manutenção ficaram em diretório privado com permissão 0700. Os prefixos SHA-256 abaixo identificam os arquivos desta execução.

| Cenário | Esperado | Observado | Estado e evidência |
| --- | --- | --- | --- |
| Migração e lote | Aplicar 0000 e 0001, conferir ponteiro antes de publicar | Banco vazio, carga RD-04 e RD-11. Exportações atual e de referência `rd-11-br-1` idênticas, hash `0ad4013c9d87`. Dry-run válido antes de cada publicação. | Passou · [Comandos](./catalogo.md#recuperacao) |
| Avanço e retorno do app | Mesma revisão, preços e mídia nos dois builds | O candidato e a base responderam em `rd-19-local-1`, hash `e63480e9c951`. Health 200, vazio com teto de um centavo, duas versões elétricas e três hatches. Fichas e comparações preservaram ordem e preço. Só o GS apresentou o GLB. | Passou · [Casos](./ampliacao-rd-11.md#busca-manual-e-casos-para-comparacao) |
| Correção de mídia | Publicar nova revisão, manter histórico e pôster | Após exportar a atual e a referência RD-11, a revisão filha `rd-19-local-2`, hash `e8f0abbdf194`, desativou o vínculo GLB. O GS preservou pôster e créditos. Reaplicar o lote da primeira revisão retornou `unchanged` e manteve a segunda publicada. A primeira continuou exportável. | Passou · [Retirada](./producao-3d.md#retirar-a-midia) |
| Reavanço | Restaurar dados e repetir health, buscas e fichas | Exportadas a segunda e a primeira revisões, o lote aprovado gerou `rd-19-local-3`, hash `f5ce503ed73d`. Modelos, versões, fontes, evidências e mídia iguais à primeira. A base e o candidato passaram novamente. 12 modelos, 16 versões ativas, cinco perfis e 16 preços nacionais verificados com data e fonte. | Passou · [Contrato](./catalogo.md) |
| Objetos e navegador | Conferir os arquivos aprovados e carregar sob demanda | `showroom:stage --verify-only` confirmou HTTP 200, CORS público, MIME, tamanho e hash dos dois objetos com a origem da Preview anterior. Chromium 320 × 740 com mídia interceptada e bytes reais mostrou zero GLB antecipado e recuperação. | Passou · [Manifesto](./manifesto-dolphin-mini-gs.md#aceite) · [Rede local](/rd-19/rede-local.json) |

### Pendências de promoção

Estado em 26/12/2026. Repita os cenários afetados após mudar SHA, revisão, mídia ou configuração. Registre a URL, o ID do deploy, o SHA, a revisão e os resultados por cenário no diário.

| Ambiente e operador | Esperado e condição de reteste | Observado | Estado |
| --- | --- | --- | --- |
| Preview · mantenedor e Codex | Confirmar no Neon o endpoint de leitura e a conexão direta da branch isolada, distintos de Production. Conferir a configuração efetiva da branch RD-19, a CI, o deploy anterior e a revisão. | A conexão da RD-19 foi configurada em 26/12. O PR registra a revisão e os deploys. | Conferido · [PR #44](https://github.com/gabrielcrzojo/RecomenDrive/pull/44) |
| Preview · Codex | Exportar atual e referência, conferir migrações, dry-run, correção e reavanço. Alternar os deploys de Preview e repetir health, busca e ficha. Preservar objetos históricos. | Dados e mídia recuperados. A alternância entre URLs imutáveis confirmou a mesma publicação em ambos os builds. | Passou em `4da0d01` · [Recuperação](./catalogo.md#recuperacao) |
| Preview · mantenedor e Codex | Confirmar cotas e janela exclusiva. Correlacionar a busca textual com HTTP 200 de `openai/gpt-oss-20b` e conferir equivalência manual. | A variante de EXT-06 chamou a Groq após a correção da admissão. | Passou em `4da0d01` · [PR #44](https://github.com/gabrielcrzojo/RecomenDrive/pull/44) |
| Safari no iPhone · Gabriel | Na Preview candidata, capturar rede desde antes da recarga com cache frio. Registrar zero GLB até o toque, GET 200, MIME, 1.167.412 bytes, origem do hash, rotação, créditos e retorno. Bloquear apenas a URL do GLB, registrar a falha, pôster, créditos e fonte do preço. Desbloquear e registrar nova transferência e renderização. | O reteste após a política de conteúdo confirmou zero GLB antes do toque e recuperação após o bloqueio. | Passou em `353d543` · [Rede sanitizada](/rd-19/iphone-safari-csp.json) |
| Production · mantenedor | Após as duas evidências físicas, confirmar acesso e janela. Exportar e validar a revisão ou demonstrar ausência de publicação e forma de retorno. Conferir isolamento, migrações ensaiadas, objetos, política e dry-run. Validar a exportação publicada antes da promoção. | A janela inicial foi autorizada às 04h02. A Vercel confirmou a variável sensível da Groq. A retomada aguarda confirmação da janela e da chave pelo mantenedor. | Pendente · [Política](./operacao-demo.md#observacao-e-recuperacao) |
| URL pública · mantenedor e Codex | Em sessão anônima após promoção, conferir health, a variante de EXT-06 com chamada real, manual equivalente, edição, vazio e correção, fontes e motivos, ficha, comparações de duas e três versões, GL sem 3D e GS com transferência sob demanda, rotação, créditos e retorno. | Aguardando promoção. | Pendente · [Smoke](./producao-3d.md#showroom-na-preview) |

Se a preparação falhar, interrompa a promoção e confira o ponteiro e o deploy ativo. Após falha no smoke, registre a causa, recupere o app, os dados ou a mídia conforme o ensaio e repita a matriz. Sem Groq real na URL pública, registre demo parcial e mantenha o aceite do MVP em aberto.

### 26/12/2026 · Recuperação e admissão na Preview

O Codex confirmou as migrações 0000 e 0001 e a separação de Production na branch Neon `rd-18-limits-preview`. No [deploy de ensaio](https://recomendrive-6pcx3c9gr-gabrieldacruzteixeiraojo-6507.vercel.app), o health, a busca manual e as fichas GL e GS responderam HTTP 200. A retirada do GLB em `rd-19-retirada-1` preservou o pôster e os créditos. O reavanço em `rd-19-preview-1` restaurou os mesmos 12 modelos, 16 versões, fontes, evidências e mídia de `rd-14-preview-2`. O PR registra os hashes das exportações e o resultado dos dry-runs. [Evidências da Preview](https://github.com/gabrielcrzojo/RecomenDrive/pull/44)

Às 03h04 BRT, Gabriel enviou EXT-04 pelo iPhone no [deploy com IA](https://recomendrive-7djm98tz4-gabrieldacruzteixeiraojo-6507.vercel.app). A admissão por cliente registrou `ai_unavailable` em 751 ms. O Neon registrou uma admissão no minuto da tentativa e manteve seis reservas globais. A consulta terminou depois do prazo da aplicação, antes da chamada à Groq. O papel de leitura tinha acesso à função e a política permaneceu em `(2, 1, 10)`.

O ajuste separa a aquisição da conexão do prazo da consulta. O teste de regressão atrasa o handshake em 900 ms e exige uma resposta por regras locais sem reserva global. O reteste na Preview deve confirmar admissão, chamada real e equivalência manual antes da captura física. [Prazos e política](./operacao-demo.md)

### 26/12/2026 · Smoke e evidências físicas

O [candidato da captura](https://recomendrive-hwolzremj-gabrieldacruzteixeiraojo-6507.vercel.app) usou o SHA `4da0d01c3557c62a1154ceb95760bc1cd2063f80`, deploy `dpl_4SDFR8KF4hNhHac9C6dnxC118EQH`, revisão `rd-19-preview-1`. A [CI](https://github.com/gabrielcrzojo/RecomenDrive/actions/runs/51907272181) passou. Gabriel confirmou a janela e as cotas. O Codex registrou o smoke no navegador autenticado e acompanhou a captura pelo inspetor do Mac. [Registro do PR](https://github.com/gabrielcrzojo/RecomenDrive/pull/44)

| Cenário | Esperado | Observado | Estado |
| --- | --- | --- | --- |
| Texto e manual | Uma chamada comprovada, mesmos filtros e preços | Às 03h23 BRT, “Meu limite total é de noventa e oito mil reais.” gerou teto de R$ 98.000. A Groq respondeu HTTP 200 em 496 ms com `openai/gpt-oss-20b`. O Neon registrou uma reserva. Ambos os modos devolveram Mobi Like, Argo Drive e HB20 Comfort nessa ordem. | Passou |
| Retorno e reavanço | Mesmo catálogo no app anterior e no candidato | Entre 03h25 e 03h27, o Codex abriu a [RD-18](https://recomendrive-lyd719uc3-gabrieldacruzteixeiraojo-6507.vercel.app) e depois a RD-19. Health OK, GL por R$ 118.990 e GS por R$ 119.990, fontes BYD, pôster e 3D apenas no GS. A alternância usou URLs imutáveis. | Passou |
| Safari com cache frio | Zero GLB até o toque, transferência aprovada e retorno ao pôster | Às 03h51, Gabriel e o Codex iniciaram a captura com caches desativados. A ficha GS mostrou zero GLB entre 22 recursos. O toque iniciou o GET 200 com MIME `model/gltf-binary`, corpo de 1.167.412 bytes e hash do manifesto. Gabriel girou o veículo e voltou ao pôster. | Passou · [Rede sanitizada](/rd-19/iphone-safari.json) |
| Bloqueio e recuperação | Preservar pôster, créditos e fonte. Desbloquear e renderizar novamente. | A aba Rede registrou o bloqueio da URL exata com zero bytes. A ficha manteve o pôster, os créditos e a fonte do preço. Depois de desativar a regra, a nova tentativa transferiu o mesmo GLB e Gabriel voltou a girar o modelo. O HAR registra os GET bem-sucedidos. | Passou · [Rede sanitizada](/rd-19/iphone-safari.json) |

O aparelho foi um iPhone 13 Pro Max com iOS 27.2.1 confirmado pelo Mac, Safari Version/27.2 e largura do corpo de 428 px CSS. O SHA-256 foi calculado sobre os corpos recuperados das respostas. A substituição e a desativação do cache foram removidas após o ensaio. [Pendência da RD-15](#reteste-e-evidencias-pendentes)

### Revisão de segurança antes da promoção

Gabriel autorizou a janela de Production às 04h02 BRT e solicitou a revisão de segurança antes da publicação. A Vercel confirmou o projeto RecomenDrive no plano Hobby. O Neon confirmou o banco `neondb` da branch `production`, distinto da Preview. A consulta de manutenção em modo somente leitura encontrou zero tabelas públicas, sem ponteiro, migrações ou política de admissão. O domínio `recomendrive.vercel.app` respondeu HTTP 404 antes da publicação. A preparação é inaugural.

O Codex revisou os limites de entrada, a validação Zod, as consultas parametrizadas, a admissão concorrente e a separação de credenciais. A API expõe o catálogo público. O intérprete devolve filtros validados e o servidor executa a consulta. Os links de fontes são externos e a mídia do GS exige origem, caminho e hash do manifesto. A política de conteúdo limita conexões ao próprio site, ao Blob autorizado, aos objetos locais e ao Draco. O Next.js estático ainda usa scripts e estilos inline. O controle de cliente depende do IP fornecido pela Vercel. Os limites globais protegem a cota de IA e a busca manual continua pública.

A auditoria inicial encontrou alertas de Vite e esbuild nas ferramentas de desenvolvimento. As versões fixadas eliminaram os alertas do lockfile. A política de conteúdo alterou o carregamento de recursos. O reteste físico foi concluído no novo SHA. A promoção aguarda a confirmação da janela, a preparação e o smoke de Production. [Roteiro de captura](#capturar-rede-no-iphone)

### 26/12/2026 · Reteste físico após a política de conteúdo

Gabriel operou o Safari no iPhone 13 Pro Max, com iOS 27.2.1, Safari 27.2 e largura do corpo de 428 px CSS. O Codex acompanhou a aba Rede no Mac. O [deploy candidato](https://recomendrive-2z1oalpsg-gabrieldacruzteixeiraojo-6507.vercel.app) `dpl_7m3L5cjXZnjMmshF5nAgdAaYG3FB` usou o SHA `353d54330bc9eafffd50245c071d89dabc4d1f30`, revisão `rd-19-preview-1`. O [registro anterior](/rd-19/iphone-safari.json) documenta o ensaio antes da mudança de segurança.

| Etapa | Esperado | Observado | Estado |
| --- | --- | --- | --- |
| Cache frio | Zero GLB antes de **Ver em 3D** | Com caches desativados, a captura começou antes de recarregar a página. A busca manual por elétrico a bateria, automático, até R$ 120.000 levou à ficha GS. O filtro de rede mostrou zero GLB antes do toque. Às 12h58 BRT, o GET retornou HTTP 200, MIME `model/gltf-binary` e 1.167.412 bytes descomprimidos. Gabriel girou o modelo e voltou ao pôster. | Passou |
| Bloqueio | Falha restrita à URL do GLB, com ficha acessível | A aba Rede mostrou uma linha vermelha de 26 ms, zero bytes e ausência de resposta HTTP. A ficha manteve a mensagem de erro, o pôster, a atribuição a tonielpro520, a licença CC BY 4.0, R$ 119.990 e a fonte BYD. | Passou |
| Recuperação | Nova transferência e modelo renderizado | Após desativar a substituição local, Gabriel tocou em **Tentar novamente**. Às 13h01 BRT, o novo GET retornou HTTP 200, o mesmo MIME e tamanho. O modelo carregou e respondeu à rotação por toque. A regra foi removida e o cache voltou ao padrão. | Passou |

Os dois corpos recuperados em base64 coincidiram com o SHA-256 do manifesto. O HAR de recuperação contém os dois GETs bem-sucedidos. A falha foi observada na aba Rede. O [registro sanitizado](/rd-19/iphone-safari-csp.json) inclui os hashes dos arquivos privados, os horários, tamanhos e durações. [Manifesto](./manifesto-dolphin-mini-gs.md#aceite) · [Reteste da RD-15](#reteste-e-evidencias-pendentes)

A [CI do candidato](https://github.com/gabrielcrzojo/RecomenDrive/actions/runs/51913831629) passou. Os registros posteriores documentam a validação desse SHA. O [PR #44](https://github.com/gabrielcrzojo/RecomenDrive/pull/44) reúne o ensaio inaugural, a sequência de publicação e o plano de retorno.

Às 13h03 BRT, Gabriel confirmou o uso temporário da mesma chave Groq em Preview e Production. A Vercel confirmou o cadastro sensível de `GROQ_API_KEY` em Production. Antes da promoção, confirme uma janela exclusiva sem chamadas concorrentes. A proposta é desligar a IA nos próximos deploys de Preview da RD-19. Os deploys imutáveis anteriores conservam suas variáveis e o acesso à chave. [Cotas e margem](./operacao-demo.md#cotas-e-margem)

### 26/12/2026 · Publicação e validação em Production

Gabriel autorizou a janela às 13h04 BRT. O Codex confirmou o plano Hobby da Vercel e Free do Neon, com endpoints distintos em Preview e Production. O banco `neondb` de Production estava vazio, sem tabelas públicas, ponteiro ou migrações. O domínio retornava HTTP 404. A recuperação do estado inaugural prevê interromper a publicação do domínio e conservar dados e objetos. A IA foi desligada para futuros deploys da branch RD-19. Os deploys anteriores conservam as variáveis recebidas na criação.

A [demo pública](https://recomendrive.vercel.app) foi promovida após o reteste físico, com deploy `dpl_BiKfrQ1zfxMQnPAgyxbjCLFaVr7p` e revisão `rd-19-production-1`. O pacote veio do arquivo Git do SHA `353d54330bc9eafffd50245c071d89dabc4d1f30`. Os 182 arquivos recebidos pela Vercel coincidiram com os arquivos do commit. O `.gitignore` ficou fora do envio. O commit `f1ba3b8` acrescentou somente documentação e evidência física. [CI do código](https://github.com/gabrielcrzojo/RecomenDrive/actions/runs/51913831629) · [CI da evidência](https://github.com/gabrielcrzojo/RecomenDrive/actions/runs/51972570913)

| Cenário | Esperado | Observado | Estado |
| --- | --- | --- | --- |
| Banco inaugural | Migrações compatíveis, dry-run e exportações | O Codex aplicou 0000 e 0001 em PostgreSQL 18.7 e conferiu os hashes. Os dry-runs e os ponteiros passaram na sequência RD-04, RD-11 e mídia. A exportação final teve SHA-256 `e2fb17145a22fbdfd46e4ba8b6610ae017969a17c6affd03f7a699aa1c5ccc85`. | Passou |
| Catálogo e política | Piso, cobertura, preços e acesso mínimo | 12 modelos e 16 versões ativas com identidade, preço nacional verificado, data e fonte. Os cinco perfis e os registros coincidiram com a Preview. O papel de leitura executou a admissão com política `(2, 1, 20)` e sem alteração de catálogo ou política. | Passou |
| Health | HTTP 200 anônimo | A consulta direta recebeu HTTP 429 da camada de proteção. O Chromium anônimo abriu a página e `/api/health` com HTTP 200 e `{"status":"ok"}`. | Passou no navegador |
| Busca e comparação | Duas e três versões, ficha, fontes e correção | Em Chromium anônimo, o Codex comparou GL e GS com teto de R$ 120.000. A redução para R$ 1 produziu vazio. A edição para R$ 98.000 sem os filtros de propulsão e câmbio recuperou Mobi Like, Argo Drive e HB20 Comfort, comparados na mesma revisão. | Passou |
| Showroom | GL sem 3D, GS sob demanda e retorno à imagem | O GL exibiu a fonte e ficou sem controle 3D. A ficha GS teve zero GLB antes do clique e uma transferência após a ação. O modelo girou pelo teclado, preservou créditos e voltou ao pôster. O verificador confirmou os hashes, MIME, CORS e tamanhos dos objetos. | Passou |
| Texto com Groq | Teto de R$ 98.000 e resultados equivalentes ao manual | Às 13h13 BRT, o modelo `openai/gpt-oss-20b` respondeu HTTP 200 em 494 ms. A aplicação recebeu o teto correto com pedido de esclarecimento, sem cartões. A busca manual retornou Mobi Like por R$ 79.060, Argo Drive por R$ 92.990 e HB20 Comfort por R$ 96.140. | Equivalência pendente |

**Decisão de 26/12/2026** — demo parcial. O Neon confirmou uma reserva global às 16:13:11.260 UTC. O provedor informou 99 chamadas no dia e 6.476 tokens no minuto. O Codex encerrou a rodada após a única chamada autorizada. A equivalência textual requer nova janela exclusiva e nova autorização. O [PR #44](https://github.com/gabrielcrzojo/RecomenDrive/pull/44) segue em rascunho e a [issue #38](https://github.com/gabrielcrzojo/RecomenDrive/issues/38) permanece aberta.

### 26/12/2026 · Equivalência textual na URL pública

Gabriel autorizou até três chamadas adicionais às 14h35 BRT, com as demais origens pausadas. A política registrou zero reservas nos 61 segundos anteriores em Preview e Production. O Codex confirmou em transporte simulado que o pedido “Meu orçamento total para a compra é de R$ 98.000,00.” chega à Groq após as regras locais e a resolução de nomes. Os pedidos vagos sobre viagem com crianças, conforto e esportividade continuaram pedindo esclarecimento sem cartões.

Na [demo pública](https://recomendrive.vercel.app), o Codex enviou a primeira e única chamada adicional pelo Chromium anônimo às 14h37 BRT. A admissão do cliente levou 137 ms e a global, 7 ms. O Neon confirmou a segunda reserva de Production às 17:37:03.155 UTC. O evento `groq.interpretation` registrou `interpreted`, HTTP 200 em 527 ms, modelo `openai/gpt-oss-20b`, fingerprint `fp_9b8528b477` e saldo de 99 chamadas no dia e 6.545 tokens no minuto.

| Cenário | Esperado | Observado | Estado |
| --- | --- | --- | --- |
| Busca por descrição | Teto de R$ 98.000 e três versões com fonte e motivo | HTTP 200 em 1.559 ms até a leitura da resposta. A interface apresentou o teto editável e os três cartões em `rd-19-production-1`. | Passou |
| Reenvio manual | Mesmos filtros, revisão, ordem, preços e razões | HTTP 200 em 145 ms. Os resultados completos coincidiram. Mobi Like por R$ 79.060, Argo Drive por R$ 92.990 e HB20 Comfort por R$ 96.140. | Passou |

**Decisão de 26/12/2026 às 14h37 BRT** — manter a publicação do SHA `353d54330bc9eafffd50245c071d89dabc4d1f30` no deploy `dpl_BiKfrQ1zfxMQnPAgyxbjCLFaVr7p`. A equivalência foi confirmada e a rodada terminou no primeiro sucesso. O pedido por extenso da rodada anterior continua registrado como esclarecimento. A [issue #38](https://github.com/gabrielcrzojo/RecomenDrive/issues/38) pode seguir para revisão no [PR #44](https://github.com/gabrielcrzojo/RecomenDrive/pull/44). A RD-20 recebe o [registro físico sanitizado](/rd-19/iphone-safari-csp.json), o SHA publicado e a matriz deste diário.

## 26/12/2026 · Fechamento do dia 20 e release v0.1.0 {#fechamento-rd-20}

A [issue #39](https://github.com/gabrielcrzojo/RecomenDrive/issues/39) reúne o fechamento documental. A [RD-19 / PR #44](https://github.com/gabrielcrzojo/RecomenDrive/pull/44) foi integrada à main em `bb2f7429285e830c07c97998d61ae190a4f7649f`, com [CI verde](https://github.com/gabrielcrzojo/RecomenDrive/actions/runs/51984856063).

**Aplicação demonstrada:** [recomendrive.vercel.app](https://recomendrive.vercel.app), deploy Production READY `dpl_BiKfrQ1zfxMQnPAgyxbjCLFaVr7p`, SHA `353d54330bc9eafffd50245c071d89dabc4d1f30`, catálogo `rd-19-production-1`, modelo `openai/gpt-oss-20b`. A inspeção de 26/12 às 16h13 BRT confirmou que o alias permanece nesse deploy. O merge posterior altera somente o diário e a evidência sanitizada; não substituiu o deploy ativo. A [tag anotada v0.1.0](https://github.com/gabrielcrzojo/RecomenDrive/tree/v0.1.0) foi publicada e confirmada no remoto às 16h18 BRT: resolve para `353d54330bc9eafffd50245c071d89dabc4d1f30`, o SHA da aplicação, não o merge ou o commit documental. O SHA da documentação é identificado no artefato da [CI](https://github.com/gabrielcrzojo/RecomenDrive/actions/workflows/ci.yml) e no PR da RD-20, separadamente.

### Matriz de fechamento

| Critério | Resultado observado | Evidência e ressalva |
| --- | --- | --- |
| CI e E2E, RNF-06 | 81 testes Node, 20 Playwright no candidato seguro; auditoria sem alertas registrados | [CI código 353d543](https://github.com/gabrielcrzojo/RecomenDrive/actions/runs/51913831629), [CI main](https://github.com/gabrielcrzojo/RecomenDrive/actions/runs/51984856063). Não é garantia de ausência de vulnerabilidades. |
| Catálogo mínimo 10/14; alvo 12/16 | 12 modelos, 16 versões e cinco perfis, preços com data e fonte | [Publicação RD-19](#rd-19), [curadoria](./ampliacao-rd-11.md). Somente amostra. |
| Interpretação ≥22/24 e obrigatórios preservados, RNF-02 | Histórico RD-16: 24/24, 30/30 obrigatórios, 20/20 manuais e 0/23 violações; RD-17: 23/24 com rótulos antigos, 24/24 com revisão do rótulo RD10-02, 30/30 obrigatórios, 19/19 manuais e zero violações | [Corpus RD-16](/rd-16/corpus-hibrido-489b0a9.json), [correção RD-17](#busca-textual-rd-17). O corpus histórico RD-16 foi resolvido por regras; não é acurácia isolada do modelo Groq. |
| p95 ≤3 s, RNF-01 | RD-16 p95 635 ms em 30 pedidos, 26 regras/4 Groq; RD-18 p95 1.273 ms em 30 pedidos, 26 regras/4 Groq; ambos na Preview | [Série RD-16](/rd-16/preview-489b0a9.json), [série RD-18](/rd-18/preview.json). Não é SLA de Production. |
| Recuperação manual ≤5 s, RF-08 | 4.407 ms após falha 503 de 4 s simulada no navegador; recuperação manual comprovada | [RD-16 corrigida](#validacao-corrigida-rd-16). O reteste de timeout do servidor na Preview mostrou opção manual em 4.247 ms. [Timeout RD-16](#timeout-preview-rd-16). |
| Busca real e manual, RF-01 a RF-04 | Production: Groq HTTP 200 em 527 ms, 1.559 ms até ler resposta; reenvio manual 145 ms com filtros, revisão, ordem e preços iguais | [Smoke RD-19](#rd-19). Uma frase da rodada anterior pediu esclarecimento (sem cartões); não generalizar o sucesso. |
| Ficha e comparação, RF-05 e RNF-03 | Comparação 2/3, fontes, preços e teclado aprovados tecnicamente | [RD-15](#revisao-movel-rd-15), [RD-17](#matriz-rd-17), [Production](#rd-19). |
| Showroom, RF-06 e RNF-04 | r04: 1.167.412 bytes, 113.907 triângulos, zero erro Khronos; iPhone Safari confirmou zero GLB antes do toque, rotação e recuperação | [Manifesto](./manifesto-dolphin-mini-gs.md), [rede física](/rd-19/iphone-safari-csp.json); um exterior aprovado. |
| Proteção, RNF-05 | Limites compartilhados, ausência de texto bruto/credenciais nos logs observados, CSP, controle cross-site; chave no servidor | [RD-18](./operacao-demo.md), [RD-19](#rd-19). Cota do provedor compartilhada com deploys anteriores e risco residual de abuso. |
| Publicação e recuperação, RNF-07 | Preview isolada, recuperação ensaiada, Production inaugural e smoke público aprovados | [RD-19](#rd-19), [catálogo](./catalogo.md#recuperacao), [mídia](./producao-3d.md#retirar-a-midia). |
| Sessões de usuários (RD-17) | **Amostra incompleta: 0 participantes observados de 2–3 previstos** | [Matriz e relato do mantenedor](#matriz-rd-17). Gabriel, mantenedor, deve agendar sessões quando houver participantes e repetir o roteiro; não atribuir resultados técnicos a usuários externos. |
| Documentação e tag, RF-09/RNF-08 | Tag publicada no SHA correto; build documental, lint, tipos e build da aplicação aprovados em clone limpo | VitePress sem credenciais, links e imagens; CI disponibiliza estático por 30 dias. Conferir execução e artefato no PR da RD-20 antes do aceite. |

### Roteiro de demonstração

1. Abra a [demo](https://recomendrive.vercel.app). Descreva Volkswagen Polo; confira nome, preço e fontes. A resolução nominal usa catálogo, sem chamada externa.
2. Ajuste o teto manual para R$ 90 mil: o Polo Track não cabe (R$ 96.690). Preserve o modelo para corrigir o orçamento. Depois limpe o nome e busque elétrico a bateria, automático, até R$ 120 mil.
3. Compare os Dolphin Mini GL e GS (R$ 118.990 e R$ 119.990), abra a ficha GS e confira unidades e fontes.
4. Abra 3D, gire e volte à imagem; a versão GL não tem showroom. Mostre os créditos e explique o fallback.
5. Navegue pelo [índice documental](./index.md), requisitos, decisões e evidências desta matriz. O corpus e as séries são históricos, não metas garantidas. A IA real foi comprovada na RD-19; não é necessário consumir uma nova chamada para reproduzir o roteiro nominal.

### Build documental e acesso

Repositório público; GitHub Pages não estava habilitado em 26/12. A [CI](https://github.com/gabrielcrzojo/RecomenDrive/actions/workflows/ci.yml) executa o build em checkout do SHA documental sem variáveis de catálogo nem IA e publica o artefato `documentacao-<SHA>` por 30 dias. A raiz inclui `release-build.json` com commit e execução. O artefato pode ser baixado por usuário autenticado com acesso ao repositório; como o link expira, o [índice Markdown](./index.md) é a referência permanente. Reproduza com `pnpm install --frozen-lockfile`, `pnpm docs:build` e `pnpm docs:preview` num clone sem credenciais da aplicação. Publicação como site hospedado fica sujeita à autorização e visibilidade da infraestrutura. Em 26/12, o clone limpo do primeiro candidato (`d71f87d`) passou com Node 24.24.0 e pnpm 10.28.2: instalação congelada, build VitePress, lint, tipos e build Next.js, sem arquivos .env ou variáveis da aplicação. O pnpm informou scripts esbuild ignorados; os builds passaram. O segundo clone limpo, do SHA documental `16f5ea639f19fbd7c769d7a19c84ff32c1212e3a`, passou na instalação e build, com 17 páginas e 104 recursos internos servidos sem erro HTTP, navegação até o fechamento e imagem PNG verificada.

A [CI 51996146463](https://github.com/gabrielcrzojo/RecomenDrive/actions/runs/51996146463) desse SHA documental concluiu com 81/81 testes Node (PostgreSQL 17), 20/20 cenários Playwright, corpus RD-17 24/24, 30/30 obrigatórios, 19/19 consultas e 0/20 violações por versão retornada; os checks da Vercel também passaram. O [artefato estático validado](https://github.com/gabrielcrzojo/RecomenDrive/actions/runs/51996146463/artifacts/17930822603), disponível até 25/01/2027, foi baixado via GitHub autenticado: `release-build.json` confirma esse SHA e run, 17 páginas HTML e cinco capturas da RD-20, sem arquivos de ambiente, HAR ou chaves. Este registro acrescenta apenas o link ao build já validado; o SHA e o artefato do fechamento documental posterior são identificados separadamente na [PR #45](https://github.com/gabrielcrzojo/RecomenDrive/pull/45). A tag e o deploy público continuam no SHA da aplicação `353d543`, confirmado novamente em 26/12.

### Capturas sanitizadas da RD-20

Em 26/12/2026, 16h16–16h17 BRT, Chromium anônimo (1280 × 940 px, Fedora) na URL pública confirmou busca nominal e manual por Volkswagen Polo, teto de R$ 90 mil vazio explicado pelo menor preço de R$ 96.690, e busca elétrica automática até R$ 120 mil. As respostas de busca bem-sucedidas foram HTTP 200 em `rd-19-production-1`; a comparação GL/GS exibiu os dois preços e o GS renderizou o exterior 3D. A primeira tentativa automatizada de texto, antes de concluir o carregamento, não confirmou cartões; a repetição após carregamento completo passou. O roteiro usa resolução nominal, sem solicitar uma nova análise por Groq.

- [Busca por descrição](/rd-20/busca-textual.png) e [busca manual](/rd-20/busca-manual.png).
- [Comparação GL/GS](/rd-20/comparacao.png) e [showroom GS](/rd-20/showroom-gs.png).
- [Navegação do VitePress em build local](/rd-20/navegacao-docs.png), captura durante a revisão documental, não um novo deploy da aplicação.

As imagens foram conferidas: somente conteúdo da aplicação/documentação, sem abas, credenciais, HAR bruto ou informações pessoais. O reteste físico e a chamada externa comprovada da RD-19 permanecem como evidências daquele SHA.

### 26/12/2026 · Revisão adicional de segurança e rastreabilidade

Antes do merge da [PR #45](https://github.com/gabrielcrzojo/RecomenDrive/pull/45), a auditoria `pnpm audit --json` consultou a base de advisories com Node 24.24.0/pnpm 10.28.2 e retornou zero vulnerabilidades em todos os níveis. A árvore Git rastreia somente `.env.example` entre os arquivos de ambiente; a inspeção de padrões de credenciais nos arquivos rastreados não encontrou correspondências. A comparação com o SHA publicado confirmou que não há alteração de código, dependências, migrações ou mídia da aplicação na RD-20.

Em Chromium anônimo na URL pública, a home e o health responderam HTTP 200. HTTPS, HSTS, CSP com `frame-ancestors 'none'` e `object-src 'none'`, X-Frame-Options DENY, nosniff, no-referrer e a política de permissões foram confirmados. Sete chunks JS públicos foram inspecionados por padrões de credenciais, sem correspondências. A busca manual Polo confirmou a mesma revisão `rd-19-production-1` e R$ 96.690; nenhuma nova chamada à Groq foi solicitada. Os testes CI incluem rejeição de corpo excessivo/UTF-8 inválido, texto simples e submissão cross-site, falhas do provedor e limites de busca textual.

O build documental anteriormente validava páginas e âncoras, mas ignorava arquivos estáticos referenciados. O refinamento automatiza a verificação de existência de links para evidências e recursos HTML locais, rejeita arquivos sensíveis e links simbólicos no resultado, e detecta padrões de credenciais conhecidos em recursos textuais, sem imprimir o conteúdo. Testes locais com artefatos sintéticos comprovaram os casos aceitos, a rejeição de imagem ausente, arquivo de ambiente, credencial fictícia e link simbólico. A CI também deixa de persistir as credenciais de checkout e bloqueia alertas de dependências altos ou críticos. Não houve alteração do código da aplicação nem promoção de produção.

**Limites:** inspeção por padrões não prova inexistência de segredos ou vulnerabilidades; CSP conserva inline necessário ao Next.js, e as rotas manuais públicas ainda podem sofrer abuso de capacidade. Não foram executados pentest externo, teste de carga, rotação de chave, novas sessões formais de usuários ou mudanças de infraestrutura. A amostra observada de RD-17 continua incompleta. O histórico da tag, SHA documental e CI final permanece na PR.
