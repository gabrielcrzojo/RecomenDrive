# Requisitos e decisões do plano v1.2

## RF-01 · Busca textual. {#rf-01}

Extrair nomes de veículos, requisitos e preferências de uma frase. Pedir esclarecimento quando faltar um critério útil. Exibir os critérios interpretados e permitir correção antes de uma nova busca.

## RF-02 · Busca manual. {#rf-02}

Aceitar modelo ou versão, teto de preço, câmbio, carroceria, propulsão, lugares mínimos, carga útil mínima e ISOFIX de série. A edição usa o mesmo motor que atende à busca textual.

## RF-03 · Esclarecimento. {#rf-03}

Solicitar esclarecimento para parcela sem teto total, conflito ou requisito obrigatório fora do contrato. Preservar a distinção entre falta de cobertura e zero elegíveis.

## RF-04 · Resultado. {#rf-04}

Mostrar zero a três versões com identificação, preço, data, fonte e justificativa baseada em fatos. Quando vazio, mostrar critérios e permitir ajustes.

## RF-05 · Comparação e ficha. {#rf-05}

Comparar duas ou três versões da busca atual. Uma versão abre sua ficha. Mostrar marcadores, unidades, fontes e ausência de dados. Adotar seções de desempenho, economia, espaço e equipamentos.

## RF-06 · Showroom. {#rf-06}

Carregar o GLB sob demanda, oferecer rotação e manter capa, foto ou placeholder recuperável. Mostrar 3D apenas quando publicado e compatível.

