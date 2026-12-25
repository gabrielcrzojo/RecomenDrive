# Contrato de busca da RD-06

`POST /api/v1/recommendations` recebe JSON UTF-8. O contrato pode ser exercitado com `node --test tests/recommendations.test.ts`, sem banco, rede ou chave. A RD-07 fornece a consulta, a RD-08 fornece o intérprete e a RD-09 consome a resposta HTTP. As três importam de `src/recommendations/contract.ts` os esquemas ou tipos inferidos. A composição com serviços injetados está em `evaluate.ts`. O exemplo de sucesso usa uma versão da revisão curada; os retornos de catálogo nos testes são simulados. [Issue #13](https://github.com/gabrielcrzojo/RecomenDrive/issues/13) · [Amostra brasileira](./amostra-catalogo.md)

## Entrada

São válidos, por exemplo, `{"mode":"text","query":"Viajo com crianças"}` e `{"mode":"manual","filters":{"maxPriceCents":13000000,"transmission":"automatic","priorities":["luggage_space"]}}`. Todos os objetos são fechados. Cada modo exige exatamente as duas chaves do exemplo. O limite inclusivo de 4.096 bytes considera todo o corpo recebido, inclusive espaços e escapes JSON. Depois de decodificar o JSON e aplicar `trim()`, a frase em português admite de 1 a 500 pontos de código Unicode, sem normalização. Um emoji simples conta uma vez e um acento combinante conta separadamente. O idioma é o contexto do intérprete.

| Campo manual opcional | Valores |
| --- | --- |
| maxPriceCents | Inteiro de 0 a 2.147.483.647. Teto inclusivo em centavos. |
| transmission | manual, automatic, cvt, automated, dual_clutch, single_speed. A expansão de automatic consta abaixo. |
| bodyType | hatchback, sedan, suv, pickup, wagon, van, coupe, convertible, other |
| powertrain | combustion, hybrid, plug_in_hybrid, battery_electric, fuel_cell |
| minSeats | Inteiro positivo representável com precisão em JavaScript. |
| minPayloadKg | Número finito maior ou igual a zero, em kg. |
| requiresIsofix | true exige evidência de série known/true. false e campo ausente deixam o equipamento livre. |
| bodyBudgets | Lista de 1 a 9 opções `{ bodyType, maxPriceCents, transmission? }`, com cada `bodyType` presente no máximo uma vez. O teto inclusivo usa os mesmos limites de `maxPriceCents`, e o câmbio é opcional. A versão precisa atender integralmente a uma opção e aos filtros comuns. |
| excludedTransmissions | De 1 a 6 tipos de câmbio distintos a excluir. `automatic` exclui a família de automáticos descrita abaixo. |
| excludedBodyTypes | De 1 a 9 carrocerias distintas a excluir. |
| excludedPowertrains | De 1 a 5 propulsões distintas a excluir. |
| excludeIsofix | `true` exige evidência selecionada de que o equipamento está ausente. `false` deixa o equipamento livre. |
| priorities | Lista ordenada de até três valores distintos entre luggage_space, cargo_capacity, city_efficiency, urban_size, lower_price. |

Um filtro omitido deixa o critério livre. “Não preciso de ISOFIX” deixa o equipamento livre, enquanto “sem ISOFIX” exige ausência comprovada. Excluir câmbio, carroceria ou propulsão só confirma versões com valor verificado fora da lista. Um dado desconhecido mantém a elegibilidade indeterminada, salvo quando outro obrigatório já exclui a versão. Um filtro manual que exige e exclui todas as mesmas opções recebe HTTP 400. No modo textual, o sistema pede esclarecimento e preserva os filtros independentes. Um conflito entre SUV e sedã, por exemplo, preserva a exclusão explícita de picapes. O objeto vazio é válido. Prioridades omitidas ou vazias mantêm a ordenação de desempate da BR-06. Nenhum campo do pedido, da interpretação ou da resposta aceita null. No catálogo, uma observação desconhecida pode ser nula e nunca comprova um obrigatório. [BR-03](./requisitos.md#br-03) · [BR-06](./requisitos.md#br-06) · [BR-08](./requisitos.md#br-08)

No modo manual, enviar `bodyBudgets` com uma carroceria repetida ou enviar `[]` em `bodyBudgets` ou em uma lista de exclusão retorna HTTP 400 com `invalid_request`.

## Respostas e exemplos offline

O status HTTP segue fora do corpo. Em 200, ok e empty exigem filters, revision, results e coverage. Cada um dos até três resultados traz versionId, name, modelYear, price (amountCents, referenceDate, region e source) e reasons (código, texto e fonte de cada motivo). Cada motivo identifica um requisito atendido (requirement_met), uma prioridade apoiada por evidência (priority_match) ou um fato da ficha (catalog_fact). Cada fonte inclui id e url. Uma pergunta antecede a consulta e contém apenas status, filters e question com code e text. Quando o intérprete reconhece as alternativas de carroceria e teto, `filters.bodyBudgets` registra cada opção e seu câmbio, se informado. Os filtros comuns se aplicam a todas elas. A busca ordena as versões da união elegível em uma lista com até três resultados. Em erro, o corpo contém apenas status igual a error e code. O formulário preserva localmente a frase original para correção ou retorno ao manual e envia o texto normalizado. Se a pessoa editar filtros enquanto a interpretação está em andamento, o retorno não sobrescreve essas edições. Recolher o painel não cancela a busca já iniciada.

| Pedido ou condição controlada | Filtros, pergunta ou código | HTTP e estado |
| --- | --- | --- |
| Automático até R$ 130 mil e porta-malas grande | 13.000.000 centavos, automatic, primeira prioridade luggage_space | 200 ok, complete |
| Viajo com crianças | {} | 200 ok, complete no catálogo simulado |
| Até R$ 1.500 por mês | monthly_budget | 200 clarification |
| Preciso que seja manual e automático | conflicting_requirements | 200 clarification |
| Preciso de pelo menos 400 L de porta-malas | unsupported_requirement | 200 clarification |
| Há confirmado e outro candidato com preço só de SP | partial_coverage, unverifiedVersions igual a 1 | 200 ok |
| Exijo 800 kg e faltam dados de carga dos dois candidatos restantes | insufficient_coverage, unverifiedVersions igual a 2 | 200 empty |
| Exijo 800 kg e todos têm carga comprovadamente inferior | no_eligible, unverifiedVersions igual a 0 | 200 empty |
| Texto em branco ou pedido com os dois modos | invalid_request | 400 error |
| Simular limite | rate_limited | 429 error |
| Simular indisponibilidade | ai_unavailable | 503 error |
| Falha ao consultar o catálogo no modo manual | catalog_unavailable | 503 error |

A tabela executável em `tests/fixtures/recommendations.ts` reúne o pedido e a resposta HTTP esperada de cada cenário. O teste injeta a resposta do catálogo ou simula a falha de leitura e confere quais serviços foram chamados. O adaptador em `mock.ts` reconhece as frases da tabela independentemente de maiúsculas e minúsculas e simula indisponibilidade para texto fora do repertório. A RD-08 implementa a mesma assinatura Interpreter e valida a saída com interpretation. A RD-07 fornece SearchCatalog e fixa uma revisão publicada por consulta. A RD-09 usa RecommendationRequest e RecommendationResponse, incluindo a revisão e as fontes efetivamente retornadas. A rota pública da RD-09 limita a leitura a 4.096 bytes e delega a validação e a escolha do serviço a `evaluate`.

## Decisões aprovadas para a RD-07

O mantenedor aprovou os cinco critérios em 11/12/2026. A referência inicial é rd-04-amostra-br-2. As regras se aplicam à leitura. Mudanças na publicação administrativa exigem decisão própria.

| Decisão | Exemplo e resultado aprovado | Teste em recommendations.test.ts |
| --- | --- | --- |
| Cobertura obrigatória por versão | Uma versão sem um dos 14 campos obrigatórios fica fora. Outra completa na mesma revisão pode entrar. | decisões de cobertura; tabela offline |
| Preço nacional | Preço `list` conhecido, selecionado e verificado. A busca prefere `BR` quando há um valor conhecido e recorre ao preço sem região quando falta esse valor. Se a versão só tem oferta ou preço regional, falta o preço nacional, mesmo sem teto informado. | decisões de cobertura, caso nationalListPriceCents nulo |
| Câmbio | automatic inclui convencional, CVT, dupla embreagem e elétrico de marcha única. Tera Comfort e Dolphin Mini passam. Manual e automatizado simples ficam fora. Os outros filtros de câmbio exigem o tipo exato. | automático inclui Tera e Dolphin; decisões de cobertura |
| Disponibilidade | Exige active e available. Um anunciado ativo e um disponível desativado ficam fora. | decisões de cobertura, casos announced e active falso |
| Cobertura parcial | Devolver confirmados e contar uma vez cada versão cuja elegibilidade segue indeterminada. Uma incompatibilidade já comprovada exclui a versão da contagem. Sem confirmados, a contagem distingue cobertura insuficiente de zero comprovado. | tabela offline; decisões de cobertura |

A função classifyCandidate em `src/recommendations/eligibility.ts` exemplifica a aplicação das decisões a fatos já selecionados. O teste da consulta na RD-07 deverá repetir os cenários sobre os registros persistidos.

## Consulta e ordenação da RD-07

A RD-07 exporta `searchCatalog` em `src/server/db.ts` com a conexão de execução. O teste de integração injeta o adaptador PostgreSQL em `evaluate` e compara os resultados dos modos manual e textual. A rota HTTP usa o mesmo motor nos dois modos. A resposta usa a mesma validação de URL da ingestão e preserva fontes HTTP(S) com domínio ou endereço IP. O serviço lê o ponteiro de publicação uma vez e usa o ID imutável para consultar versões, evidências selecionadas e fontes. Versões com incompatibilidade comprovada ficam fora da contagem de cobertura mesmo quando outro obrigatório está desconhecido. Falha de leitura ou ausência de publicação chega ao contrato como `catalog_unavailable`.

| Prioridade | Fato usado | Melhor valor |
| --- | --- | --- |
| luggage_space | Porta-malas em L | Maior |
| cargo_capacity | Carga útil em kg | Maior |
| urban_size | Comprimento em mm | Menor |
| lower_price | Preço de tabela nacional em centavos | Menor |
| city_efficiency | Consumo no ciclo urbano, no mesmo combustível, unidade e protocolo | Maior para km por unidade, menor para unidades por distância |

Para consumo urbano, usa-se o grupo compatível com mais versões elegíveis. Em empate, vale a ordem lexical da tupla combustível, unidade e protocolo normalizado. Cada versão conta uma vez por grupo. A normalização, os pesos e o desempate entre versões seguem a [BR-06](./requisitos.md#br-06). A comparação usa a soma dos pontos arredondada a 12 casas decimais, seguida por preço e ID. Se a amplitude for zero, ninguém pontua pelo critério. O corte em três ocorre após a ordenação, inclusive nas buscas que reúnem várias carrocerias.

Quando há grupos incompatíveis, `comparisonNotes` identifica o combustível, ciclo, unidade e protocolo de cada grupo observado. Se faltar um par comparável, a resposta explica a suspensão. Para cada versão retornada, medidas fora da comparação aparecem como fatos com valor, unidade, protocolo e fonte. Os motivos também identificam o preço e os obrigatórios atendidos. A velocidade máxima permanece na ficha.

Na revisão `rd-04-amostra-br-2`, a busca por automático até 13.000.000 centavos com prioridade de porta-malas retorna, nesta ordem, `vw-tera-g1-2026-170-tsi-a6-comfort`, `byd-dolphin-mini-g1-2027-gl-30-08-kwh` e `byd-dolphin-mini-g1-2027-gs-38-88-kwh`. O motivo do Tera registra 350 L e referencia a ficha técnica do Comfort. [Amostra e fontes](./amostra-catalogo.md)

## Saída estruturada da Groq na RD-08

O schema enviado à Groq exige todos os campos de filtro e `questionCode`. O valor `null` representa um critério ausente ou a ausência de pergunta. O servidor valida a resposta com Zod, omite os filtros nulos e converte o código de esclarecimento em uma pergunta em português. Uma recusa, uma resposta truncada, JSON inválido ou um valor fora do domínio produz `ai_unavailable`. A suíte offline exercita essa conversão com `node --test tests/groq.test.ts`. [Saída estruturada da Groq](https://console.groq.com/docs/structured-outputs)

O módulo de servidor `src/server/groq/index.ts` exporta `interpretWithGroq` com a assinatura `Interpreter`. Ele envia uma chamada Chat Completions com o pedido serializado em uma mensagem de usuário, instruções fixas, limite de 450 tokens e JSON Schema estrito. O transporte usa fetch sem retries ou redirecionamentos. O temporizador de 4 s cancela inclusive a leitura do corpo da Groq. Depois de receber o JSON do cliente, a rota aplica um prazo total de 4,5 s à interpretação e à consulta. Se o prazo expirar, retorna HTTP 503 com o código da etapa em andamento, `ai_unavailable` ou `catalog_unavailable`. [RNF-01](./requisitos.md#rnf-01)

Cada instância permite dez tentativas externas em uma janela fixa de 60 segundos iniciada pela primeira tentativa. Pedidos inválidos, modo manual, interpretação por regras e configuração inativa não consomem a janela. Na Preview e em produção, cada processo mantém seu contador em memória. Reinícios zeram o contador e instâncias concorrentes têm limites independentes. O limite local e o HTTP 429 da Groq produzem `rate_limited` (HTTP 429). Falha de transporte, prazo excedido ou resposta inválida produzem `ai_unavailable` (HTTP 503). O log registra o resultado, duração, modelo, status HTTP do provedor e a revisão do modelo quando há um fingerprint reconhecido.

No modo híbrido, as regras locais reconhecem uma frase de contexto como “Viajo com crianças” e retornam filtros vazios. Quando há requisitos explícitos em outra parte do pedido, a busca os conserva. Por exemplo, “Viajo com crianças e preciso de ISOFIX” exige ISOFIX. Uma frase com trecho desconhecido segue inteira para a Groq. [BR-04](./requisitos.md#br-04)

Se a Groq devolver HTTP 400 com `json_validate_failed`, o evento `groq.interpretation` inclui `providerErrorCode` com esse código. A aplicação responde HTTP 503 com `ai_unavailable` e mantém o limite de uma tentativa. O log exclui a mensagem e a geração rejeitada. [Códigos da Groq](https://console.groq.com/docs/errors)

O [smoke integrado na Preview](./api-recomendacoes.md#smoke-integrado-na-preview) verifica a chamada real do provedor e a equivalência com a busca manual na revisão curada. A suíte Playwright da RD-09 repete o fluxo com transporte simulado.

Para executar esse smoke uma vez antes da integração da rota, use `node scripts/groq-preview-smoke.ts && pnpm build` como Build Command de um deploy individual de Preview da branch. O script verifica o ponteiro publicado e rejeita privilégios de escrita nas tabelas do catálogo antes da chamada externa. O build habitual e a CI seguem offline quanto à Groq.
