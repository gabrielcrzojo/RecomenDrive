# Contribuir com o RecomenDrive

Use a issue para entender o objetivo, o escopo e os critérios de aceite. No mesmo pull request, atualize a documentação que descreve o comportamento, os comandos ou as decisões afetadas pela mudança.

## Onde documentar

| Tipo de alteração | Local |
| --- | --- |
| Instalação, execução, comandos de verificação ou estrutura | README na raiz |
| Requisitos, regras de negócio e decisões de arquitetura | [Requisitos e decisões](./requisitos.md) |
| Entregas, dependências e sequência das sprints | [Planejamento](./planejamento.md), com links para as issues |
| Marcos da entrega e resultados que precisam de histórico | [Diário](./diario.md) |

Mantenha uma referência principal para cada assunto e aponte para ela nos demais documentos. Ao adicionar uma página, inclua um link no [índice](./index.md). Preserve as âncoras explícitas de RF, RNF, BR e ADR mesmo quando renomear um título.

Atualize campos, unidades e estados do catálogo no trecho `contrato` de `data/README.md`. O VitePress inclui esse trecho no site. Confira os links relativos e os exemplos após atualizar o texto. [Dicionário do catálogo](./dicionario-catalogo.md)

Quando a mudança não exigir edição, indique no PR quais referências você conferiu e por que elas seguem corretas.

## O que verificar antes do PR

- Execute a instalação congelada, o lint, a verificação de tipos e os builds da aplicação e da documentação.
- Rode `pnpm test` após o build da aplicação com PostgreSQL 17 de teste. A CI executa o health e o importador em pull requests e pushes para `main`.
- Exercite o comportamento afetado e registre os passos e resultados.
- Confira os links internos. Para referenciar uma seção, use a âncora do título publicado.
- Vincule a issue e liste os documentos alterados ou conferidos. Registre eventuais verificações pendentes.

### Testes de navegador

A CI roda a suíte Playwright com Chromium sobre a aplicação compilada e PostgreSQL 17 de teste. Em 320 px a suíte verifica o fluxo por teclado, da correção de filtros ao retorno do foco após abrir ficha e fonte, comparar, remover uma versão e recuperar uma busca vazia. O servidor da busca textual usa transporte de IA simulado. [Matriz da RD-15](./diario.md#revisao-movel-rd-15) · [RNF-06](./requisitos.md#rnf-06) · [Guia oficial do Next.js](https://nextjs.org/docs/app/guides/testing/playwright)
