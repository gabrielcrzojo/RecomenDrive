# Proteção e operação da demo · RD-18

O [PR #42](https://github.com/gabrielcrzojo/RecomenDrive/pull/42) implementa a [issue #37](https://github.com/gabrielcrzojo/RecomenDrive/issues/37). Em 25/12/2026, a Preview usou o plano gratuito da Groq e a revisão `rd-14-preview-2`. A RD-19 recebe a política validada em Preview e os tetos candidatos para Production.

## Configuração por ambiente

| Ambiente | Busca textual | Por cliente em 60 s | Groq global em 60 s e 24 h |
| --- | --- | --- | --- |
| Local e CI, teste da rota | Chave fictícia, transporte simulado | 2 | 3 e 4 |
| CI, navegador | Chave fictícia, transporte simulado | 100 | 100 e 200 |
| Preview isolada, ensaio | Desligada até autorização, depois `true` | 2 | 1 e 4 |
| Preview, série da RD-16 | Híbrido após confirmação | 40 | 1 e 10 |
| Production | `AI_ENABLED=false` | 2 | 1 e 20 |

Cada ambiente usa sua própria branch PostgreSQL. Todas as instâncias e deploys ativos de um ambiente devem compartilhar a mesma política e o mesmo segredo. A política considera que Preview, Production e avaliações podem compartilhar a organização. Os scripts de avaliação chamam o adaptador fora da rota HTTP e precisam de uma janela reservada.

### Cotas e margem

Em **25/12/2026**, às 16h BRT, a consulta ao [painel da organização](https://console.groq.com/settings/limits) confirmou os quatro limites de `openai/gpt-oss-20b` do plano gratuito. O único projeto listado herda os valores da organização e [não tem limites personalizados](https://console.groq.com/settings/project/limits). A tabela registra a capacidade confirmada e o orçamento proposto para cada ambiente.

| Limite | Organização | Production | Preview da RD-16 | Reserva da organização |
| --- | ---: | ---: | ---: | ---: |
| RPM · requisições por minuto | 10 | 1 | 1 | 9 |
| RPD · requisições por dia | 100 | 20 | 10 | 70 |
| TPM · tokens por minuto | 8.000 | 5.000 | 5.000 | 3.000 |
| TPD · tokens por dia | 200.000 | 100.000 | 50.000 | 50.000 |

O [painel de uso](https://console.groq.com/settings/organization/usage) com todos os projetos mostrou sete requisições do modelo em 25/12 UTC, todas atribuídas a uma única chave de Preview. O total coincide com a sondagem direta e as seis reservas externas da Preview. O painel indicou zero chamadas pelo Playground no mês. O histórico de dezembro inclui atividade em outros dias e no modelo 120B. A consulta tem atraso de até 15 minutos.

O gráfico diário do 20B mostrou aproximadamente 9,6 mil tokens, com 4,1 mil de entrada em cache, 4,3 mil de entrada sem cache e 1,1 mil de saída. Os valores são arredondados. A Groq exclui o cache da cota, o que dá cerca de 5,4 mil tokens contabilizáveis no dia. O saldo de 93 requisições informado pela última chamada confere com o painel. [Regras de contabilização](https://console.groq.com/docs/rate-limits)

**Use uma única origem de chamadas externas por minuto.** Os tetos de minuto são compartilhados por agendamento. Durante a série da Preview ou a avaliação direta, desligue a IA pública e aguarde 61 s desde a última chamada. Use o mesmo orçamento de Preview para o ensaio reduzido e para a série. Se houver outro consumidor na organização, confirme o saldo antes do ensaio. A reserva diária cobre outros usos e imprevistos. Recalcule a política se houver cotas separadas de entrada e saída.

A API aceita até 4.096 bytes e 500 pontos de código na frase. O ensaio local com `tiktoken` 0.14.0 e `o200k_harmony` contou o JSON enviado ao transporte simulado, incluindo instruções, mensagem e schema. Com 500 caracteres de controle, foram 8.178 bytes e 3.153 tokens. Com 500 pontos de código de quatro bytes, foram 3.153 tokens na amostra mais longa. A saída permite até 450 tokens. A reserva de 5.000 deixa 1.397 tokens de folga sobre essas amostras para o formato interno do provedor e variações da entrada.

Em 25/12/2026, uma sondagem real com 500 caracteres confirmou pelos cabeçalhos da API **100 RPD e 8.000 TPM**. A Groq respondeu HTTP 200 em 588 ms, com 1.287 tokens de entrada e 150 de saída. O saldo era de 99 chamadas e 6.263 tokens. [Significado dos cabeçalhos](https://console.groq.com/docs/rate-limits#rate-limit-headers)

O orçamento em tokens é uma estimativa. O controle aplica os tetos de chamadas do PostgreSQL. Confira o consumo no painel e o saldo nos logs da Groq. Se o uso medido ultrapassar a reserva ou o saldo ficar insuficiente, desligue a integração e revise a política antes da próxima rodada.

## Instalação e ajuste

1. Na branch do ambiente, o administrador executa uma vez o [SQL da RD-18](https://github.com/gabrielcrzojo/RecomenDrive/blob/main/scripts/rd18-limits.sql) com uma credencial de manutenção. Use `psql "$DATABASE_URL_UNPOOLED" -v ON_ERROR_STOP=1 -f scripts/rd18-limits.sql`. O proprietário da função precisa de acesso às tabelas de controle. A instalação começa sem política.
2. Conceda ao papel de execução de `DATABASE_URL` apenas o acesso abaixo, substituindo `app_runtime` pelo papel real. Mantenha a leitura do catálogo. Confira os privilégios com o papel da aplicação antes do deploy.
3. Com a política aprovada, grave os três tetos em uma única operação. O exemplo abaixo configura o ensaio reduzido. Para a série da RD-16, use `(40, 1, 10)`. Para Production, use `(2, 1, 20)` após a aprovação. A atualização preserva as reservas válidas e passa a valer na próxima admissão.

```sql
GRANT USAGE ON SCHEMA demo_limits TO app_runtime;
GRANT EXECUTE ON FUNCTION demo_limits.admit(bytea, bigint) TO app_runtime;

INSERT INTO demo_limits.policy (per_client, per_minute, per_day)
VALUES (2, 1, 4)
ON CONFLICT (singleton) DO UPDATE SET
  per_client = EXCLUDED.per_client,
  per_minute = EXCLUDED.per_minute,
  per_day = EXCLUDED.per_day;
```

4. Na Vercel, configure `GROQ_API_KEY`, `AI_LIMIT_SECRET` e `DATABASE_URL` como **Sensitive** no servidor. Gere um segredo aleatório de pelo menos 32 bytes por ambiente. Restrinja Preview à branch autorizada. Defina `GROQ_MODEL=openai/gpt-oss-20b`, `AI_INTERPRETER=hybrid` e, após a autorização, `AI_ENABLED=true`. Gere um novo deploy. Para desenvolvimento local, siga o mesmo procedimento no banco descartável e use o arquivo de ambiente ignorado pelo Git.

### Como a admissão funciona

A API valida o JSON e o contrato primeiro. Em modo textual habilitado, identifica o cliente pelo IP da plataforma, via `ipAddress` da Vercel. Fora da Vercel, o servidor local trata todos como um único cliente. O HMAC usa o minuto UTC e o IP normalizado. A chave muda a cada minuto. A primeira admissão do minuto seguinte limpa as linhas vencidas. O PostgreSQL confere o minuto antes de aceitar a chave. [Cabeçalhos da Vercel](https://vercel.com/docs/headers/request-headers)

Com `AI_ENABLED=true`, as regras locais consomem apenas uma vaga do cliente, inclusive na busca nominal e nos esclarecimentos. No híbrido, a ausência de chave Groq permite testar as regras sem chamadas externas. O segredo e a política de admissão continuam obrigatórios. Para a Groq, uma segunda admissão reserva uma tentativa global, inclusive quando o provedor falha. A função bloqueia a linha da política durante cada decisão e conta as reservas dos últimos 60 segundos e 24 horas. A tabela de reservas contém apenas horários. Em teste local, o papel restrito executou a função sem privilégios de alteração da política ou de leitura dos identificadores. O modo manual consulta o catálogo diretamente.

Cada controle tem até 1,5 s para adquirir a conexão e concluir a admissão, dentro do prazo de 4,5 s da rota. Após a aquisição, a consulta dispõe de até 750 ms do tempo restante. A aplicação calcula a janela do cliente nesse momento e cancela a operação se o prazo já tiver expirado. Ausência de política, segredo, IP confiável, erro do banco ou demora devolvem `ai_unavailable`. Uma reserva cujo retorno chegou tarde pode ocupar uma vaga até expirar. A API só inicia o transporte após confirmar a admissão. O limite do provedor continua em 4 s. [Contrato da rota](./contrato-busca.md#saida-estruturada-da-groq-na-rd-08)

## Ensaio local

Em 25/12/2026, o teste usou Node 24.24.0, PostgreSQL 17.12 descartável, dois processos Next.js e transporte simulado. A suíte também iniciou processos com regras locais e IA desligada. Para repetir, configure `TEST_DATABASE_URL` conforme o README, compile a aplicação e execute `node --test tests/text-limits.integration.test.ts` e `pnpm test:e2e`.

| Cenário | Resultado observado |
| --- | --- |
| Mesmo JSON UTF-8 com espaços até 4.096 e 4.097 bytes | 200 e 400 `invalid_request`, respectivamente |
| Cliente com N = 2, alternando processos | 200, 200, 429 `rate_limited` |
| Dois pedidos simultâneos na última vaga global | Um 200 e um 429. Três tentativas no total |
| Outro cliente com o teto global cheio | 429 antes do transporte. A regra local ainda respondeu 200 |
| Reservas envelhecidas em 61 s e 25 h no banco de teste | Nova admissão após cada janela. A quarta reserva bloqueou a quinta no teto diário |
| HTTP 429 da Groq simulada | 429 `rate_limited` com uma tentativa |
| Política ausente, IP inválido, bloqueio do controle ou IA desligada | 503 `ai_unavailable` |
| Manual após falha textual | 200, revisão `rd-04-amostra-br-2`, versão `vw-polo-g6-2026-mpi-m5-track` |

Em uma rodada separada com teto de uma chamada por cliente e uma reserva global por minuto, o PostgreSQL recusou a segunda tentativa de cada tipo e voltou a admitir ambas após 60.280 ms.

Respostas sanitizadas da rota, com o sucesso manual reduzido à revisão e ao ID da versão.

```json
[
  {"http":400,"body":{"status":"error","code":"invalid_request"}},
  {"http":429,"body":{"status":"error","code":"rate_limited"}},
  {"http":503,"body":{"status":"error","code":"ai_unavailable"}},
  {"http":200,"body":{"status":"ok","revision":"rd-04-amostra-br-2","results":[{"versionId":"vw-polo-g6-2026-mpi-m5-track"}]}}
]
```

O teste HTTP conferiu a ausência da frase marcadora, da chave de teste, do segredo e do IP nos logs e nas respostas. A URL do banco também estava ausente dos logs. A busca em 26 arquivos de `.next/static` encontrou zero ocorrências dos marcadores, dos nomes das variáveis sensíveis e dos valores presentes no ambiente local. O Chromium confirmou a preservação da frase e o acesso aos filtros. [Teste de integração](https://github.com/gabrielcrzojo/RecomenDrive/blob/main/tests/text-limits.integration.test.ts)

## Validação na Preview {#validacao-preview}

Em 25/12/2026, o Codex testou o SHA `7b3ad3d` em `gru1` com o navegador integrado. A branch isolada `rd-18-limits-preview` do Neon foi criada a partir do catálogo da RD-14. O papel de execução podia consultar o catálogo e executar a função de admissão. A leitura das chaves de cliente e a alteração da política ficaram restritas à manutenção.

| Cenário | Observação |
| --- | --- |
| [IA desligada](https://recomendrive-lyd719uc3-gabrieldacruzteixeiraojo-6507.vercel.app) | Health 200. A busca textual preservou a frase, abriu os filtros e registrou `ai_unavailable` sem HTTP do provedor. |
| [IA ligada](https://recomendrive-hqn8yz4sa-gabrieldacruzteixeiraojo-6507.vercel.app) | Duas buscas locais concluídas. A terceira atingiu o teto por cliente. Após a virada do minuto, EXT-04 passou e a tentativa seguinte recebeu `rate_limited` global. |
| Manual após as falhas | Com teto de R$ 96.690 e filtros limpos, a revisão `rd-14-preview-2` retornou Mobi, Argo e HB20 por R$ 79.060, R$ 92.990 e R$ 96.140. |
| EXT-04 | A Groq respondeu HTTP 200. A busca manual repetiu Onix Plus Turbo AT, Tera Comfort e Dolphin Mini GL, na mesma ordem e com os mesmos preços. |
| [Inspeção do build](https://vercel.com/gabrieldacruzteixeiraojo-6507/recomendrive/CEmZhXpy2uUgZZfNw57v8vM1QUXG) | O SHA `0cc0be4` executou `pnpm build && node scripts/rd18-inspect-bundle.ts` na Vercel. Os 14 arquivos públicos conferidos tiveram zero ocorrências. O script verifica nomes e valores de variáveis sensíveis, marcadores de credenciais e a frase sintética. |

### Série de 30 buscas

O ensaio usou a ordem da RD-16, com teto de 40 pedidos por cliente e 1 chamada externa por minuto. A medição no navegador integrado começou ao acionar o botão e terminou na leitura da mensagem final. Inclui a automação da interface. O coletor da RD-16 mede o POST até a leitura do corpo. O ensaio de 25/12 usou a interface autenticada da Preview e a correlação por horário, ordem e IDs dos eventos da Vercel.

As 30 buscas terminaram sem falhas. O **p95 foi de 1.273 ms**, na 29ª posição. As regras resolveram 26 pedidos. A Groq respondeu HTTP 200 a EXT-02, EXT-04, EXT-06 e EXT-08 em 434, 595, 371 e 441 ms, respectivamente. A aplicação manteve a revisão `rd-14-preview-2` nos resultados e vazios. [Medições e eventos sanitizados](/rd-18/preview.json)

Após 300.785 ms sem buscas, RD10-02 levou 949 ms. O par simultâneo RD10-02 e EXT-04 levou 320 e 734 ms. A Groq respondeu HTTP 200 em 439 ms para EXT-04. Essas três medições ficam fora do p95. O saldo final informado foi de 93 requisições no dia e 6.356 tokens no minuto. A Preview registrou seis reservas externas. Após o ensaio, a política voltou a dois pedidos por cliente, uma chamada externa por minuto e dez por dia.

O log de `recommendation.limit` mostrou o bloqueio global antes de qualquer chamada ao provedor para aquele ID. A inspeção dos logs verificou ausência da frase marcadora, de credenciais, de endereços IP e do segredo da janela. O MLflow ficou desativado na Preview. O teste local cobre a exportação de traces, inclusive o registro de `recommendation.mode=text` quando o controle por cliente recusa o pedido antes da interpretação.

## Observação e recuperação {#observacao-e-recuperacao}

1. Em Preview autorizada, confira `/api/health` e faça uma busca manual de referência. Guarde revisão, IDs ordenados e preços. Com os limites reduzidos, repita a matriz em uma janela isolada. Use duas origens de rede reais para testar clientes distintos. Comece pelo híbrido para conferir o teto por cliente com uma frase reconhecida localmente. Aguarde a virada do minuto antes de testar o teto global com uma frase que exige Groq. Após cada falha, confirme a frase e o resultado manual de referência.
2. Nos logs da Vercel, filtre por deploy, horário e ID da requisição. `recommendation.limit` registra escopo, decisão e duração. `groq.interpretation` registra modelo, duração, resultado, HTTP do provedor e fingerprint reconhecido. Um 429 local encerra o fluxo antes desse evento. Com os cabeçalhos disponíveis, `remaining.requestsToday` e `remaining.tokensThisMinute` mostram o saldo informado pela Groq. Confira o painel de uso e a latência p95 da rota. Com MLflow habilitado, confira também as etapas e a revisão do catálogo.
3. Use uma frase sintética única. Inspecione a resposta, os arquivos JavaScript servidos ao navegador, os logs e os traces. Procure a frase, IP, identificador, credenciais e URLs de conexão em sessão privada. Registre somente as contagens de ocorrências e os metadados sanitizados. Em caso de exposição, suspenda a integração e rotacione a credencial afetada.
4. Em caso de 429 recorrente, falha do controle ou latência elevada, defina `AI_ENABLED=false` no ambiente afetado e gere novo deploy. Confira o SHA e a URL ativa. Envie o texto e confirme 503 `ai_unavailable`, frase preservada e formulário aberto. Repita a busca manual e compare com a referência. Se o banco estiver indisponível, recupere o catálogo e confirme o health antes do reteste.
5. Após recuperar o controle e confirmar saldo, ajuste a política e reative a IA com novo deploy. Use EXT-04 para confirmar a chamada real com `providerStatus: 200`, revisão e equivalência manual. Na Preview, repita a [série da RD-16](./api-recomendacoes.md#validacao-rd-16) com a política candidata. Confira 30 medições, primeira chamada, par simultâneo e p95 até 3 s. Em Production, repita o smoke na URL pública com a configuração aprovada. Reserve os testes de saturação para a Preview isolada.

### Pendências para a RD-19

A infraestrutura deve instalar a política de Production, conferir os privilégios do papel de execução e repetir o smoke na URL pública. A configuração candidata é `(2, 1, 20)` com `AI_ENABLED=false` até a autorização de release. Antes da ativação, confira o saldo e reserve a janela de uso da organização. [Critérios de release](./planejamento.md#sprint-4)
