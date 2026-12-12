# API de recomendações

Envie JSON UTF-8 a `POST /api/v1/recommendations`. O modo `text` recebe `query` em português e depende do intérprete. O modo `manual` recebe `filters` e consulta diretamente a mesma revisão publicada. A resposta de sucesso inclui o ID dessa revisão, os filtros aplicados e até três versões em ordem, com preço de tabela nacional em centavos, data e fonte. Cada motivo também identifica sua fonte. [ADR-02](./requisitos.md#adr-02) · [ADR-03](./requisitos.md#adr-03) · [Fontes da revisão rd-04-amostra-br-2](./amostra-catalogo.md)

O corpo admite até 4.096 bytes e o texto de 1 a 500 pontos de código após remover espaços das extremidades. Campos extras invalidam o pedido. O teto em centavos é inclusivo, carga útil é medida em kg e lugares em unidades. Até três prioridades distintas mantêm a ordem informada. Consulte a tabela completa de campos, limites e enumerações e as regras de comparação. [Entrada](./contrato-busca.md#entrada) · [Ordenação](./contrato-busca.md#consulta-e-ordenacao-da-rd-07)

## Reproduzir pelo terminal

Use a aplicação iniciada conforme o README, com a revisão curada publicada. O exemplo textual exige Groq habilitada ou o servidor de testes com transporte simulado. O comando imprime o corpo completo e o status HTTP.

```sh
api=http://localhost:3000/api/v1/recommendations
buscar() { curl -sS -w '\nHTTP %{http_code}\n' -H 'Content-Type: application/json' --data "$1" "$api"; }
buscar '{"mode":"manual","filters":{"maxPriceCents":9669000}}'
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

Para cobertura parcial, a API retorna os confirmados e conta versões indeterminadas em `coverage.unverifiedVersions`. No vazio por lacuna o código é `insufficient_coverage`. As outras perguntas tratam de conflito e exigência sem filtro. Em 429 (`rate_limited`) ou 503 (`ai_unavailable`), reenvie pelo modo manual. Em 503 com `catalog_unavailable`, verifique a publicação e a conexão. [Estados, códigos e formato das respostas](./contrato-busca.md#respostas-e-exemplos-offline)

## Reproduzir a avaliação

Com Node 24, dependências instaladas e `TEST_DATABASE_URL` apontando para um PostgreSQL 17 de teste com permissão de criar bancos, rode na raiz:

```sh
pnpm --silent pilot:evaluate mock
# Com GROQ_API_KEY autorizada no ambiente:
pnpm --silent pilot:evaluate groq
```

O avaliador cria um banco vazio, aplica as migrações, importa apenas a amostra brasileira e remove o banco no fim. O modo Groq usa o adaptador do servidor, o modelo configurado em `GROQ_MODEL` (padrão `openai/gpt-oss-20b`) e pausa entre blocos de dez chamadas. O mock usa o repertório fixo da RD-06.

Cada linha do [corpus rotulado](/rd-10/corpus.json) identifica o pedido e justifica os critérios. Em `filters`, cada chave exceto `priorities` é um obrigatório explícito. A lista de prioridades segue a ordem do pedido. O avaliador compara presença e valor de cada campo, ordem da lista e código de pergunta. Um erro conta como divergência. Nos casos claros, conta também quantos obrigatórios chegaram com o valor correto. Na consulta independente, envia os filtros do rótulo pelo modo manual e compara revisão, IDs ordenados e código de cobertura. Cada versão fora da lista completa de elegíveis conta como violação.

As metas são 22/24 interpretações, 100% dos obrigatórios dos casos claros e zero violações nas versões retornadas. Os cenários operacionais usam comandos separados do corpus: `node --test tests/recommendations.test.ts tests/groq-transport.test.ts` e `pnpm test:e2e`. [Resultados e evidências da Preview](./diario.md#avaliacao-rd-10)
