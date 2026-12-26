# Contrato de busca da RD-06

`POST /api/v1/recommendations` recebe JSON UTF-8 com `Content-Type: application/json`. A rota rejeita com HTTP 400 outros tipos e pedidos com `Sec-Fetch-Site: cross-site` antes da interpretação. O contrato pode ser exercitado com `node --test tests/recommendations.test.ts`, sem banco, rede ou chave. A RD-07 fornece a consulta, a RD-08 fornece o intérprete e a RD-09 consome a resposta HTTP. As três importam de `src/recommendations/contract.ts` os esquemas ou tipos inferidos. A composição com serviços injetados está em `evaluate.ts`. O exemplo de sucesso usa uma versão da revisão curada; os retornos de catálogo nos testes são simulados. [Issue #13](https://github.com/gabrielcrzojo/RecomenDrive/issues/13) · [Amostra brasileira](./amostra-catalogo.md)

## Entrada

São válidos, por exemplo, `{"mode":"text","query":"Viajo com crianças"}` e `{"mode":"manual","filters":{"maxPriceCents":13000000,"transmission":"automatic","priorities":["luggage_space"]}}`. Todos os objetos são fechados. Cada modo exige exatamente as duas chaves do exemplo. O limite inclusivo de 4.096 bytes considera todo o corpo recebido, inclusive espaços e escapes JSON. Depois de decodificar o JSON e aplicar `trim()`, a frase em português admite de 1 a 500 pontos de código Unicode, sem normalização. Um emoji simples conta uma vez e um acento combinante conta separadamente. O idioma é o contexto do intérprete.

| Campo manual opcional | Valores |
| --- | --- |
| vehicle | Nome de modelo ou versão, com marca opcional, de 1 a 362 unidades UTF-16 após remover espaços externos. |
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
| Viajo com crianças | `unrecognized_query`, sem filtros | 200 clarification |
| Volkswagen Polo até R$ 90 mil | `vehicle: "Volkswagen Polo"`, `maxPriceCents: 9000000` | 200 empty, no_eligible e `above_budget` na RD-11 |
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

## Nomes e esclarecimentos na RD-17 {#nomes-rd-17}

A busca por modelo ou versão normaliza caixa, acentos e espaços. O catálogo fornece marca, nome e acabamento das versões ativas. O alias VW identifica Volkswagen. A correspondência usa palavras inteiras e prefere o nome mais longo. “Onix Plus” seleciona a família Plus e “Onix Plus Turbo AT” seleciona o acabamento. Um nome compartilhado por modelos ou versões distintos pede `ambiguous_vehicle` na descrição. Um nome ausente ou ambíguo no campo manual retorna vazio com `emptyReason.code` igual a `vehicle_not_found` ou `ambiguous_vehicle`. O formulário permite editar ou remover o nome.

A busca textual resolve nomes localmente, inclusive no modo direto. A consulta fixa a revisão da leitura dos nomes, filtra pelo ID do modelo ou da versão com parâmetros SQL e aplica os demais critérios. Exemplo de pedido manual equivalente a “Polo manual até R$ 100 mil”

```json
{"mode":"manual","filters":{"vehicle":"Volkswagen Polo","transmission":"manual","maxPriceCents":10000000}}
```

Com modelo e teto global, o vazio pode incluir `emptyReason.code = "above_budget"` e `minimumPrice` com valor em centavos, data, região e fonte. O servidor considera apenas versões ativas e disponíveis com evidência completa que atendem aos demais requisitos na mesma revisão. Se nenhuma dessas versões existir ou houver candidatos indeterminados dentro do teto, omite essa explicação. Os resultados continuam vazios. Em “Volkswagen Polo até R$ 90 mil”, a RD-11 informa R$ 96.690,00. Com câmbio automático, o Polo fica fora pelo câmbio e a tela orienta a revisar os filtros. **Editar orçamento** abre o formulário e leva o foco ao teto sem mudar o modelo. [Referência do Polo](./amostra-catalogo.md)

A frase sem critério útil recebe HTTP 200 com `clarification` e `unrecognized_query`, sem resultados. Conforto e esportividade sem medida verificável pedem `unsupported_requirement`. Uma busca válida sem versões elegíveis recebe `empty`. O formulário manual vazio continua consultando todos os elegíveis. [Reteste da RD-17](./diario.md#busca-textual-rd-17)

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

O schema enviado à Groq exige os campos de filtro, exceto `vehicle`, e `questionCode`. O servidor resolve a identidade do veículo pelo catálogo. O valor `null` representa um critério ausente ou a ausência de pergunta. O servidor valida a resposta com Zod, omite os filtros nulos e converte o código de esclarecimento em uma pergunta em português. Uma recusa, uma resposta truncada, JSON inválido ou um valor fora do domínio produz `ai_unavailable`. A suíte offline exercita essa conversão com `node --test tests/groq.test.ts`. [Saída estruturada da Groq](https://console.groq.com/docs/structured-outputs)

O módulo de servidor `src/server/groq/index.ts` exporta `interpretWithGroq` com a assinatura `Interpreter`. Ele envia uma chamada Chat Completions com o pedido serializado em uma mensagem de usuário, instruções fixas, limite de 450 tokens e JSON Schema estrito. O transporte usa fetch sem retries ou redirecionamentos. O temporizador de 4 s cancela inclusive a leitura do corpo da Groq. Depois de receber o JSON do cliente, a rota aplica um prazo total de 4,5 s à interpretação e à consulta. Se o prazo expirar, retorna HTTP 503 com o código da etapa em andamento, `ai_unavailable` ou `catalog_unavailable`. [RNF-01](./requisitos.md#rnf-01)

Após validar o corpo, a API contabiliza cada busca textual habilitada por cliente em janelas fixas de 60 segundos. A interpretação por regras usa apenas esse limite. Antes de chamar a Groq, a API reserva uma tentativa global nas janelas móveis de 60 segundos e 24 horas. Todas as instâncias consultam a mesma política no PostgreSQL. Pedidos inválidos, modo manual e configuração inativa ficam fora da contagem. Limite atingido ou HTTP 429 da Groq produzem `rate_limited` (HTTP 429). Controle indisponível, falha de transporte, prazo excedido ou resposta inválida produzem `ai_unavailable` (HTTP 503). [Política e logs da RD-18](./operacao-demo.md)

O modo híbrido reconhece critérios locais e consulta os nomes publicados quando necessário. “Viajo com crianças” pede esclarecimento. “Viajo com crianças e preciso de ISOFIX” exige apenas ISOFIX. O servidor conserva critérios independentes quando uma exigência pede esclarecimento. Um pedido que ainda exige interpretação externa segue inteiro para a Groq quando há chave. Uma saída sem critério útil, inclusive com apenas `false` ou listas vazias, recebe `unrecognized_query` antes da busca. [BR-04](./requisitos.md#br-04)

Se a Groq devolver HTTP 400 com `json_validate_failed`, o evento `groq.interpretation` inclui `providerErrorCode` com esse código. A aplicação responde HTTP 503 com `ai_unavailable` e mantém o limite de uma tentativa. O log exclui a mensagem e a geração rejeitada. [Códigos da Groq](https://console.groq.com/docs/errors)

O [smoke integrado na Preview](./api-recomendacoes.md#smoke-integrado-na-preview) verifica a chamada real do provedor e a equivalência com a busca manual na revisão curada. A suíte Playwright da RD-09 repete o fluxo com transporte simulado.

O script histórico `scripts/groq-preview-smoke.ts` verifica o ponteiro publicado e os privilégios do catálogo antes de chamar o adaptador diretamente. Para validar a proteção da RD-18, use a rota HTTP da Preview e siga o [roteiro de operação](./operacao-demo.md). O build habitual e a CI seguem offline quanto à Groq.
