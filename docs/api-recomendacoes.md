# API de recomendações

Envie JSON UTF-8 a `POST /api/v1/recommendations`. O modo `text` recebe `query` em português e usa o intérprete híbrido quando a integração está habilitada. As regras locais resolvem nomes na revisão publicada e devolvem filtros ou uma pergunta. A Groq recebe o pedido completo quando ainda há necessidade de análise externa e a chave está disponível. O modo `manual` recebe `filters` e consulta diretamente a mesma revisão publicada. A resposta de sucesso inclui o ID dessa revisão, os filtros aplicados e até três versões em ordem, com preço de tabela nacional em centavos, data e fonte. Cada motivo também identifica sua fonte. [ADR-02](./requisitos.md#adr-02) · [ADR-03](./requisitos.md#adr-03) · [Fontes da revisão rd-04-amostra-br-2](./amostra-catalogo.md)

O corpo admite até 4.096 bytes e o texto de 1 a 500 pontos de código após remover espaços das extremidades. Campos extras invalidam o pedido. O teto em centavos é inclusivo, carga útil é medida em kg e lugares em unidades. Até três prioridades distintas mantêm a ordem informada. Consulte a tabela completa de campos, limites e enumerações e as regras de comparação. [Entrada](./contrato-busca.md#entrada) · [Ordenação](./contrato-busca.md#consulta-e-ordenacao-da-rd-07)

No formulário, edições feitas enquanto a descrição é interpretada ficam no rascunho manual. Quando a resposta chega, a pessoa pode conferir os critérios e carregar a interpretação no formulário para ajustá-la antes de reenviar. Em falhas da busca textual, a página abre os filtros manuais e preserva a frase. [Proteção e recuperação](./operacao-demo.md)

## Reproduzir pelo terminal

Use a aplicação iniciada conforme o README, com a revisão curada publicada. O exemplo textual exige Groq habilitada ou o servidor de testes com transporte simulado. O comando imprime o corpo completo e o status HTTP.

```sh
api=http://localhost:3000/api/v1/recommendations
buscar() { curl -sS -w '\nHTTP %{http_code}\n' -H 'Content-Type: application/json' --data "$1" "$api"; }
buscar '{"mode":"text","query":"Volkswagen Polo até R$ 90 mil"}'
buscar '{"mode":"manual","filters":{"vehicle":"Volkswagen Polo","maxPriceCents":9669000}}'
buscar '{"mode":"text","query":"Até R$ 1.500 por mês"}'
buscar '{"mode":"manual","filters":{"maxPriceCents":9668999}}'
buscar '{"mode":"manual","filters":{"minSeats":0}}'
```

| Exemplo | Resposta esperada na revisão rd-04-amostra-br-2 |
| --- | --- |
| Teto R$ 96.690,00 | 200, `ok`, apenas `vw-polo-g6-2026-mpi-m5-track`, `complete` |
| Parcela mensal | 200, `clarification`, filtros vazios e pergunta com código `monthly_budget` |
| Um centavo abaixo | 200, `empty`, mesmos filtros do pedido, revisão, lista vazia e `no_eligible` |
| Zero lugares | 400, `{"status":"error","code":"invalid_request"}` |

Para o terceiro pedido, o corpo completo esperado é:
```json
{
  "status": "empty",
  "filters": { "maxPriceCents": 9668999 },
  "revision": "rd-04-amostra-br-2",
  "results": [],
  "coverage": { "code": "no_eligible", "unverifiedVersions": 0 }
}
```

Quando o modelo está acima do teto, a resposta vazia pode trazer o menor preço comprovado em `emptyReason.minimumPrice`. [Condições e exemplos](./contrato-busca.md#nomes-rd-17)

Para cobertura parcial, a API retorna os confirmados e conta versões indeterminadas em `coverage.unverifiedVersions`. No vazio por lacuna o código é `insufficient_coverage`. As outras perguntas tratam de conflito e exigência sem filtro. Em 429 (`rate_limited`) ou 503 (`ai_unavailable`), reenvie pelo modo manual. Em 503 com `catalog_unavailable`, verifique a publicação e a conexão. [Estados, códigos e formato das respostas](./contrato-busca.md#respostas-e-exemplos-offline)

## Fichas e comparação {#fichas-e-comparacao}

Envie `GET /api/v1/versions` com a `revision` da resposta da busca e repita `versionId` uma a três vezes. Use identificadores de até 96 caracteres com letras minúsculas, algarismos e hífens entre segmentos. O catálogo retorna as versões ativas na ordem dos IDs pedidos, com identidade, preço de tabela nacional elegível e marcadores selecionados e verificados na mesma revisão. O preço tem o mesmo formato da busca e usa a mesma seleção de valor, data e fonte. O campo `priceLocation` identifica onde encontrar o valor na fonte, como a página e a linha de uma tabela usada por várias versões.

Para as tabelas Toyota de abril e maio de 2026 da RD-11, `referenceDate` traz o primeiro dia do mês como data normalizada. Os motivos da busca indicam ano e mês. Cartões, fichas e comparação mostram mês e ano. [Curadoria da RD-11](./ampliacao-rd-11.md#selecao-e-concorrencia-de-fontes)

```sh
curl -sS -i --get 'http://localhost:3000/api/v1/versions' \
  --data-urlencode 'revision=rd-11-br-1' \
  --data-urlencode 'versionId=chevrolet-onix-plus-g2-2026-10-m6-mt' \
  --data-urlencode 'versionId=chevrolet-onix-plus-g2-2026-10t-a6-turbo-at'
```

| HTTP | Estado | Quando ocorre |
| --- | --- | --- |
| 200 | `ok` | O corpo contém `revision` e a lista `versions` completa. |
| 400 | `invalid_request` | Revisão ausente, repetida ou inválida, lista vazia, ID inválido ou repetido, mais de três IDs ou chave extra. |
| 404 | `version_not_found` | Ao menos um ID da lista está ausente, inativo ou sem preço elegível na revisão atual. |
| 409 | `revision_changed` | A revisão solicitada difere da publicação. Refaça a busca para obter a revisão atual. |
| 503 | `catalog_unavailable` | Falha de leitura, publicação ausente ou dados inválidos. Tente novamente. |

Erros têm `status: "error"`, `code` e `message`. A rota valida a publicação e lê todas as fichas numa única instrução SQL. A resposta de erro é integral e todas as respostas usam `Cache-Control: no-store`.

Cada observação em `markers` inclui `id`, `field`, `state`, `value`, `unit`, `condition`, `method`, `fuel`, `cycle`, `protocol`, `location` e `source`. A fonte informa ID, URL, título e publicador. A interface mostra a localização da observação junto do link da fonte. Campos sem observação selecionada ficam ausentes da lista e aparecem como **Indisponível** na interface. Estados comprovados aparecem como **Opcional**, **Não ofertado** ou **Não aplicável**. Zero é preservado em medidas válidas. ISOFIX de série usa `known` com `true`. A ausência comprovada usa `absent` com valor nulo.

Consumo e autonomia agrupam medições por combustível, ciclo, unidade e protocolo. A comparação usa a mesma normalização NFC e de maiúsculas do ranking da busca. A API preserva a grafia do protocolo em cada observação. Uma linha admite comparação direta quando duas ou mais versões têm medições no mesmo grupo. Para explicar uma incompatibilidade, a ficha indica as diferenças comuns às medições das outras versões com menos critérios divergentes. Porta-malas em litros e carga útil em quilogramas ocupam linhas distintas. Velocidade máxima é informativa. [RF-05](./requisitos.md#rf-05) · [BR-05](./requisitos.md#br-05) · [BR-09](./requisitos.md#br-09)

No navegador, a seleção segue a ordem dos cartões e é reiniciada ao enviar outra busca, mesmo na mesma revisão. Ao fechar a ficha, o foco volta ao cartão. As fontes podem ser consultadas em nova aba sem perder o painel. Se a revisão mudar, **Refazer busca** reenvia os filtros do resultado exibido e preserva as edições em andamento no formulário.

Uma ficha individual pode incluir `media.images` com capas ou fotos ativas e verificadas da mesma versão e revisão. Quando a publicação e a origem autorizada do ambiente correspondem ao manifesto da RD-14, a ficha inclui `media.showroom` com `url`, `credits` e `decoder: "draco"`. O navegador transfere o GLB ao acionar **Ver em 3D**. Respostas de comparação omitem `media`. [Configuração do showroom](./producao-3d.md#showroom-na-preview)

### Evidências da RD-12

As capturas usam a [revisão rd-11-br-1](./ampliacao-rd-11.md#busca-manual-e-casos-para-comparacao) em Chromium com viewport de 320 px. [Ficha do Onix Plus Turbo](/rd-12/ficha-320.png) · [Comparação de dois sedãs](/rd-12/comparacao-2-320.png) · [Comparação de três hatches](/rd-12/comparacao-3-320.png) · [Exemplos HTTP sanitizados](/rd-12/exemplos-http.json)

Para repetir com PostgreSQL 17 de teste, compile a aplicação e execute `RD12_EVIDENCE_DIR=docs/public/rd-12 pnpm test:e2e -g 'fichas e comparação com a RD-11'`. O exemplo 200 exibe um recorte dos marcadores de consumo com gasolina. Os erros foram capturados com o corpo completo.

## Smoke integrado na Preview {#smoke-integrado-na-preview}

Infraestrutura prepara um deploy de Preview isolado com credencial de leitura para a revisão `rd-04-amostra-br-2`, `AI_ENABLED=true`, chave Groq autorizada no servidor e `AI_INTERPRETER=groq` para a execução. No híbrido padrão, as regras resolvem RD10-01 localmente. O modo direto permite verificar a chamada real com o mesmo pedido usado para a equivalência.

1. IA envia “Automático até R$ 130 mil e porta-malas grande” pela aplicação. Registre a primeira duração medida pelo cliente e confirme no log `groq.interpretation` o modelo e o HTTP 200 do provedor. A resposta deve mostrar teto de 13.000.000 centavos, câmbio `automatic` e prioridade `luggage_space`.
2. Reenvie os mesmos filtros pelo formulário manual no mesmo deploy. Compare a revisão, os IDs ordenados e os preços. Corrija o teto para R$ 0,29 e confirme o vazio com os filtros aplicados.
3. Em uma Preview com a IA desligada, envie o mesmo texto e confirme a resposta `ai_unavailable`, a preservação da frase e a recuperação pelo formulário manual. Identifique os deploys, a revisão e o número de buscas na evidência.

O ensaio da RD-16 usa a revisão ampliada com a mídia aprovada. [Execução de 21/12/2026](./diario.md#smoke-integrado-preview-rd-10) · [Validação do candidato](./diario.md#validacao-rd-16)

## Validação do candidato à release {#validacao-rd-16}

O candidato corrigido `489b0a9` passou nos 24 pedidos rotulados e registrou p95 de 635 ms em 30 buscas. [Diário da validação completa](./diario.md#validacao-corrigida-rd-16) · [Corpus híbrido](/rd-16/corpus-hibrido-489b0a9.json) · [Medições da Preview](/rd-16/preview-489b0a9.json)

### Série histórica

Com a chave autorizada no ambiente do avaliador e o PostgreSQL 17 descartável em `TEST_DATABASE_URL`, rode uma vez o modo híbrido. Use um caminho novo para cada relatório. O avaliador mantém a revisão `rd-04-amostra-br-2` e os 24 rótulos da RD-10.

```sh
RD16_REPORT=/tmp/rd16-corpus.json pnpm --silent pilot:evaluate hybrid
```

O JSON registra a data, o modelo, o hash do corpus e as contagens. Em cada caso, `expected` e `observed` mostram os filtros na ordem das prioridades e o código de esclarecimento. `interpretation` indica a conformidade do conteúdo e fica nulo quando a interpretação falha. `operationalError` registra o primeiro erro de execução do caso. O denominador inclui os 24 pedidos.

A consulta independente em `manual` usa os filtros esperados e compara a revisão, os IDs ordenados e a cobertura. A lista `invalid` indica as versões fora do conjunto elegível. Se o catálogo estiver indisponível, `manual.operationalError` registra `catalog_unavailable` e `manual.result` fica nulo. Uma resposta válida que diverge do rótulo recebe `divergente`. Nos quatro esclarecimentos, `manual` fica nulo. [Relatório de 24/12/2026](/rd-16/corpus-hibrido.json) · [Rótulos originais](/rd-10/corpus.json)

### Latência e recuperação na Preview

Antes de iniciar, confira na Vercel o SHA e a URL do deploy de Preview, a branch do catálogo, `AI_ENABLED=true`, o modo híbrido e o modelo. A chave fica no servidor. Use a revisão ampliada com o pôster e o GLB r04 do Dolphin Mini GS. Para uma Preview protegida, defina `RD16_STORAGE_STATE` com o caminho do estado autenticado do Playwright fora do repositório.

```sh
RD16_PREVIEW_ORIGIN="$ORIGEM_PREVIEW" RD16_SHA="$SHA_COMPLETO" \
  RD16_REVISION="$REVISAO_PUBLICADA" RD16_RESULTS=/tmp/rd16-preview.json \
  node scripts/measure-preview.ts
```

O coletor verifica a ficha do GS e os caminhos da mídia antes da série. A lista fixa segue a ordem do [corpus RD-10](/rd-10/corpus.json), seguida de EXT-02, EXT-04, EXT-06 e EXT-08 do [conjunto externo](/rd-10/fora-rd10.json) e UNI-01 e UNI-06 dos [tetos combinados](/rd-10/tetos-combinados.json). A série inclui filtros explícitos, prioridades, esclarecimentos e buscas vazias. No SHA `d9b2c0e`, cinco pedidos seguiram para a Groq. A correção de RD10-02 passou a resolver o contexto de viagem com crianças localmente. Na rodada da RD-16, os quatro casos EXT seguiram para a Groq. A RD-17 ampliou as regras locais. [Investigação e reteste](./diario.md#reteste-rd10-02)

O Chromium envia os 30 pedidos em sequência. Com a política da RD-18, o coletor espera 61 s depois de cada pedido previsto para a Groq e 1 s depois dos demais. O relógio da página mede do envio do POST à leitura integral do corpo e arredonda para cima em milissegundos. A série inclui falhas HTTP, erros de rede e timeouts de 10 s. O p95 usa a 29ª duração em ordem crescente. Depois de cinco minutos sem buscas, o coletor mede RD10-02 e inicia RD10-02 e EXT-04 simultaneamente. Essas três observações ficam fora do p95. O coletor espera mais 61 s antes de repetir EXT-04 no formulário. [Limites da demo](./operacao-demo.md) · [Tempos e rotas por requisição](/rd-16/preview.json)

Associe cada `requestId` e horário aos logs do deploy. `expectedRoute` indica a previsão local. Confirme a rota no servidor e registre, por ID, as chamadas à Groq com duração, modelo, status e HTTP do provedor. Use o evento `groq.interpretation` para confirmar o sucesso de EXT-04. Quando a confirmação faltar, registre a pendência. Anexe apenas os dados sanitizados.

No Chromium, o coletor reenvia EXT-04 pelo formulário manual e compara filtros, revisão, IDs em ordem e preços em centavos. Em seguida, intercepta uma busca textual com HTTP 503 após 4 s e mede a exibição da opção manual e a recuperação no catálogo. Confira também a duração do backend em um ensaio controlado de indisponibilidade do provedor. A UI deve oferecer o manual em até 5 s e o backend deve encerrar antes de 5 s. Se o p95 exceder 3 s, registre a métrica fora da meta e encaminhe a decisão ao mantenedor antes da promoção. [RNF-01](./requisitos.md#rnf-01) · [Timeout do servidor na Preview](./diario.md#timeout-preview-rd-16)

## Reproduzir a avaliação

Com Node 24, dependências instaladas e `TEST_DATABASE_URL` apontando para um PostgreSQL 17 de teste com permissão de criar bancos, rode na raiz:

```sh
pnpm --silent pilot:evaluate mock
# Com GROQ_API_KEY autorizada no ambiente:
pnpm --silent pilot:evaluate groq
```

O avaliador cria um banco vazio, aplica as migrações, importa apenas a amostra brasileira e remove o banco no fim. O modo Groq usa o adaptador do servidor, o modelo configurado em `GROQ_MODEL` (padrão `openai/gpt-oss-20b`) e pausa entre blocos de dez chamadas. O mock usa o repertório fixo da RD-06.

Cada linha do [corpus rotulado](/rd-10/corpus.json) identifica o pedido e justifica os critérios. Em `filters`, cada chave exceto `priorities` é um obrigatório explícito. A lista de prioridades segue a ordem do pedido. O avaliador compara presença e valor de cada campo, ordem da lista e código de pergunta. Falhas operacionais têm contagem própria e permanecem no denominador do corpus. A taxa só conta como acerto uma interpretação válida. Nos casos claros, conta também quantos obrigatórios chegaram com o valor correto. Na consulta independente, envia os filtros do rótulo pelo modo manual e compara revisão, IDs ordenados e código de cobertura. Cada versão fora da lista completa de elegíveis conta como violação.

As metas são 22/24 interpretações, 100% dos obrigatórios dos casos claros e zero violações nas versões retornadas. [Resultado do híbrido final por pedido](/rd-10/resultados-hibrido.txt) Os cenários operacionais usam `node --test tests/recommendations.test.ts tests/groq-transport.test.ts` e `pnpm test:e2e`. [Evidência da Preview](./diario.md#smoke-integrado-preview-rd-10)

## Monitoramento local com MLflow

Na raiz do projeto, inicie o serviço e abra o [painel local](http://127.0.0.1:5000).

```sh
docker compose -f compose.mlflow.yaml up -d
```

O serviço usa SQLite e mantém os dados no volume `mlflow-data`. A porta fica acessível pela interface de loopback. O PostgreSQL continua sendo usado pelo catálogo e pela avaliação.

Para rastrear a API, inicie a aplicação com `MLFLOW_TRACKING_URI=http://127.0.0.1:5000 pnpm dev` e repita os pedidos da seção [Reproduzir pelo terminal](#reproduzir-pelo-terminal). Na aba **Traces** do experimento **Default**, abra um pedido e compare a duração da interpretação e da consulta ao catálogo. `rules.interpret` registra quando as regras resolvem o pedido ou encaminham à Groq. `groq.interpret` aparece quando o pedido segue ao adaptador. Uma busca manual tem apenas a etapa de catálogo. Um esclarecimento ou uma falha de interpretação encerra o fluxo antes da consulta. Os traces registram status, códigos de erro, modelo e revisão quando aplicável, sem texto livre, filtros ou resposta bruta. A API envia o trace após responder, com prazo de dois segundos para a exportação. A decisão de cada limite aparece no log `recommendation.limit`. [Conferência dos logs](./operacao-demo.md#observacao-e-recuperacao)

Com `TEST_DATABASE_URL` configurada conforme a seção anterior, registre a execução da RD-10:

```sh
MLFLOW_TRACKING_URI=http://127.0.0.1:5000 pnpm pilot:evaluate mock
```

Abra o link da execução impresso pelo comando para ver os numeradores e denominadores de interpretação, obrigatórios preservados, consultas conformes e violações, além do modo, intérprete, hash do corpus e revisão do catálogo. A mesma configuração funciona com o modo `groq`. Uma falha no envio das métricas faz o comando devolver código de saída diferente de zero, preservando o relatório no terminal.

Defina `MLFLOW_EXPERIMENT_ID` para apontar a aplicação e o avaliador para outro experimento existente. O padrão é `0` (Default). Sem `MLFLOW_TRACKING_URI`, a integração fica desativada. Para parar o serviço e preservar os dados, use `docker compose -f compose.mlflow.yaml down`.


## Comparar Groq e regras locais

Execute a comparação com Node 24, PostgreSQL 17 de teste, a chave Groq autorizada e o MLflow ativo. O exemplo lê a chave de `.env` e usa `TEST_DATABASE_URL` do ambiente.

```sh
MLFLOW_TRACKING_URI=http://127.0.0.1:5000 node --env-file=.env scripts/evaluate-pilot.ts compare
```

O comando executa os 24 casos com o mesmo modelo e a mesma revisão do catálogo. Os rótulos originais permanecem históricos. O modo `groq` interpreta todos os pedidos pelo provedor. O modo `hybrid` tenta extrair critérios explícitos e esclarecimentos por regras em TypeScript. As regras reconhecem exclusões explícitas e pedem esclarecimento em conflitos de filtros, alternativas entre valores no mesmo campo e parcelas sem teto total. Depois de “prefiro”, um artigo como “uma” mantém o escopo da preferência. Se o escopo ficar incerto ou a preferência não tiver uma prioridade correspondente, a Groq recebe o pedido completo. O avaliador imprime a rota usada por caso e respeita a pausa a cada dez chamadas reais, inclusive entre as duas execuções. Também é possível executar cada modo isoladamente com `pnpm pilot:evaluate groq` ou `pnpm pilot:evaluate hybrid`.

Abra os dois links do terminal ou filtre as execuções pelo mesmo parâmetro `comparison_id`. Compare `interpretation_exact` e `mandatory_preserved` para qualidade, `groq_calls` e `groq_calls_avoided` para volume, e `groq_prompt_tokens`, `groq_completion_tokens` e `groq_total_tokens` para consumo. Cada caso resolvido em código evita uma chamada e consome zero tokens do provedor. Se alguma chamada deixar de reportar uso, `groq_calls_with_usage` mostra a cobertura e o avaliador registra apenas o subtotal observado em `groq_observed_total_tokens` e omite o total da execução. Os resultados medem o corpus do piloto.

### Pedidos fora da RD-10

Os conjuntos `fora-rd10`, `exclusoes` e `tetos-condicionais` preservam os rótulos dos contratos anteriores para consultar as rodadas históricas. Uma nova execução que use esses rótulos pode marcar como divergência uma busca que o contrato atual passou a representar.

O [conjunto externo rotulado](/rd-10/fora-rd10.json) tem 18 pedidos novos, com seis paráfrases, seis negações e seis casos ambíguos ou que exigem esclarecimento. Os rótulos foram fechados antes das chamadas e as regras usadas na RD-10 permaneceram iguais. O teste compara apenas a interpretação e roda sem PostgreSQL.

```sh
MLFLOW_TRACKING_URI=http://127.0.0.1:5000 node --env-file=.env scripts/evaluate-pilot.ts compare fora-rd10
```

O acerto exige os filtros esperados, a ordem das prioridades e o código de esclarecimento, quando previsto. O teste externo trata `requiresIsofix: false` e `priorities: []` como ausência desses campos, já que produzem a mesma busca. A execução no MLflow tem o parâmetro `corpus=fora-rd10` e registra acertos, chamadas e tokens globais e por categoria. O status indica se a medição foi concluída com todos os tokens reportados. Use os valores de acerto para comparar qualidade. [Resultado da rodada externa](./diario.md#comparacao-fora-rd-10)


### Exclusões e ambiguidades

“Quero um SUV sem câmbio manual” preserva `bodyType: "suv"` e envia `excludedTransmissions: ["manual"]`. A busca manual mostra as exclusões em **Excluir opções** e permite editar as escolhas ao reenviar. Para os tipos e o comportamento com dados desconhecidos, consulte o [contrato dos filtros](./contrato-busca.md#entrada).

O [corpus de exclusões](/rd-10/exclusoes.json) contém 12 pedidos inéditos rotulados antes das chamadas, com quatro exclusões, quatro negações e quatro ambiguidades. As listas de exclusão são comparadas como conjuntos e a ordem das prioridades continua fazendo parte do acerto. O comando abaixo compara a Groq direta e o híbrido atual, com pausa de 60 segundos após cada cinco chamadas ao provedor para respeitar também a cota de tokens.

```sh
MLFLOW_TRACKING_URI=http://127.0.0.1:5000 node --env-file=.env scripts/evaluate-pilot.ts compare exclusoes
```

### Tetos por carroceria

“Para um hatch até R$ 90 mil; para um SUV até R$ 125 mil. Preciso de ISOFIX.” consulta as duas carrocerias na mesma busca. Cada versão deve respeitar o teto da própria carroceria e comprovar ISOFIX. A busca manual permite revisar cada alternativa em **Tetos e câmbios por carroceria**. Teto e câmbio globais, quando informados, se aplicam a todas as alternativas. A ordenação usa o conjunto elegível e devolve até três resultados.

O [corpus de busca com tetos combinados](/rd-10/tetos-combinados.json) tem seis pedidos inéditos com filtros e IDs esperados rotulados antes da execução. Defina `TEST_DATABASE_URL` para um PostgreSQL 17 de teste. O avaliador usa a revisão `rd-04-amostra-br-2` e registra o acerto da interpretação, o acerto das consultas e o consumo da Groq no MLflow.

```sh
MLFLOW_TRACKING_URI=http://127.0.0.1:5000 node --env-file=.env scripts/evaluate-pilot.ts hybrid tetos-combinados
```

O [corpus histórico de tetos por carroceria](/rd-10/tetos-condicionais.json) guarda os rótulos da versão que pedia para escolher uma carroceria antes de buscar. [Resultados históricos](./diario.md#avaliacao-tetos-condicionais)


### Câmbio por carroceria

“Quero hatch manual até R$ 120 mil ou SUV automático até R$ 140 mil. Preciso de ISOFIX.” busca as duas alternativas em uma lista. Cada versão precisa atender à carroceria, ao teto e ao câmbio da própria alternativa, além do requisito de ISOFIX. A opção sem câmbio próprio segue os filtros comuns. Na busca manual, cada carroceria tem um seletor de câmbio junto do respectivo teto. O automático genérico usa a mesma definição do [contrato de busca](./contrato-busca.md#decisoes-aprovadas-para-a-rd-07).

O [corpus de tetos e câmbios por carroceria](/rd-10/cambios-por-carroceria.json) reúne seis pedidos inéditos rotulados com os filtros e os IDs esperados. Defina `TEST_DATABASE_URL` para o PostgreSQL 17 de teste e use o MLflow local.

```sh
MLFLOW_TRACKING_URI=http://127.0.0.1:5000 node --env-file=.env scripts/evaluate-pilot.ts hybrid cambios-por-carroceria
```


O modo `rules` executa apenas as regras locais e sinaliza qualquer pedido que precise de fallback. Para a política atual, rode `pnpm pilot:evaluate rules rd17` com PostgreSQL 17 descartável. Essa avaliação reutiliza os 24 pedidos da RD-10, com expectativa de `unrecognized_query` para RD10-02. Os 19 casos com consulta manual mantêm os rótulos originais. A CI usa esse modo para conferir os dois conjuntos de alternativas sem chave da Groq. [Comparação com a RD-16](./diario.md#busca-textual-rd-17)

```sh
pnpm pilot:evaluate rules tetos-combinados
pnpm pilot:evaluate rules cambios-por-carroceria
```
