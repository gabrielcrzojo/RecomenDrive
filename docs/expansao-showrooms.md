# Expansão da galeria 3D · pós-MVP

**Início: 26/12/2026.** A release v0.1.0 e o modelo Dolphin Mini GS r04 continuam a referência visual e técnica. O objetivo é aumentar cobertura das 16 versões (12 modelos) do catálogo brasileiro, sem confundir acabamentos, ampliar o custo de infraestrutura ou degradar a busca. Novas versões do catálogo não entram automaticamente no showroom. [RF-06](./requisitos.md#rf-06) · [RNF-04](./requisitos.md#rnf-04) · [BR-07](./requisitos.md#br-07) · [ADR-04](./requisitos.md#adr-04)

## Entregas e ordem

WIP 1: um candidato em produção por vez, com entregas pequenas e reversíveis. Horas são estimativas de trabalho efetivo, condicionadas à disponibilidade de geometria legalmente reutilizável; candidatos rejeitados não contam para metas de cobertura.

| Lote | Meta de versões | Entrega prevista | Estimativa |
| --- | --- | --- | --- |
| [G3D-01](https://github.com/gabrielcrzojo/RecomenDrive/issues/46) | 1/16 atual | Registro extensível por versão, pipeline local, checklists, triagem e testes de regressão. | 4–8 h |
| G3D-02 | 2/16 | Dolphin Mini GL 2027, condicionado à prova de diferenças externas frente ao GS e aceite próprio. | 6–12 h |
| G3D-03 | 4/16 | Polo Track 2026 e Creta Limited 2027 (alternativas Onix MT ou Tera Comfort caso não haja fonte apta). | 12–24 h por modelo |
| G3D-04 | 6/16 | Strada Endurance Cabine Plus e Onix Plus MT: incluir picape e sedã, sem duplicar variantes incompatíveis. | 12–24 h por modelo |
| G3D-05 | até 16/16 | Demais versões por grupos de plataforma, reutilizando geometria apenas com equivalência comprovada e aprovação individual. | reestimar após G3D-04 |

Metas são incrementais (não prazo prometido). A cobertura final depende da curadoria; se não houver fonte apta, mantém-se o pôster/foto/placeholder sem 3D. Cada lote tem PR própria; implementação → refinamento → revisão → Preview isolada → aprovação visual → produção autorizada. Metas de produção não justificam flexibilizar direitos ou aparência.

## Inventário e triagem inicial

Base de identidade: [catálogo RD-11](./ampliacao-rd-11.md), revisão de produção RD-19. A lista de versões restantes está organizada abaixo; apenas GS publicado.

| Versão brasileira | Situação em 26/12 |
| --- | --- |
| Dolphin Mini GS 2027 | publicado r04; referência congelada |
| Dolphin Mini GL 2027 | primeira prioridade; original 2024 disponível, sem aceite para GL; confirmar rodas, ópticas, grade, tampa e emblemas com referência específica |
| Polo Track 2026 | procurar ativo exato; Polo 170 TSI 2024 reprovado na RD-05 e CC BY-NC-SA; não reutilizar como publicação |
| Creta Limited 2027 | [candidato MattDoesBlender](https://sketchfab.com/3d-models/hyundai-creta-67645b6f549441a786e2b4050dc0268b), página anuncia CC BY e 309,5 mil triângulos; geração, origem e acabamento não confirmados; comparar com [catálogo Limited](https://www.hyundai.com.br/content/dam/hmb/download-manuais/creta_26-27/catalogo_digital_Novo_CRETA_MY26_27_LIMITED.pdf) |
| Onix 1.0 MT 2026 | [candidato miloovizzio LTZ](https://sketchfab.com/3d-models/chevrolet-onix-ltz-eee0ae9ebb7e4ad983bd106406f49508), licença anunciada CC BY, variante divergente e facelift por conferir; [referência da linha 2026](https://news.chevrolet.com.br/newsroom.detail.html/Pages/news/br/pt/2025/jul/0724-Chevrolet-revela-Onix-Tracker-100-Anos.html) |
| Tera MPI e Comfort 2026 | fonte compatível ainda não localizada |
| Strada Endurance Cabine Plus 2027 | resultado antigo low-poly rejeitado por geração e acabamento; procurar cabines e caçamba corretas |
| Onix Plus MT e Turbo AT 2026 | procurar sedã da linha correta e validar rodas/acabamento de cada versão |
| Argo Drive 2026 | [candidato 2019 de wjmatos](https://sketchfab.com/3d-models/fiat-argo-5fd176af97884d1eabdce909f9a854ed) (CC BY anunciado, 1,2 milhão de triângulos); facelift e direitos da base pendentes |
| Mobi Like 2026 | fonte compatível ainda não localizada |
| HB20 Comfort 2027 | [modelo gerado por IA 2025](https://sketchfab.com/3d-models/hyundai-hb20-2025-bad2259ddef245d78e5e6052be3fb63b) sem comprovação de fidelidade e cerca de 1,5 milhão de triângulos; somente pista, não selecionar |
| Yaris Cross XR e XRE Hybrid 2026 | procurar especificamente a geração comercializada no Brasil, não a europeia/japonesa homônima |
| T-Cross Sense 2027 | [2021 280 TSI](https://sketchfab.com/3d-models/2021-volkswagen-t-cross-280-tsi-e7a833769e774e62a6500c294cb1aea6) divergente e licença NC-SA; não selecionar |

Nenhuma licença anunciada na página equivale a verificação de toda a cadeia de direitos. CC BY/CC0 ou permissão expressa para adaptação e entrega pública são preferidas. Condições NC/ND, conteúdo extraído de games, direitos incertos e licenças que vedem redistribuição do arquivo bloqueiam publicação até esclarecimento. Não comprar, contratar, criar conta ou enviar insumo a provedor externo sem autorização. Referências oficiais são material para comparação, não autorização de redistribuir fotos.

## Critérios de aceite por ativo {#criterios-aceite-3d}

| Gate | Evidência obrigatória | Reprovação |
| --- | --- | --- |
| G0 Identidade e direitos | versionId, MY, mercado, fontes oficiais, vistas de referência, autor, URL, licença e permissões, créditos encadeados, hash original | versão incerta, direitos incompletos, geometria incompatível |
| G1 Fidelidade | render frente/lateral/traseira/3⁄4 e ângulo baixo, roda e farol; comparação original × referência × derivado, volta 360°, comprimento ±5% quando conhecido; vidro fechado, juntas e pintura sem defeitos graves | silhueta, geração, rodas, ópticas ou emblemas incorretos; frestas, interior exposto, reflexos quebrados |
| G2 Integridade | GLB estático autocontido, zero erros Khronos, avisos analisados, ≤4.000.000 bytes, meta ≤120.000 triângulos renderizados; teto excepcional ≤150.000 com justificativa/evidência do benefício e teste móvel; texturas ≤2.048 px, orientação +Z/Y-up, chão ±2 cm, SHA do GLB e pôster, logs e relatório | qualquer limite, recurso externo, decoder não suportado ou erro |
| G3 Integração | manifesto assinado pelo mantenedor para hash e versão; URLs imutáveis, créditos, CORS/MIME/bytes/hash; lote dry-run e reexecução idempotente em Preview | vínculo errado, origem não aprovada ou hash divergente, alteração de produção |
| G4 Experiência | desktop + Playwright + Safari físico; zero requisições GLB antes do clique; rotação 360°, retorno ao pôster, bloqueio isolado de GLB e decoder, retry sem navegação, fechamento/abort e ausência de regressão de busca | timeout de 15 s, fallback quebrado ou mídia em variante não aprovada |
| G5 Release | CI verde, evidência de Preview, aceite do mantenedor, revisão publicada autorizada, smoke anônimo; retirada por revisão testada | CI pendente ou falha de smoke; manter revisão anterior |

A ficha técnica e os créditos devem concordar com o que realmente foi modelado. Pôster deve vir do derivado aprovado e corresponder ao que o visitante verá. O limite do MVP vale por arquivo, não pela soma da galeria; medir custo agregado de transferência/armazenamento antes de aumentar lotes. Alvo operacional: GLB preferencialmente ≤2 MB, sem relaxar os gates, e respeito ao orçamento do plano atual. Não carregar modelos em listas ou em segundo plano. Sem mudança nos requisitos da busca ou na chave Groq.

## Primeira execução · G3D-01

- Main após merge da PR #45: `f5f96a10e64b91af91f8f8f32e859c4fba25e4dc`. O registro de manifestos, o seletor e staging passam a aceitar mais de um ativo aprovado; ainda somente GS r04 é cadastrado. O próximo manifesto deve ter ID exclusivo, revisão, versão, aceite, créditos, métricas e hash; não registrar candidatos no runtime.
- O GLB local original *2024 BYD Dolphin Mini*, tonielpro520, CC BY 4.0, foi revalidado por SHA-256 `4e8ae61ae9837721820cb23972622ef310ff9d5216ffde232d67a94f1db4e7c0` e reimportado no Blender Flatpak 5.3.0: 25.765.968 bytes, 250.568 triângulos, 78 instâncias, 3 imagens embutidas (até 2.048 px), comprimento 3,762 m. Ainda acima do orçamento e não representa GL comprovadamente. O Blender RPM local falhou por incompatibilidade MaterialX; o Flatpak instalado funcionou, sem mudar pacotes do sistema. Quatro renders de diagnóstico foram gerados e conferidos: frente, lateral, traseira e três quartos. A cabine visível, as rodas simplificadas e a inscrição traseira do original exigem revisão. [Inspeção registrada](/g3d-01/dolphin-original.json).
- Fonte oficial inicial GL/GS: [BYD Brasil](https://www.byd.com/br/car/dolphin-mini), [ficha GL](https://www.byd.com/content/dam/byd-site/br/fichas-tecnicas-2026/356.1575.7802.14%20-%20FICHA%20TECNICA%20DOLPHIN%20MINI-GL_v2.pdf#page=2), [configurador](https://www.byd.com/br/order-dolphin-mini). Confirmam versões/bateria e referência dimensional; fotos específicas de acabamento ainda serão conferidas. [Fotos da rede BYD](https://www.bydviamar.com.br/ofertas/byd-dolphin-mini-5-lugares) são pista do GL 2027. Há relatos de atualização da GS com rodas, pneus e spoiler distintos na linha 2027, enquanto GL conserva o desenho anterior ([Motor1](https://motor1.uol.com.br/news/812281/byd-dolphin-gl-cor-cinza/)); isso é um alerta de variação por lote, não confirmação visual do GL. Não alterar o GS r04 aprovado nem assumir que toda unidade 2027 tem os mesmos elementos. O GS aprovado não será alterado nem associado ao GL sem novo aceite.
- Próximo passo do G3D-02: obter quatro vistas externas específicas de GL 2027, mapear diferenças e reconstruir somente peças necessárias; reexportar e gerar evidências antes de solicitar aprovação. Para novos carros, triagem documental antes de baixar e executar qualquer conteúdo.

## Operação assistida

Codex gerencia o registro, validação, testes e scripts; Blender e glTF Transform produzem o ativo offline. Antigravity pode auxiliar como segundo olhar sobre um pacote sanitizado de imagens públicas, critérios e métricas, quando houver ambiente isolado e permissão de envio. Não executar contra checkout com credenciais, não instalar integração não verificada e não dar acesso a banco, terminal de produção ou arquivos privados. A revisão humana de Gabriel sobre quatro vistas e hash é parte do aceite, não substituída por IA.

[Fluxo existente de produção, staging e retirada](./producao-3d.md) · [Manifesto aprovado do GS](./manifesto-dolphin-mini-gs.md)


## Orçamento detalhado (G3D-02, candidato não publicado)

Na revisão de 26/12, o mantenedor pediu correções de divisórias de portas, pneus e lataria e permitiu ampliar o limite se necessário. Dois exports com os mesmos materiais, tangentes e correção da coluna B foram comparados: balanceado 1.773.132 bytes / 120.881 triângulos e detalhado r13 2.018.224 bytes / 142.664 triângulos. O maior erro relatado pelo simplificador nas peças pintadas caiu de 1,786 mm para 0,348 mm (aproximadamente 80% menor; diagnóstico do algoritmo, não metrologia da carroceria). Em Chromium local com WebGL por software, viewport de 428 × 926, 3 rodadas por variante em processos novos e sem limitação de rede, o r13 abriu em 593–635 ms, sem GLB antes do clique; o balanceado em 607–2.885 ms. Não é prova de desempenho no iPhone ou na Preview.

Adota-se meta de 120 mil e teto excepcional de 150 mil triângulos por GLB, sem aumentar 4 MB ou 2K. Para usar a exceção, registre o motivo e a evidência de comparação no manifesto; estenda a revisão para dispositivo físico, carga fria, recuperação e rotação sem regressões. Sem aceite visual, nenhum novo manifesto é aprovado; sem validação na Preview e autorização de produção, não se publica o vínculo no catálogo de produção. O GS histórico permanece imutável.


### Revisão r13: proposta visual após feedback

Candidato r13 aprovado visualmente pelo mantenedor em 26/12/2026 às 19h22 BRT. Manifesto autorizado para integração; publicação em Production permanece condicionada aos gates de Preview, segurança e autorização explícita. Correções: acabamento acetinado das colunas B e plásticos laterais; suavização interna das faces exteriores e normais, preservando a borda e a junta geométrica entre portas; textura procedural de borracha (cor e mapa normal 1.024²), sem marca fictícia; preservação das malhas de pintura e vidro, tangentes explícitas.

GLB SHA-256 `f0d7e8b71aa4b9cf7dc616de82e88e6f3e1e7b6065316096f99477293e4ea456`; 2.018.224 bytes, 142.664 triângulos, imagens embutidas 2.048/512/1.024/1.024, zero erros e avisos Khronos, 36 vistas orbitais, comparação de reflexos e pneus dos dois lados. Pôster SHA-256 `2aeb944f492bceb4c5da0d3962e9cf66a7815b25b686d312cd8697f5ef94041f`. Limitações: rodas, textura dos pneus e fundo aproximados conforme referência, não escaneados. O r08 foi rejeitado visualmente e não poderá ser registrado.

Reprodução offline (fontes originais fora do checkout): Blender 5.3.0, Node 24, glTF Transform 4.3.0, meshoptimizer 1.3.0, Draco 1.5.7. Gerar texturas com o script original do projeto e apontar para um diretório dedicado; não versionar o binário do doador.

```bash
python3 scripts/3d/dolphin-gl/generate_tire_texture.py "$TEXTURAS"
G3D_TEXTURE_DIR="$TEXTURAS" blender --background --factory-startup --disable-autoexec --python-exit-code 1 --python scripts/3d/dolphin-gl/prepare.py -- "$ORIGINAL" "$TRABALHO"
node scripts/3d/dolphin-gl/optimize.mjs "$TRABALHO/dolphin-mini-gl-malhas.glb" "$GLB" "$FERRAMENTAS"
```

O r13 detalhado reduziu o maior erro relatado pelo simplificador nos painéis de 1,786 mm para 0,348 mm em relação ao balanceado com tangentes (120.881 triângulos). A repetição de otimização e a reprodução integral da receita versionada (PNG, cena e GLB em pastas novas) reproduziram o mesmo SHA; PNGs e GLB foram comparados byte a byte. Validação do visualizador local confirmada com os hashes do decoder oficial: 3 processos Chromium novos, 593/609/635 ms de abertura para o r13, zero transferência de GLB antes do clique. Isso não substitui o teste físico nem a Preview: após aceite do mantenedor, validar coabitação, retirada isolada, segurança e recuperação antes de qualquer produção.

### Evidência de integração isolada (G3D-02)

Em 26/12/2026, o Blob de Preview devolveu HTTP 200, CORS `*`, MIME correto e os dois SHA-256 aprovados. A branch Neon `g3d-02-preview` foi criada a partir da Preview RD-19, com 12 modelos, 16 versões e duas mídias GS. O dry-run e a publicação `g3d-02-preview-1` preservaram integralmente os veículos e as mídias GS. A revisão `g3d-02-retirada-gl` desativou somente o GLB GL, mantendo seu pôster e as mídias GS. `g3d-02-preview-2` restaurou o GLB e a repetição retornou `unchanged`. Production não foi alterada. Validação do navegador no deploy e em dispositivo físico permanece pendente.

A configuração Vercel da branch `feat/g3d-02-dolphin-gl` foi restrita ao ambiente Preview: IA desabilitada, origem Blob aprovada e credencial somente leitura da branch Neon isolada. Nenhuma variável global ou de Production foi modificada.
