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

Até 4.000.000 bytes e 120.000 triângulos por GLB publicado, zero erro no validador, rotação em celular e teste de rede sem transferência do GLB antes de sua abertura.

## RNF-05 · Segurança e privacidade. {#rnf-05}

Chaves só no servidor. Limitar corpo e frequência de chamadas. Logs sem texto bruto, credenciais ou dados pessoais desnecessários; registrar status, tempo, modelo e revisão. Tratar 429 e indisponibilidade.

## RNF-06 · Reprodutibilidade. {#rnf-06}

CI roda lint, tipos, build, testes com PostgreSQL e testes de navegador com adaptador simulado. Pipeline do catálogo e do GLB registra comandos ou configuração e revisão.

## RNF-07 · Implantação e recuperação. {#rnf-07}

Separar Preview de Production. Validar health, fluxo real e reversão em Preview; executar smoke do fluxo completo na URL pública.

## RNF-08 · Documentação. {#rnf-08}

Validar build estático e links internos na CI. Cada requisito e ADR tem ID estável; entradas de sprint levam a entregas e evidências verificáveis.

## ADR-01 · Aplicação e catálogo / Aceito. {#adr-01}

Next.js App Router, Node.js 24 LTS, React, TypeScript estrito e Tailwind. Vercel para app e API; Neon PostgreSQL 17 com Drizzle e driver pg. Um deploy e um contrato interno reduzem esforço. FastAPI separado ganha valor quando surgir um serviço independente.

## ADR-02 · Recomendador / Aceito. {#adr-02}

IA apenas para interpretação. Zod valida, SQL filtra, regras em TypeScript ordenam e explicam. Um adaptador substituível evita acoplar catálogo e UI ao provedor. RAG e pgvector são evolução após existir corpus útil.

## ADR-03 · Inferência / Aceito e em avaliação. {#adr-03}

Groq + GPT-OSS 20B é a decisão aceita para o MVP e substitui OpenAI Responses API / GPT-5.4 mini como implementação do plano anterior. A interpretação textual usa regras em TypeScript e resolve nomes pela revisão publicada. A Groq interpreta pedidos que ainda exigem análise externa. O servidor pede esclarecimento antes da consulta quando nenhum critério útil foi identificado. [Contrato da RD-17](./contrato-busca.md#nomes-rd-17) [Avaliação dos dois modos](./api-recomendacoes.md#comparar-groq-e-regras-locais)

Oracle A1 + Ollama + Qwen é hipótese em avaliação, sem dependência no caminho crítico.

## ADR-04 · Publicação 3D / Aceito. {#adr-04}

model-viewer, GLBs autocontidos e arquivos versionados em Vercel Blob. Preparar offline com Blender e glTF Transform; validar com Khronos. Considerar R2 se a entrega de mídia ou o custo justificar.

[Normalização e aceite do GS](./manifesto-dolphin-mini-gs.md#aceite) · [Publicação e retirada do showroom](./producao-3d.md#showroom-na-preview)

## ADR-05 · Dados e releases / Aceito. {#adr-05}

Curadoria, migrações versionadas e revisão de catálogo identificada. Docker Compose no local e serviço Postgres na CI. Preview e produção isoladas, com recuperação de app e de dados tratadas separadamente.

[Dicionário de dados](./dicionario-catalogo.md) · [Importação e exportação](./catalogo.md) · [Recuperação de publicação](./catalogo.md#recuperacao)

## ADR-06 · Documentação / Aceito para o plano. {#adr-06}

Markdown versionado em docs/ e build estático independente em docs-site/. VitePress é a escolha proposta para gerar o site. Hospedagem planejada em GitHub Pages, sujeita à visibilidade permitida do repo; artefato estático de CI atende à revisão antes da publicação.
