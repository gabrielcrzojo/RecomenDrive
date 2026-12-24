# Lote do catálogo

- [Fixture sintética](fixtures/catalogo-sintetico.json).
- [Exemplo de revisão exportada da fixture](examples/catalogo-sintetico-exportado.json).
- [Lote curado de seis versões brasileiras](curadoria/amostra-br-2026-2027.json) e [relatório de cobertura e validação](../docs/amostra-catalogo.md).
- [Lote incremental da RD-11](curadoria/ampliacao-rd-11.json) e [relatório de curadoria](../docs/ampliacao-rd-11.md).
- [Comandos de migração, importação e exportação](../README.md#manutenção-do-catálogo).

<!-- #region contrato -->

O importador recebe um arquivo JSON UTF-8. Uma sequência de bytes inválida gera erro com a linha correspondente antes do acesso ao banco. O objeto raiz tem `schemaVersion: 1` e as listas `models`, `versions`, `sources`, `evidence` e `media`. Listas omitidas equivalem a listas vazias. Cada registro enviado deve estar completo conforme as tabelas abaixo. Campos desconhecidos geram erro.

## Chaves e referências

Cada registro tem um `id` estável em sua lista, de até 96 caracteres, com letras ASCII minúsculas e números em grupos separados por hífen. Use a mesma chave para atualizar o mesmo registro. Por exemplo, o modelo `exemplo-vetor` tem a versão `exemplo-vetor-g1-2026-10-manual-base`. A chave da versão identifica uma configuração comercial brasileira. Reserve outra chave quando geração, ano-modelo, motor, câmbio ou acabamento distinguirem uma variante.

As referências podem apontar para registros no lote ou na revisão atual. O importador verifica também a unicidade de marca e modelo, e da combinação modelo, geração, ano-modelo, motor, câmbio e acabamento. O dry-run e os índices usam a mesma função de comparação do PostgreSQL, com normalização Unicode NFC e minúsculas conforme a configuração do banco. A regra também vale para região de preço e protocolo de energia ao verificar seleções concorrentes. A comparação preserva a grafia original na revisão.

| Lista | Campos além de `id` |
| --- | --- |
| `models` | `make` e `name`, textos com marca e nome comercial. |
| `versions` | `modelId` referencia `models`. `generation`, `engine`, `transmission` e `trim` são textos comerciais. `modelYear` é um inteiro de 1886 a 9999. `active` é booleano. |
| `sources` | `kind` é `manufacturer`, `inmetro`, `fipe`, `dealer`, `press` ou `other`. `url` é HTTP(S) sem credenciais. `title` e `publisher` identificam o documento e quem o publicou. Use outro ID para uma nova URL de origem. |
| `media` | `versionId` e `sourceId` referenciam `versions` e `sources`. `kind` é `photo`, `cover` ou `glb`. `url` é HTTP(S) sem credenciais. `active` é booleano. `reviewStatus` segue os estados da evidência. `compatibilityNotes` é texto opcional, nulo por padrão. Vincule um arquivo compartilhado por meio de um registro para cada versão compatível. |

Textos curtos aceitam até 120 caracteres. Títulos, localizações, valores brutos, variante, metodologia, condições e notas aceitam até 2.000. URLs aceitam até 2.048. O mercado das versões é o Brasil. Na curadoria do MVP, confira o recorte de ano-modelo 2026 ou 2027 e a cobertura dos campos obrigatórios. [RD-04](https://github.com/gabrielcrzojo/RecomenDrive/issues/4)

## Evidências

Cada registro de `evidence` descreve uma observação de um campo de uma versão. Use IDs diferentes para fontes, regiões, datas, protocolos ou medições concorrentes. Para corrigir ou revisar uma observação, mantenha seu ID, versão, campo e fonte. As revisões anteriores conservam a observação original.

| Campo | Tipo e significado |
| --- | --- |
| `versionId`, `sourceId` | Chaves de `versions` e `sources`. |
| `field` | Campo do [dicionário][campos]. |
| `location`, `variant` | Página, título de seção, linha ou posição na fonte e identificação da variante que a fonte descreve. |
| `market`, `modelYear` | `BR` e ano-modelo igual ao da versão vinculada. |
| `referenceDate`, `collectedDate` | Datas no formato `AAAA-MM-DD`. A coleta é obrigatória. A referência é opcional, exceto para preço. |
| `rawValue`, `rawUnit` | Texto original e sua unidade, quando houver. `rawValue` é obrigatório para qualquer estado comprovado. |
| `normalizedValue`, `normalizedUnit` | Texto, número, booleano ou nulo conforme o campo e o estado. Preço usa `amountCents`. Cada campo medido tem unidade normalizada mesmo quando o valor é nulo. |
| `methodology`, `condition` | Texto sobre o método de medição ou normalização. Informe a condição para potência, velocidade máxima e 0–100 quando houver valor conhecido. |
| `valueState` | `known`, `unknown`, `not_applicable`, `optional` ou `absent`. `optional` e `absent` são estados de equipamento. |
| `reviewStatus`, `selected`, `reviewNote` | Estado `pending`, `verified` ou `rejected`. `selected` é booleano, com padrão `false`. Use `reviewNote` para registrar a justificativa da seleção ou do conflito. |
| `priceType`, `amountCents`, `region` | Somente para `price`. Tipo `list` (tabela zero-quilômetro), `fipe` ou `offer`. Preço conhecido é inteiro positivo em centavos de BRL, até 2.147.483.647. Informe a região da observação quando aplicável, por exemplo `SP`. Região nula indica referência sem recorte regional. |
| `fuel`, `cycle`, `protocol` | Obrigatórios para `consumption` e `range`. Combustível `gasoline`, `ethanol`, `diesel`, `electricity`, `natural_gas` ou `hydrogen`. Ciclo `city`, `highway`, `combined` ou `other`. Identifique método e edição no protocolo, por exemplo `PBEV 2026`. |

Campos opcionais de evidência usam nulo quando omitidos, com exceção de `selected`. Use nulo para um valor desconhecido, seja pela ausência de observação ou por uma evidência `unknown`. Os estados `not_applicable`, `optional` e `absent` também usam valor normalizado nulo e exigem comprovação no valor bruto. Em `isofix`, `known` com valor `true` comprova equipamento de série.

Selecione apenas evidências verificadas e com aplicabilidade ou valor comprovado. Pode haver uma seleção por versão e campo, por versão, tipo de preço e região, ou por versão, campo de energia, combustível, ciclo, unidade e protocolo. Ao trocar uma seleção, envie a seleção antiga com `selected: false` no mesmo lote. Preserve o teste de imprensa e preserve a ficha de fábrica como observações próprias, cada uma com sua condição e fonte.

### Dicionário de campos

| `field` | Valor e unidade normalizados quando aplicável |
| --- | --- |
| `make`, `model`, `generation`, `engine`, `transmission`, `trim` | Texto. Uma seleção deve corresponder à identidade comercial do modelo ou da versão. |
| `model_year` | Inteiro. Uma seleção deve corresponder ao ano-modelo da versão. |
| `availability` | `available`, `discontinued` ou `announced`. |
| `body_style` | `hatchback`, `sedan`, `suv`, `pickup`, `wagon`, `van`, `coupe`, `convertible` ou `other`. |
| `transmission_type` | `manual`, `automatic`, `cvt`, `automated`, `dual_clutch` ou `single_speed`. |
| `propulsion` | `combustion`, `hybrid`, `plug_in_hybrid`, `battery_electric` ou `fuel_cell`. |
| `energy_carrier` | Um dos valores de `fuel`, ou `flex`, `gasoline_electricity`, `ethanol_electricity`, `flex_electricity` ou `diesel_electricity`. |
| `seats`, `isofix` | Inteiro positivo e booleano `true`, respectivamente. |
| `payload`, `trunk` | Número não negativo, em `kg` para carga útil e `L` para porta-malas. |
| `length`, `width`, `height`, `wheelbase` | Número positivo em `mm`. |
| `power`, `top_speed`, `zero_to_hundred` | Número positivo em `kW`, `km/h` ou `s`, respectivamente. |
| `price` | Valor em `amountCents` com moeda implícita BRL. `normalizedValue` e `normalizedUnit` ficam nulos. |
| `consumption` | Número positivo em `km/L`, `L/100km`, `km/kWh`, `Wh/km`, `kWh/100km`, `MJ/km`, `km/kg`, `kg/100km`, `km/m³` ou `m³/100km`. |
| `range` | Número positivo em `km`. |

Campos textuais, booleanos e contagens usam `normalizedUnit: null`. Para comparações de energia, preserve combustível, ciclo, unidade e protocolo e verifique a comparabilidade antes de usar os valores.

## Trabalho e publicação

O arquivo de curadoria permanece como dado de trabalho até uma aplicação bem-sucedida. O dry-run lê a revisão atual, combina os registros em memória e verifica o mesmo contrato da aplicação, em uma transação somente leitura. Erros apontam o arquivo, a posição do registro na lista (a partir de zero), o campo e o motivo.

A aplicação combina o lote com a revisão atual por chave estável e grava uma nova cópia completa do catálogo. O ponteiro da publicação muda na mesma transação após gravar todos os registros. Versões e mídias omitidas mantêm o estado anterior. Para desativar, reenvie o registro completo com `active: false`. Mídia efetivamente ativa exige o próprio vínculo ativo e a versão ativa. Um vínculo ativo precisa estar verificado.

Os leitores usam a revisão no ponteiro de publicação, versões ativas e evidências verificadas e selecionadas. Na busca brasileira, o preço de orçamento vem de uma observação `list` com valor conhecido. A busca prefere a região `BR` quando há valor e recorre ao preço sem região quando falta esse valor. Evidências pendentes, rejeitadas ou concorrentes permanecem disponíveis para auditoria na exportação administrativa.

A revisão tem um ID escolhido pelo operador e um hash do lote validado. Reimportar o mesmo conteúdo com o mesmo ID preserva os dados e o ponteiro atual. A ordem dos registros e a formatação do JSON podem variar. O mesmo ID com conteúdo diferente gera erro. A exportação leva o ID, a revisão anterior e o horário de publicação, além dos registros e suas fontes. Para usar a exportação como base de um lote, copie `schemaVersion` e as listas necessárias.

<!-- #endregion contrato -->

[campos]: #dicionário-de-campos