Todos os modelos do projeto representam exclusivamente o exterior do veículo fechado. Priorizar a fidelidade da carroceria e dos detalhes externos da versão. A parte inferior pode receber acabamento mínimo. [Padrão de produção](./producao-3d.md#escopo-dos-modelos)

## RF-07 · Importação. {#rf-07}

Validar lote com dry-run, indicar linha e motivo de erro, importar de forma transacional e repetir sem duplicatas. Permitir desativar versões e mídia.

## RF-08 · Falhas. {#rf-08}

Diferenciar entrada inválida, esclarecimento, vazio, limite, falha de IA e falha de catálogo. Preservar o texto digitado ao abrir o modo manual.

## RF-09 · Documentação estática. {#rf-09}

Navegar por requisitos, regras, ADRs, arquitetura, dados, sprints, diário e evidências. Usar URLs estáveis nas seções e registrar a revisão correspondente ao MVP.

## BR-01 · Identidade. {#br-01}

Recomendar versão comercial e ano-modelo para o mercado brasileiro. Conciliar geração, motor, câmbio e acabamento quando afetarem a ficha ou a mídia.

## BR-02 · Orçamento. {#br-02}

Teto inclusivo em centavos. Quando a pessoa informa tetos por carroceria, cada versão é comparada ao teto da própria carroceria. Um teto global informado também se aplica. Usar preço de tabela selecionado na revisão publicada, com data, fonte e região quando aplicável. Mostrar o valor efetivamente filtrado. FIPE e ofertas ficam em campos distintos. A busca do MVP exige preço de tabela nacional verificado, inclusive quando o pedido omite o teto. [Decisões de elegibilidade](./contrato-busca.md#decisoes-aprovadas-para-a-rd-07)

## BR-03 · Obrigatórios. {#br-03}

Aplicar todos os filtros comuns por AND. Nas buscas com tetos por carroceria, a versão precisa atender a uma alternativa inteira, que inclui a carroceria, o teto e o tipo de câmbio quando informado, além dos filtros comuns. Valor nulo não comprova atendimento, inclusive em exclusões. A dispensa de um requisito deixa a opção livre. Pedido obrigatório fora do contrato pede esclarecimento. Flexibilização depende de ação explícita. O [contrato de busca](./contrato-busca.md#decisoes-aprovadas-para-a-rd-07) fixa os tipos que atendem ao pedido de automático e a disponibilidade exigida.

## BR-04 · Preferências. {#br-04}

Ordenam elegíveis. “Porta-malas grande” permite ordenar por litros. “Pelo menos 400 L” precisa de esclarecimento no MVP, pois o contrato inicial não oferece esse filtro numérico. A menção a crianças não impõe ISOFIX nem lugares. Conforto e esportividade sem medidas verificáveis pedem esclarecimento.

## BR-05 · Comparabilidade. {#br-05}

Separar litros de porta-malas de carga em kg. Consumo só recebe comparação direta no mesmo combustível, ciclo e unidade. Medidas e protocolos diferentes aparecem identificados, com motivo quando a comparação é suspensa.

## BR-06 · Ordem reproduzível. {#br-06}

Até três prioridades, com pesos 3, 2 e 1. Normalizar os valores comparáveis na população elegível e inverter a direção se menor for melhor. Omitir critérios sem dois valores comparáveis. Nulo recebe zero quando o critério é aplicado. Empate por preço conhecido e ID estável.

## BR-07 · Mídia. {#br-07}

Aprovar procedência, direito de servir o arquivo, fidelidade e desempenho antes de publicar. Um GLB pode servir a várias versões mediante vínculo revisado; identificar diferença visual relevante.

## BR-08 · Revisão e lacunas. {#br-08}

Registrar a revisão na resposta e desativar itens retirados. Usar null para desconhecido e distinguir item opcional, não ofertado e não aplicável quando comprovado. A busca informa quantas versões ficaram com elegibilidade indeterminada na revisão consultada. [Cobertura parcial](./contrato-busca.md#decisoes-aprovadas-para-a-rd-07)

## BR-09 · Desempenho. {#br-09}

Velocidade máxima, 0–100 e potência são dados de ficha, com condição e fonte. Velocidade máxima fica informativa no MVP; o sistema não a transforma em nota de segurança ou de adequação.

## RNF-01 · Latência. {#rnf-01}

Alvo p95 até 3 s com a integração ativa, em pelo menos 30 buscas representativas na Preview e dentro das cotas. Registrar primeira chamada e duas simultâneas separadamente. Oferecer saída manual até 5 s, com timeout do backend antes desse limite.

## RNF-02 · Interpretação. {#rnf-02}

Corpus com 24 pedidos rotulados em português. Preservar todos os requisitos explícitos e suportados nos casos claros. Acertar no mínimo 22/24 nos resultados esperados de extração ou esclarecimento. Medir erros do modelo e do SQL separadamente.

## RNF-03 · Acessibilidade. {#rnf-03}

Completar a busca manual e a comparação por teclado e em tela estreita. Foco visível, campos rotulados e mensagem de erro compreensível.

## RNF-04 · Desempenho 3D. {#rnf-04}

Até 4.000.000 bytes por GLB publicado, meta de 120.000 triângulos renderizados e teto excepcional de 150.000 para ativos detalhados com justificativa e evidência comparativa no manifesto (pós-MVP G3D-02). O teto de textura permanece 2.048 px por dimensão. Exige zero erro no validador, análise de avisos, rotação em celular e teste de rede sem transferência do GLB antes de sua abertura. A exceção só habilita um ativo após os mesmos gates de aceite, Preview móvel e recuperação; não altera o ativo GS do MVP.

## RNF-05 · Segurança e privacidade. {#rnf-05}

Chaves só no servidor. Limitar corpo e frequência de chamadas. Logs sem texto bruto, credenciais ou dados pessoais desnecessários; registrar status, tempo, modelo e revisão. Tratar 429 e indisponibilidade.

## RNF-06 · Reprodutibilidade. {#rnf-06}

CI roda lint, tipos, build, testes com PostgreSQL e testes de navegador com adaptador simulado. Pipeline do catálogo e do GLB registra comandos ou configuração e revisão.

## RNF-07 · Implantação e recuperação. {#rnf-07}

Separar Preview de Production. Validar health, fluxo real e reversão em Preview; executar smoke do fluxo completo na URL pública.

## RNF-08 · Documentação. {#rnf-08}

Validar build estático e links internos na CI. Cada requisito e ADR tem ID estável; entradas de sprint levam a entregas e evidências verificáveis.

## ADR-01 · Aplicação e catálogo / Aceito. {#adr-01}

- **Status e data:** aceito; registro inicial em 07/12/2026 ([commit](https://github.com/gabrielcrzojo/RecomenDrive/commit/7ddd5b7)); conferido em 26/12/2026.
- **Contexto:** MVP solo com app, API e catálogo relacional, prazo e custo reduzidos.
- **Alternativas:** Next.js integrado ou frontend separado com FastAPI.
- **Decisão:** Next.js App Router, Node.js 24 LTS, React, TypeScript estrito e Tailwind; Vercel para app e API; Neon PostgreSQL com Drizzle e driver pg. PostgreSQL 17 é a referência de desenvolvimento/CI; a publicação RD-19 usou PostgreSQL 18.7.
- **Consequências:** um deploy, contrato interno e curadoria relacional; adaptação aos limites de funções e conexões serverless.
- **Gatilho de revisão:** necessidade comprovada de serviço independente, capacidade ou custo incompatível com a infraestrutura. [Publicação](./diario.md#rd-19)

## ADR-02 · Recomendador / Aceito. {#adr-02}

- **Status e data:** aceito; registro inicial em 07/12/2026 ([commit](https://github.com/gabrielcrzojo/RecomenDrive/commit/7ddd5b7)); conferido em 26/12/2026.
- **Contexto:** preservar requisitos explícitos, procedência e reprodutibilidade da recomendação.
- **Alternativas:** IA decide os veículos, RAG/vetores ou motor determinístico sobre atributos curados.
- **Decisão:** IA apenas para interpretação. Zod valida, SQL filtra, regras TypeScript ordenam e explicam; adaptador substituível e busca manual sem IA.
- **Consequências:** elegibilidade verificável e razões rastreáveis; exige curadoria e esclarecimento quando o contrato não cobre o pedido.
- **Gatilho de revisão:** corpus útil e evidência de que RAG/pgvector melhora a cobertura sem violar obrigatórios. [Contrato](./contrato-busca.md)

## ADR-03 · Inferência / Aceito e em avaliação. {#adr-03}

- **Status e data:** aceito para o MVP; registro inicial em 07/12/2026, refinamento RD-17 em 25/12/2026 ([PR #43](https://github.com/gabrielcrzojo/RecomenDrive/pull/43)); conferido em 26/12/2026. Experimentos adicionais seguem em avaliação.
- **Contexto:** interpretar português dentro de cotas e não depender da IA para nomes conhecidos e pedidos simples.
- **Alternativas:** OpenAI Responses API / GPT-5.4 mini (plano anterior), Oracle A1 + Ollama + Qwen (hipótese sem dependência no caminho crítico), Groq e regras locais.
- **Decisão:** modelo `openai/gpt-oss-20b` na Groq; interpretação híbrida, nomes pela revisão publicada e chamada externa somente quando necessária. Pedir esclarecimento antes da consulta sem critério útil.
- **Consequências:** custo e latência menores para regras; cota, variabilidade e indisponibilidade ainda afetam frases externas. O modo manual é independente.
- **Gatilho de revisão:** regressão abaixo de RNF-02, cota/custo ou latência incompatíveis; comparar alternativas com corpus rotulado. [Contrato](./contrato-busca.md#nomes-rd-17) · [Avaliação](./api-recomendacoes.md#comparar-groq-e-regras-locais)

## ADR-04 · Publicação 3D / Aceito. {#adr-04}

- **Status e data:** aceito; registro inicial em 07/12/2026, reteste físico em 26/12/2026 ([PR #44](https://github.com/gabrielcrzojo/RecomenDrive/pull/44)).
- **Contexto:** experiência de exterior 3D móvel com peso, direito de uso e fallback controlados.
- **Alternativas:** mídia estática apenas, visualizador customizado, model-viewer; Blob ou R2.
- **Decisão:** model-viewer, GLBs autocontidos versionados em Vercel Blob, preparação offline Blender/glTF Transform e validação Khronos; abertura explícita.
- **Consequências:** apenas mídia aprovada por versão, dependência da entrega de Blob/Draco, fallback por pôster e créditos.
- **Gatilho de revisão:** limites RNF-04, custo/entrega de mídia ou falhas de compatibilidade; considerar R2 se justificado.

[Normalização e aceite do GS](./manifesto-dolphin-mini-gs.md#aceite) · [Publicação e retirada do showroom](./producao-3d.md#showroom-na-preview)

## ADR-05 · Dados e releases / Aceito. {#adr-05}

- **Status e data:** aceito; registro inicial em 07/12/2026, publicação em 26/12/2026 ([PR #44](https://github.com/gabrielcrzojo/RecomenDrive/pull/44)).
- **Contexto:** catálogo curado verificável sem misturar teste, Preview e público.
- **Alternativas:** edição manual in-place ou lotes versionados e promoção controlada.
- **Decisão:** curadoria, migrações e revisão identificada; Compose local, Postgres na CI, Preview e Production isoladas; recuperação de código e dados separadas.
- **Consequências:** exportação/dry-run e credenciais de menor privilégio antes de publicar, sem rollback destrutivo de dados.
- **Gatilho de revisão:** migração incompatível, falhas de reconstrução ou escala de ingestão que exija outro processo.

[Dicionário de dados](./dicionario-catalogo.md) · [Importação e exportação](./catalogo.md) · [Recuperação de publicação](./catalogo.md#recuperacao)

## ADR-06 · Documentação / Aceito para o plano. {#adr-06}

- **Status e data:** aceito para o plano; registro inicial em 07/12/2026, revisão de fechamento em 26/12/2026 ([issue #39](https://github.com/gabrielcrzojo/RecomenDrive/issues/39)).
- **Contexto:** requisitos, decisões e evidências rastreáveis à versão demonstrada, sem depender de catálogo ou IA.
- **Alternativas:** Markdown apenas, VitePress em GitHub Pages ou artefato estático de CI.
- **Decisão:** Markdown versionado em docs/ e build VitePress independente em docs-site/. Pages não estava habilitado na verificação do fechamento; gerar artefato de CI identificado pelo SHA com retenção de 30 dias. O Markdown do repositório público é o acesso permanente.
- **Consequências:** navegação estática reproduzível sem segredos, com acesso ao artefato por conta GitHub; download temporário, não URL pública de hospedagem.
- **Gatilho de revisão:** habilitação autorizada de Pages, mudança de visibilidade ou necessidade de URL permanente do site estático.
