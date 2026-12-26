# Sprint 1

A [preparação da produção 3D](./producao-3d.md) pode avançar em paralelo com o catálogo. A triagem da [RD-05](https://github.com/gabrielcrzojo/RecomenDrive/issues/5) usa as versões e os IDs da [RD-04](https://github.com/gabrielcrzojo/RecomenDrive/issues/4). A normalização e o showroom entram na Sprint 3.

- [RD-01 — Aplicação, CI e documentação](https://github.com/gabrielcrzojo/RecomenDrive/issues/1)
- [RD-02 — Banco e health](https://github.com/gabrielcrzojo/RecomenDrive/issues/2) depende da base da aplicação.
- [RD-03 — Schema e importação do catálogo](https://github.com/gabrielcrzojo/RecomenDrive/issues/3) depende da RD-02 e entrega o [contrato de curadoria e os comandos de manutenção](./catalogo.md).
- [RD-04 — Amostra e fontes](https://github.com/gabrielcrzojo/RecomenDrive/issues/4) depende do contrato da RD-03 e entrega o [relatório da amostra e os IDs das versões](./amostra-catalogo.md).
- [RD-05 — Triagem do piloto 3D](https://github.com/gabrielcrzojo/RecomenDrive/issues/5) depende da base da RD-01 e das versões e IDs da amostra da RD-04.

# Sprint 2

O plano v1.2 prevê busca textual e manual sobre a amostra da RD-04, com 24 horas de trabalho e 6 horas de reserva.

- **[RD-06 — Contrato e fixtures](https://github.com/gabrielcrzojo/RecomenDrive/issues/13).** Depende de RD-03 e RD-04. O [contrato de busca](./contrato-busca.md) registra os esquemas, exemplos e decisões de elegibilidade.
- **[RD-07 — Consulta, ranking e razões](https://github.com/gabrielcrzojo/RecomenDrive/issues/14).** Depende de RD-06. Usa SQL para elegibilidade e TypeScript para ordenação e explicação determinística.
- **[RD-08 — Adaptador Groq](https://github.com/gabrielcrzojo/RecomenDrive/issues/15).** Depende de RD-06. Integra GPT-OSS 20B com flag, chave apenas no servidor, saída validada, timeout e falhas tipadas. Preserva a busca manual quando a integração está indisponível.
- **[RD-09 — Formulário e resultados](https://github.com/gabrielcrzojo/RecomenDrive/issues/16).** Depende de RD-07 e RD-08. Integra busca textual, filtros editáveis, fontes e busca manual.
- **[RD-10 — Avaliação inicial e documentação da API](https://github.com/gabrielcrzojo/RecomenDrive/issues/17).** Depende de RD-09. O guia da API reúne o corpus de 24 pedidos rotulados, o contrato e as evidências.

As cinco entregas foram integradas à `main`. O smoke integrado com Groq real na Preview passou em 21/12/2026, incluindo equivalência com a busca manual, correção e recuperação com IA desligada. A aferição de p95 segue na RD-16. [Avaliação da RD-10](./api-recomendacoes.md#reproduzir-a-avaliacao) · [Evidência da Preview](./diario.md#smoke-integrado-preview-rd-10)

# Sprint 3

O plano v1.2 reserva 24 horas de trabalho e 6 de reserva para ampliar o acervo, comparar versões e visualizar um modelo importado em 3D. A RD-11 começa sobre `rd-04-amostra-br-2`, com a amostra e o corpus da RD-10 como referência de regressão. [Amostra e validação](./amostra-catalogo.md#validacao-da-revisao) · [Avaliação da RD-10](./api-recomendacoes.md#reproduzir-a-avaliacao)

| Entrega | Depende de | Evidência de aceite |
| --- | --- | --- |
| **[RD-11 · Ampliar catálogo e marcadores](https://github.com/gabrielcrzojo/RecomenDrive/issues/24)** | RD-04 e RD-10 | Nova revisão com alvo de 12 modelos e 16 versões, piso de 10 e 14 e cobertura de hatch, SUV, sedã, elétrico e picape. Cada versão deve ter identidade, preço de tabela verificado, data e fonte. Registre marcadores de desempenho quando comprovados e lacunas no [relatório de curadoria](./ampliacao-rd-11.md). [Reprodução e evidências](./ampliacao-rd-11.md#reproducao-e-evidencias) · [BR-09](./requisitos.md#br-09) |
| **[RD-12 · Ficha e comparação](https://github.com/gabrielcrzojo/RecomenDrive/issues/25)** | RD-09 e RD-11 | Ficha de uma versão e comparação de duas ou três da busca atual. Use `versionId` e a revisão da busca para manter a identidade e a procedência. Mostre unidades, fontes, diferenças de ciclo e nulos em tela estreita. [RF-05](./requisitos.md#rf-05) · [RNF-03](./requisitos.md#rnf-03) · [Capturas e exemplos HTTP](./api-recomendacoes.md#evidencias-da-rd-12) |
| **[RD-13 · Normalizar o GLB importado](https://github.com/gabrielcrzojo/RecomenDrive/issues/26)** | RD-05 e RD-11 | Refinar o GLB importado aprovado como base para o Dolphin Mini GS `byd-dolphin-mini-g1-2027-gs-38-88-kwh`. Entregar exterior fechado, escala e eixos corretos, hash, créditos, direitos, quatro vistas e relatório do validador dentro dos limites de peso e triângulos. [Manifesto de produção](./manifesto-dolphin-mini-gs.md) · [Manifesto da triagem](./triagem-piloto-3d.md#dolphin-mini-·-selecionado-como-base-para-o-gs) · [RNF-04](./requisitos.md#rnf-04) |
| **[RD-14 · Publicar GLB e visualizador](https://github.com/gabrielcrzojo/RecomenDrive/issues/27)** | RD-12 e RD-13 | Pôster e GLB vinculados à versão, abertura explícita, rotação, créditos e recuperação por imagem. Na Preview, capture a rede para verificar zero transferência de GLB antes da abertura. [Comandos de publicação](./producao-3d.md#showroom-na-preview) · [Rede e rotação emulada](./diario.md#publicacao-rd-14) |
| **[RD-15 · Revisar experiência móvel e documentação](https://github.com/gabrielcrzojo/RecomenDrive/issues/28)** | RD-14 | Testes com teclado e celular e evidências ligadas à revisão. Dicionário, fluxos de catálogo e de mídia e ADRs 04 e 05 acessíveis no site estático. Aceite funcional do mantenedor com [ressalva para a Sprint 4](#sprint-4). [Matriz do dia 15](./diario.md#revisao-movel-rd-15) · [RNF-03](./requisitos.md#rnf-03) · [RNF-08](./requisitos.md#rnf-08) |

Na RD-11, aplique o [fluxo de manutenção](./catalogo.md) em banco isolado, com dry-run antes de publicar. Confira a exportação da nova revisão e a preservação dos IDs e da revisão anterior. Repita as buscas manuais sobre a revisão ampliada com expectativas revisadas. O corpus da RD-10 continua fixado em `rd-04-amostra-br-2` para permitir comparação histórica.

No início da RD-13, confira a disponibilidade do teste gratuito do Rodin para a rodada experimental e as condições de prévia, exportação e uso no piloto. O trabalho de refinamento parte do original já triado. [Planos do Rodin](https://hyper3d.ai/pricing?lang=en) · [Guia de produção 3D](./producao-3d.md#geradores-3d)

# Sprint 4

O plano v1.2 reserva 24 horas de trabalho e 6 horas de revisão e imprevistos para avaliar, publicar e documentar a demo.

## Entrada na Sprint 4 {#entrada-sprint-4}

As cinco entregas da Sprint 3 estão na `main`. A RD-15 recebeu aceite funcional com duas verificações transferidas para a Sprint 4. O mantenedor deve anexar, antes da publicação da demo na RD-19, o registro de rede sanitizado em aparelho físico com cache frio e a evidência de bloqueio e recuperação do GLB. A preparação local da RD-16 pode começar com o catálogo e o corpus publicados. [Revisão técnica](./diario.md#preparacao-sprint-4) · [Tutorial no iPhone](./diario.md#capturar-rede-no-iphone) · [PR da RD-15](https://github.com/gabrielcrzojo/RecomenDrive/pull/33)

| Entrega | Depende de | Critérios e evidências |
| --- | --- | --- |
| **[RD-16 · Suíte de release e avaliação real](https://github.com/gabrielcrzojo/RecomenDrive/issues/35)** | RD-10 a RD-15 | CI e E2E verdes. Corpus com pelo menos 22/24 interpretações corretas, todos os obrigatórios suportados preservados nos casos claros e zero violações na consulta. Medir p95 em pelo menos 30 buscas representativas na Preview, com alvo de 3 s e registro separado da primeira chamada e de duas simultâneas. [Avaliação e corpus](./api-recomendacoes.md#validacao-rd-16) · [RNF-01](./requisitos.md#rnf-01) · [RNF-02](./requisitos.md#rnf-02) |
| **[RD-17 · Testes com usuários e correções](https://github.com/gabrielcrzojo/RecomenDrive/issues/36)** | RD-16 | Observar duas a três pessoas quando disponíveis nas tarefas de preço, comparação e 3D. Registrar a amostra real e os problemas por gravidade e corrigir bloqueios. [Matriz da RD-17](./diario.md#matriz-rd-17) · [Correção da busca textual](./diario.md#busca-textual-rd-17) · [RF-04](./requisitos.md#rf-04) · [RF-05](./requisitos.md#rf-05) · [RF-06](./requisitos.md#rf-06) |
| **[RD-18 · Proteção e operação da demo](https://github.com/gabrielcrzojo/RecomenDrive/issues/37)** | RD-14 e RD-16 | Configurar limite de chamadas, observar cotas e latência e demonstrar resposta 429 e modo manual com IA desligada. Conferir a ausência de credenciais e texto bruto nos logs e registrar o procedimento de operação. [Operação e evidências](./operacao-demo.md) · [RF-08](./requisitos.md#rf-08) · [RNF-05](./requisitos.md#rnf-05) |
| **[RD-19 · Deploy e smoke](https://github.com/gabrielcrzojo/RecomenDrive/issues/38)** | RD-16 a RD-18 | Concluir o reteste físico da RD-15 antes de publicar a demo. Exportar o catálogo, ensaiar a recuperação em Preview, aplicar migração compatível e validar health, texto, manual, comparação e GLB na URL pública. Registrar URL, commit e revisão. [Matriz e decisão](./diario.md#rd-19) · [Recuperação do catálogo](./catalogo.md#recuperacao) · [RNF-07](./requisitos.md#rnf-07) |
| **[RD-20 · Documentação e portfólio](https://github.com/gabrielcrzojo/RecomenDrive/issues/39)** | RD-15 e RD-19 | Finalizar README, histórico, ADRs e evidências. Validar build e links em clone limpo e registrar a tag e a URL ou o artefato estático conforme a visibilidade permitida. [Fechamento e evidências](./diario.md#fechamento-rd-20) · [Guia de contribuição](./contribuicao.md) · [RNF-08](./requisitos.md#rnf-08) |
