# Produção 3D automotiva

O showroom da ficha apresenta um GLB publicado e compatível com a versão brasileira. A abertura é explícita, com rotação e recuperação por capa, foto ou placeholder. O ADR-04 já escolhe `<model-viewer>`, GLB autocontido e Vercel Blob, com Blender, glTF Transform e o validador Khronos na produção offline. [RF-06](./requisitos.md#rf-06) · [BR-01](./requisitos.md#br-01) · [BR-07](./requisitos.md#br-07) · [ADR-04](./requisitos.md#adr-04)

[Plano pós-MVP, lotes e critérios de aceite](./expansao-showrooms.md).

## Escopo dos modelos

Todos os modelos do projeto representam apenas o exterior do veículo fechado. As mesmas regras valem para ativos importados, gerados ou modelados.

- Priorize a carroceria. Preserve silhueta, proporções, contornos e vincos da versão. Confira também rodas, grade, para-choques, retrovisores, faróis, lanternas, emblemas e acabamento nas vistas externas.
- Mantenha portas, capô e porta-malas fechados. Exclua cabine, compartimentos e componentes internos do GLB. Ajuste tom e reflexos dos vidros às referências da versão. Use uma superfície de fundo simples se precisar evitar que o veículo pareça oco através dos vidros.
- Simplifique a parte inferior, incluindo as áreas sob os para-choques e os arcos de roda. Use acabamento mínimo suficiente para fechar vazios perceptíveis na rotação. Chassi, suspensão e escapamento detalhados ficam fora do escopo.
- Respeite os limites de **4.000.000 bytes (4 MB)** e meta de **120.000 triângulos** e teto excepcional de **150.000** por GLB publicado (com justificativa e evidência por ativo). Inclua a geometria simplificada da parte inferior na contagem e mantenha cada dimensão de textura em até 2.048 px. [RNF-04](./requisitos.md#rnf-04)

## Estado do projeto

A Sprint 1 entrega a página inicial e o health, a importação transacional do catálogo, uma amostra de seis versões brasileiras e a seleção de um piloto 3D para refinamento. A preparação offline conta com scripts de diagnóstico do Blender e inspeção de GLBs. A RD-13 refina e aprova o modelo final. A RD-14 entrega a publicação e o visualizador na ficha. [Catálogo](./catalogo.md) · [Amostra brasileira](./amostra-catalogo.md) · [Triagem do piloto](./triagem-piloto-3d.md)

O contrato da RD-03 oferece `media.kind: "glb"`, `versionId`, `sourceId`, URL, estado de revisão e notas de compatibilidade. O manifesto de produção guarda direitos, hashes e métricas. Na publicação, o lote registra uma linha de mídia por versão compatível e usa o mesmo blob quando o vínculo compartilhado for aprovado. O importador exige revisão verificada para mídia ativa. A aplicação consome a revisão publicada e oferece capa, foto ou placeholder em fichas sem GLB disponível. [Dicionário do catálogo](./dicionario-catalogo.md#chaves-e-referencias) · [RF-07](./requisitos.md#rf-07)

| Entrega | Limite da etapa |
| --- | --- |
| Preparação | Verificar ferramentas, comandos, critérios e formato do manifesto. |
| RD-04 → RD-05 | Usar IDs e referências da amostra curada para avaliar dois candidatos importados. Se os dois falharem, documentar substituição ou bloqueio, responsável e próximo passo. |
| RD-13 | Normalizar e aprovar um piloto selecionado, com GLB, manifesto e evidência visual. |
| RD-14 → RD-15 | Publicar pôster e GLB na Preview, vincular à ficha, testar rede, dispositivo móvel e fallback, e registrar as evidências. |

[RD-04](https://github.com/gabrielcrzojo/RecomenDrive/issues/4) · [RD-05](https://github.com/gabrielcrzojo/RecomenDrive/issues/5) · [Manifesto da RD-13](./manifesto-dolphin-mini-gs.md) · [Planejamento](./planejamento.md)

## Showroom na Preview

A RD-14 vinculou a mídia apenas ao Dolphin Mini GS brasileiro 2027. O registro pós-MVP admite manifestos adicionais por versão, e o GL r13 tem aceite visual para integração em Preview, ainda sem autorização de publicação em Production. Cada novo ativo deve ter seu próprio manifesto e passar pelos gates da [expansão](./expansao-showrooms.md#criterios-aceite-3d). A ficha lê os vínculos ativos e verificados da mesma revisão usada no preço e nos marcadores. Para exibir 3D, ela exige os IDs, a fonte e as URLs com os hashes do manifesto aprovado. O pôster tem licença e atribuição junto à imagem. A busca e a comparação seguem o fluxo da RD-12. [Issue #27](https://github.com/gabrielcrzojo/RecomenDrive/issues/27) · [Manifesto e aceite](./manifesto-dolphin-mini-gs.md#aceite)

O servidor usa `RD14_BLOB_ORIGIN` com `VERCEL_ENV=preview` e `RD19_PRODUCTION_BLOB_ORIGIN` com `VERCEL_ENV=production`. Cada variável recebe somente a origem HTTPS do Blob público aprovado para aquele ambiente. Sem a origem correspondente, a ficha omite o pôster e o GLB do piloto. Configure Production somente após a autorização da RD-19. No terminal de manutenção, o verificador continua usando `RD14_BLOB_ORIGIN` e `RD14_PREVIEW_ORIGIN` para conferir a origem dos objetos e o CORS do destino escolhido. [Matriz da RD-19](./diario.md#rd-19)

A Preview da RD-14 usou a revisão `rd-14-preview-2` na branch Neon `rd-14-showroom-preview`. O diário registra a retirada e a rotação por toque emulada. [Evidências da publicação](./diario.md#publicacao-rd-14) · [Matriz da revisão móvel](./diario.md#revisao-movel-rd-15)

### Preparar os dois arquivos

Parta do original e dos comandos de normalização do manifesto. Reimporte o GLB no Blender para inspecionar silhueta, rodas, faróis e reflexos. Confira se imagens e buffers estão embutidos, os limites de triângulos e texturas e o relatório Khronos. Registre o aceite do mantenedor para o SHA-256, a versão compatível e os créditos. [Reprodução no Blender](./manifesto-dolphin-mini-gs.md#reproducao) · [Aceite da r04](./manifesto-dolphin-mini-gs.md#aceite)

Use o GLB aprovado da custódia e a vista `04-tres-quartos.jpg` da saída `r04/vistas` como pôster. Para reproduzir a vista, execute `render_dolphin_mini.py` a partir do GLB conforme o manifesto. A revisão de publicação registra o pôster de 1.000 × 620 px, 86.760 bytes e SHA-256 `85c0e4410bd12e9ca656ed3a12e1c9a3c4837c6a630390d05407606156d3b86d`. Confirme os dois arquivos antes do upload.

```sh
pnpm showroom:stage "$GLB" "$POSTER" --asset dolphin-mini-gs-br-2027-exterior --check-local
```

O parâmetro opcional `--asset ID` seleciona apenas um ativo do registro aprovado (sem parâmetro, seleciona o Dolphin Mini GS histórico). Não aceita manifestos arbitrários nem candidatos provenientes de edição externa.

### Publicar e ativar os vínculos

1. Use uma branch Neon isolada, com `rd-11-br-1` publicada, para a Preview da RD-14. Configure a credencial de leitura e `RD14_BLOB_ORIGIN` somente nessa Preview. No terminal de manutenção, configure a URL direta da branch em `DATABASE_URL_UNPOOLED`, a origem pública do Blob em `RD14_BLOB_ORIGIN` e a origem HTTPS do deploy em `RD14_PREVIEW_ORIGIN`. Mantenha `BLOB_READ_WRITE_TOKEN` no terminal de manutenção. [Vercel Blob](https://vercel.com/docs/vercel-blob/using-blob-sdk)
2. Antes de ativar a mídia, rode o ensaio local do visualizador com o GLB aprovado e o decoder Draco descrito abaixo. Prepare o lote com o comando a seguir, usando um caminho de trabalho em `LOTE`. O comando confere os bytes locais, reutiliza objetos idênticos e sobe somente os que faltam. O upload recusa sobrescrita. A verificação envia o `Origin` da Preview e exige HTTP 200, o MIME esperado, CORS, tamanho e SHA-256 dos dois downloads. O JSON na saída padrão fica disponível após as duas verificações. Para repetir apenas a conferência remota, use `--verify-only`. Se um objeto falhar, corrija a causa e repita esta etapa. O ponteiro do catálogo continua na revisão anterior enquanto o lote não for importado.

   ```sh
   pnpm --silent showroom:stage "$GLB" "$POSTER" > "$LOTE"
   ```

3. Confira a revisão atual e inclua no lote eventuais vínculos substituídos de outro ID com `active: false` antes do dry-run. Atualizações dos mesmos IDs substituem os registros na nova revisão. Após a importação, confira no export os IDs, URLs, estados e a revisão anterior. A reexecução com o mesmo lote e ID deve retornar `unchanged`. [Contrato do lote](./dicionario-catalogo.md#trabalho-e-publicacao)

   ```sh
   pnpm catalog:import "$LOTE" --revision rd-14-preview-1 --dry-run
   pnpm catalog:import "$LOTE" --revision rd-14-preview-1
   pnpm --silent catalog:export --revision rd-14-preview-1 > "$EXPORTACAO"
   pnpm catalog:import "$LOTE" --revision rd-14-preview-1
   ```

4. Na Preview, abra Chromium ou Safari em um celular e capture a rede desde a busca, com cache desativado. Compare GL e GS, abra as duas fichas, role e foque **Ver em 3D**. Confirme zero requisições de GLB até acionar o controle por toque ou Enter. Confirme a primeira transferência, a decodificação Draco 1.5.7, uma volta de 360°, os créditos e o retorno à imagem. Registre commit, revisão, dispositivo e navegador, rede sanitizada, MIME, CORS, hashes e vídeo curto ou capturas da rotação. [Tutorial no iPhone](./diario.md#capturar-rede-no-iphone) · [Carregamento Draco no model-viewer](https://modelviewer.dev/examples/loading/index.html#draco-support)

O prazo do 3D é de 15 segundos para obter o componente, baixar o GLB e decodificar o modelo. O navegador confere os hashes do decoder Draco 1.5.7 antes de inicializá-lo. Em erro ou timeout, a ficha volta à imagem e oferece nova tentativa. Fechar a ficha ou sair do 3D aborta o download em andamento, remove o visualizador e libera modelos decodificados. Se a imagem falhar, a ficha tenta a próxima URL distinta, priorizando capas. Os créditos acompanham a imagem aprovada quando ela está visível e identificam o modelo quando a ficha mostra uma foto alternativa.

A suíte Playwright usa mídia interceptada. Para repetir com o derivado real, defina `RD14_LOCAL_GLB` e `RD14_LOCAL_POSTER` com os arquivos conferidos e `RD14_LOCAL_DRACO_DIR` com o diretório que contém os decoders 1.5.7. Use `pnpm test:e2e -g 'showroom da RD-14'` após o build. Para salvar as capturas e o JSON da rede local, defina `RD14_EVIDENCE_DIR` com um diretório de saída existente. A primeira requisição do decoder Wasm falha na simulação para verificar a recuperação. [Decoder Wasm](https://www.gstatic.com/draco/versioned/decoders/1.5.7/draco_decoder.wasm) · [Wrapper Wasm](https://www.gstatic.com/draco/versioned/decoders/1.5.7/draco_wasm_wrapper.js) · [Decoder JavaScript](https://www.gstatic.com/draco/versioned/decoders/1.5.7/draco_decoder.js)

### Retirar a mídia

Exporte a publicação atual da branch Neon de Preview. Faça um lote com o registro completo `dolphin-mini-gs-br-2027-exterior-glb` e `active: false`. A RD-14 testou essa retirada em `rd-14-retirada-1`. Em uma nova execução, escolha um ID de revisão inédito para a retirada. [Registro do ensaio](./diario.md#publicacao-rd-14)

```sh
pnpm --silent catalog:export > "$ATUAL"
pnpm catalog:import "$LOTE_DE_RETIRADA" --revision "$REVISAO_DE_RETIRADA" --dry-run
pnpm catalog:import "$LOTE_DE_RETIRADA" --revision "$REVISAO_DE_RETIRADA"
pnpm --silent catalog:export --revision "$REVISAO_DE_RETIRADA" > "$EXPORTACAO"
```

Confira a ficha com o pôster e os créditos, e a ausência de **Ver em 3D**. Mantenha os objetos e URLs das revisões anteriores. Registre a causa da retirada. Verifique de novo os downloads antes de reativar via outra revisão e repita a rotação na Preview após reativar. [Recuperação de catálogo](./catalogo.md#recuperacao)

## Blender, Codex e MCP

O Codex pode preparar scripts versionados, ler manifestos, executar verificações locais e coordenar revisões. MCP padroniza a descoberta e a chamada de ferramentas. No Blender, o servidor MCP repassa operações ao complemento da sessão aberta. Para lotes, a CLI do Blender executa `bpy` em segundo plano e devolve código de saída. Use a mesma versão do Blender na inspeção e na exportação reproduzível. [Codex e MCP](https://learn.chatgpt.com/docs/extend/mcp?surface=cli) · [Especificação MCP](https://modelcontextprotocol.io/specification/latest) · [Blender](https://www.blender.org/) · [API do exportador](https://docs.blender.org/api/main/bpy.ops.export_scene.html)

| Opção | Capacidades e limites | Escolha |
| --- | --- | --- |
| Blender + `bpy` | Inspeciona objetos, dimensões, malhas e materiais, importa formatos conforme os operadores disponíveis, exporta GLB e permite automatizar câmeras e vistas reproduzíveis. A automação é local e pode rodar sem interface. | Base da produção e da verificação. |
| Ahuja, hoje MCP for Blender | Documenta cenas, execução Python, geometria, materiais e vistas por múltiplos ângulos, incluindo wireframe. Importação e exportação via `bpy`, com busca em bibliotecas e geração por Rodin, Hunyuan3D, Tripo e Meshy conforme configuração, chave ou plano. Documenta Codex, protocolo do complemento, atualizações e telemetria. GPL-3.0-or-later desde 2.4.0. | Preferido para inspeção interativa pela documentação e pelo alcance. A conexão com o Codex e a leitura de cena foram verificadas no Blender 5.3. [Repositório](https://github.com/ahujasid/mcp-for-blender) |
| webita, Blender Codex MCP | Documenta listagem de cena, transformação, materiais, captura do viewport, execução Python e exportação GLB dedicada. Outros formatos e vistas são possíveis via `bpy`. O README consultado descreve uma ponte local menor, sem catálogo equivalente de geradores. MIT. | Alternativa se o fluxo exigir principalmente uma ponte local com poucos comandos. Compatibilidade do complemento exige smoke próprio. [Repositório](https://github.com/webita/blender-codex-mcp) |

Ambas as pontes dão ao Python o acesso do processo Blender. A ponte Ahuja documenta que seu socket não tem autenticação nem criptografia. Use loopback e sessão de trabalho descartável, com o complemento e o servidor fixados em versões compatíveis. Revise scripts antes de rodar, abra arquivos de terceiros com execução automática desabilitada e mantenha chaves de provedores no ambiente da produção offline. Para tarefas de inspeção, a CLI reduz a superfície ao script revisado e dispensa o socket. [Segurança do MCP for Blender](https://github.com/ahujasid/mcp-for-blender#limitations--security-considerations) · [Segurança do Blender Codex MCP](https://github.com/webita/blender-codex-mcp#safety-notes)

Para produção em paralelo, use um checkout por frente quando houver alterações concorrentes de código. Um worktree dá a cada frente seu próprio diretório e índice e compartilha os objetos e refs do Git. A frente de ativos trabalha com diretórios próprios para `originais/`, `trabalho/`, `entrega/` e `evidencias/` fora do checkout, com um responsável por candidato e um revisor. Compartilhe versões do catálogo, manifestos e hashes entre frentes. Worktree organiza Git e arquivos, e o isolamento de processos e credenciais depende do ambiente de execução. [Git Worktrees](https://git-scm.com/docs/git-worktree)

## Geradores 3D

Pesquisa documental em 10/12/2026. As funções abaixo são capacidades documentadas. Sem um ensaio com referências da versão brasileira, fidelidade, proporção, topologia utilizável e peças separadas continuam em avaliação. Teste tinta e vidro sob iluminação comparável e confira rodas, faróis, emblemas e recortes por geometria, pois um desenho na textura pode ocultar um erro de forma.

| Tecnologia | Entrada, malha e materiais | Operação, integração e direitos |
| --- | --- | --- |
| Hyper3D Rodin | API com entrada de imagens e saídas GLB e PBR. Gen-1/1.5 documenta o modo `concat` para vistas do mesmo objeto. Confirme opções e limites de cada geração. Uma opção de topologia em quads ajuda a editar, mas rodas, vidro e carroceria ainda precisam de inspeção e possível separação. | Serviço com tarefas assíncronas, créditos e recursos por plano. Conector Ahuja disponível. Implantação privada depende de oferta empresarial. Conferir licença Rodin do plano e permissões das imagens. [API multivista](https://docs.hyper3d.ai/en/api-specification/rodin-gen1-1-5) · [Recursos](https://hyper3d.ai/features/api) · [Planos](https://hyper3d.ai/pricing?lang=en) · [Termos](https://hyper3d.ai/legal/terms?lang=en) |
| Tencent Hunyuan3D | A família 2 tem checkpoint multivista `2-mv` para forma. A 2.1 documenta forma e PBR em estágios, com API local e exportação de malha. Avalie as capacidades por checkpoint. Peças e proporções dependem de curadoria e retoque. | A 2.1 informa 10 GB de VRAM para forma, 21 GB para textura, 29 GB para o fluxo completo. Avalie GPU, CUDA e manutenção de dependências. A oferta via Ahuja pode usar backend hospedado diferente do checkpoint local. A licença comunitária 2.1 tem restrições territoriais e condições próprias. Conferir a licença da edição e do serviço usados. [2 e 2-mv](https://github.com/Tencent-Hunyuan/Hunyuan3D-2) · [2.1](https://github.com/Tencent-Hunyuan/Hunyuan3D-2.1) · [Licença 2.1](https://github.com/Tencent-Hunyuan/Hunyuan3D-2.1/blob/main/LICENSE) |
| Tripo AI | API multivista com texturização PBR conforme modelo, exportação e conversão para GLB. Segmentação separada pode ajudar com rodas e vidros. Conferir se os recortes seguem as peças reais e se cada peça continua utilizável após otimização. | Serviço hospedado e integração Ahuja. Geração, segmentação e finalização podem consumir créditos distintos. Confirmar condições da conta/API e direitos sobre insumos e saída antes de uso comercial. [Multivista](https://developers.tripo3d.ai/en/docs/generation-multiview-to-model/p) · [Créditos da API](https://docs.tripo3d.ai/get-started/pricing.html) · [Termos](https://www.tripo3d.ai/terms) |
| Meshy | API assíncrona de uma a quatro imagens para modelos compatíveis. Retopologia e PBR variam por modelo, com GLB dentre as saídas. A topologia gerada é candidata a retrabalho. Verificar peças estruturais e reflexos em separado. | Serviço hospedado e integração Ahuja. Na tabela da API consultada, um multivista 2K em modelos 7.5/7.1 custa 30 créditos antes de extras. A licença do plano gratuito web inclui atribuição CC BY 4.0, e os termos de uso e de tratamento de referências da conta/API devem ser verificados separadamente. [API](https://docs.meshy.ai/en/api/multi-image-to-3d) · [Créditos da API](https://docs.meshy.ai/en/api/pricing) · [Termos](https://www.meshy.ai/terms-of-use) |
| Microsoft TRELLIS.2 | Fluxo público de imagem para 3D com PBR e GLB. A saída de exemplo é opaca por padrão, apesar de preservar o canal alfa. Incluir validação de vidro, recortes e componentes no Blender. A receita oficial consultada usa uma imagem como entrada. | Pipeline Python local, NVIDIA com pelo menos 24 GB, verificado pelo projeto em A100 e H100. Custo de GPU e manutenção de CUDA e dependências. Código e modelo MIT, com dependências sob termos próprios. A integração pode ser via CLI/script, sem ferramenta TRELLIS.2 documentada nas duas pontes avaliadas. [Repositório](https://github.com/microsoft/TRELLIS.2) |

Para uma rodada experimental posterior, compare Rodin e Tripo ou Meshy com o mesmo conjunto autorizado de vistas e um modelo profissional como referência. Registre modelo e tier exatos, IDs de tarefas, tentativas, créditos ou horas de GPU, tempo de retoque, retenção de referências pelo provedor e custo por ativo aprovado. Meça desvio dimensional, diferenças visuais, peças aproveitáveis e métricas finais sob a mesma iluminação. Avalie os termos e a manutenção do endpoint no início de cada rodada. A RD-05 segue com candidatos importados.

## Modelos profissionais e captura

A publicação em um viewer próprio transfere o GLB ao navegador. A autorização precisa cobrir esse modo de entrega, a adaptação e a finalidade comercial quando aplicável. Credenciais, CORS e URLs temporárias controlam acesso, mas o cliente ainda recebe os bytes. Guarde a evidência da licença do item e verifique autoria, componentes de terceiros, marcas, logotipos e atribuição.

| Fonte | Aplicação ao piloto |
| --- | --- |
| Hum3D / 3DModels | Comece pela cobertura automotiva. Confirme carroceria, ano-modelo, mercado, acabamento, formatos e partes na ficha. Os termos consultados restringem distribuição externa e uso em projetos que permitam extração. Obtenha autorização escrita específica para o GLB no navegador antes de comprar. [Catálogo](https://hum3d.com/) · [Termos](https://3dmodels.org/terms-and-conditions/) |
| Sketchfab | Permite inspeção visual antecipada. A licença padrão publicada restringe acesso ao arquivo separado, e itens baixáveis podem ter Creative Commons ou outros termos. Conferir autor, permissão de derivações, redistribuição e atribuição por item. [Licença](https://sketchfab.com/licenses) · [Termos](https://sketchfab.com/terms) · [Download API](https://sketchfab.com/developers/download-api) |
| CGTrader | Compare topologia, separação de peças, PBR e formato editável com o vendedor. Regras de incorporação em produto e de extração devem cobrir a entrega pretendida. [Termos](https://www.cgtrader.com/pages/terms-and-conditions) |
| TurboSquid | Procure malha editável e referências da versão. Revise restrições de editorial, padrão e enterprise para cada item; solicite autorização específica se o GLB recuperável não estiver coberto. [Licenciamento](https://www.turbosquid.com/help/en/articles/14829413-what-are-the-limitations-and-upgrade-policies-for-3d-model-licenses-on-turbosquid) |

A fotogrametria com captura autorizada da versão real pode recuperar a silhueta com escala conhecida, vistas sobrepostas e luz difusa. Vidros, pintura brilhante, pneus escuros e áreas oclusas costumam exigir reconstrução ou materiais refeitos. Blueprints ortográficos e documentação da montadora ajudam a conferir eixos, entre-eixos e dimensões, observando a definição de largura com ou sem retrovisores. Registre a variante, edição e direitos de uso de cada referência. [AliceVision](https://github.com/alicevision/AliceVision) · [Exemplo de fonte da montadora](https://www.vw.com.br/pt/carros/tera.html)

## Preparação do ambiente

Valide a versão do Blender e a exportação e reimportação GLB a partir da raiz do repositório. O diagnóstico roda em segundo plano, exporta a cena de fábrica para um arquivo temporário, reimporta em uma cena vazia e verifica se recuperou uma malha. O Blender encerra com código 1 se a verificação Python falhar.

```sh
blender --background --factory-startup --disable-autoexec --python-exit-code 1 \
  --python scripts/3d/check_blender.py
```

No Flatpak, passe o caminho absoluto para o script e dê acesso somente leitura ao diretório do diagnóstico.

```sh
flatpak run --filesystem="$PWD/scripts/3d:ro" org.blender.Blender \
  --background --factory-startup --disable-autoexec --python-exit-code 1 \
  --python "$PWD/scripts/3d/check_blender.py"
```

Registre as versões do Blender, glTF Transform CLI e Khronos glTF Validator, e fixe as versões ao reproduzir o piloto. Instale os utilitários de linha de comando no ambiente offline de produção. [CLI Blender](https://docs.blender.org/manual/en/latest/advanced/command_line/arguments.html) · [glTF Transform CLI](https://gltf-transform.dev/cli) · [Khronos glTF Validator](https://github.com/KhronosGroup/glTF-Validator)

O diagnóstico passou no Blender 5.3.0 via Flatpak, com exportação da cena de fábrica e recuperação da malha na reimportação.

Em 10/12/2026, o complemento Ahuja do Blender 5.3 foi atualizado com o pacote `mcp-for-blender` 2.5.2 para o protocolo 19. O Codex confirmou a conexão em `localhost:9876`, a leitura da cena de fábrica e a execução de um diagnóstico de configuração. Ao trocar de versão, alinhe o complemento com o servidor, recarregue o complemento em uma sessão de teste e confira a leitura da cena antes de importar um candidato. [Atualização do complemento](https://github.com/ahujasid/mcp-for-blender#upgrading-existing-users)

### Verificação de Rodin e Tripo

Na sessão de verificação, os dois provedores foram habilitados nas opções da cena, com Rodin no modo `hyper3d.ai` e Tripo no modelo padrão `v3.1-20260211`. A sessão estava configurada para chaves próprias, ainda ausentes. Consultas de saldo sem chave, feitas a partir do Blender, receberam HTTP 401 do Rodin e 403 do Tripo. A autenticação e o saldo seguem pendentes. A seleção vale por cena, então confira as duas opções nas novas sessões de trabalho.

Cadastre as chaves nas preferências locais do complemento ou forneça `BLENDERMCP_HYPER3D_API_KEY` e `BLENDERMCP_TRIPO_API_KEY` ao processo do Blender por meio do ambiente de produção offline. Verifique a presença das chaves pelo status do complemento e confirme a autenticação e o saldo com os endpoints de leitura dos provedores, sem registrar valores de chaves ou enviar imagens. [Credenciais do complemento](https://github.com/ahujasid/mcp-for-blender#persistent-api-credentials) · [Saldo Rodin](https://docs.hyper3d.ai/en/api-specification/check-balance) · [Saldo Tripo](https://docs.tripo3d.ai/zh/other/wallet.html)

O conector verificado aceita várias imagens para Rodin com chave própria. Para Tripo, a ferramenta do Blender expõe uma imagem por chamada. Para testar múltiplas vistas com Tripo, use o endpoint multivista da API do provedor e importe o resultado no Blender após autorização para gerar. [API multivista Tripo](https://developers.tripo3d.ai/en/docs/generation-multiview-to-model/p)

## Fluxo de produção e aceite

1. **Identificar.** Anote revisão do catálogo, `versionId`, marca, modelo, geração, ano-modelo, versão, mercado e atributos visuais como rodas, faróis e acabamento.
2. **Reunir referências.** Registre vistas frontal, traseira, lateral e em três quartos, dimensões e entre-eixos oficiais. Anote fonte, data, direitos e lacunas. Use a definição de dimensão da ficha ao comparar medidas.
3. **Escolher a origem.** Priorize modelo profissional com correspondência e direitos comprováveis para a RD-05. Fotogrametria e geração por IA cabem em investigação posterior quando houver referências autorizadas.
4. **Preservar e inspecionar.** Guarde o original fora do Git e registre SHA-256. Trabalhe em cópia. Identifique o importador, arquivos auxiliares, malhas, materiais, texturas, erros e métricas conhecidas. Verifique se o exterior pode ser exportado sem a geometria interna e registre diferenças por ângulo antes de decidir a elegibilidade.
5. **Refinar no Blender.** Na cópia de trabalho, retire a geometria interna e simplifique a parte inferior. Corrija escala, orientação, normais, UV e malhas, preservando a silhueta e os recortes da carroceria. Confira rodas, vidros e luzes e mantenha as peças editáveis na fonte quando o caso exigir.
6. **Configurar materiais e exportar.** Separe pintura, borracha, vidro e luzes com PBR compatível. Ajuste texturas, transparência e acabamento sob iluminação comparável. Exporte GLB glTF 2.0 estático e autocontido, em metros, Y para cima, frente +Z, origem centralizada e pneus a até 2 cm do piso Y=0. Compare comprimento com a ficha, com tolerância de ±5% quando disponível.
7. **Validar.** Use `gltf-transform inspect arquivo.glb`, `wc -c < arquivo.glb` e `sha256sum arquivo.glb` para registrar geometria, dimensões das texturas, peso e hash do exportado. Use `gltf_validator arquivo.glb` para gerar o relatório Khronos. Confirme zero erros e justifique avisos. Confira que os recursos estão embutidos, o asset não excede 4.000.000 bytes, o total de triângulos renderizados da cena respeita a meta de 120.000 (teto excepcional de 150.000, com justificativa/evidência e validação móvel) e cada dimensão de textura é de até 2.048 px. Ao contar triângulos, some as instâncias visíveis, incluindo a repetição de peças como rodas. Confirme que o GLB contém somente o exterior e que a parte inferior simplificada não deixa vazios aparentes na rotação. Aprove direitos e quatro vistas externas com o mantenedor. [RNF-04](./requisitos.md#rnf-04) · [RNF-06](./requisitos.md#rnf-06)
8. **Publicar e aferir.** Após aceite, envie GLB e pôster a URLs versionadas por hash no Vercel Blob e registre a mídia no lote já suportado pela RD-03. Rode dry-run em Preview antes de publicar a revisão. Valide HTTPS, MIME `model/gltf-binary`, CORS e decoders aplicáveis. Na ficha, só atribua `src` depois da abertura explícita e teste zero transferência prévia, rotação no celular, fechamento e recuperação por capa, foto ou placeholder em falhas. Para retirada, desative o vínculo em nova revisão e, se exigido, retire o objeto público e purgue cópias em cache conforme as regras do armazenamento. [Vercel Blob público](https://vercel.com/docs/vercel-blob/public-storage) · [RF-06](./requisitos.md#rf-06)

### Download autenticado e inspeção de GLB

Na página oficial do candidato no Sketchfab, use a sessão autenticada do navegador, abra **Download 3D Model**, confira o autor e as condições e acione **Download** na linha **GLB**. Prefira a opção de até 2K quando houver escolha. O agente pode executar esses passos nas curadorias autorizadas enquanto a sessão estiver válida. Confirme a conclusão pelo arquivo salvo e pelo hash. No teste com o Polo, o navegador salvou a cópia mesmo sem notificar a automação sobre o fim do download. Para integração por API, o Sketchfab documenta OAuth e links de download temporários. [Download API](https://sketchfab.com/developers/download-api/downloading-models)

Preserve o original fora do repositório. Execute o inspetor em um processo dedicado do Blender com uma cópia do GLB estático e um caminho livre para o relatório. O script abre uma cena vazia e grava JSON com hash, tamanho, versão do Blender, triângulos por instâncias de malha na cena, caixa envolvente em coordenadas mundiais, materiais e dimensões das imagens. Confira também as mensagens do importador e as vistas do veículo ao preencher o manifesto.

```sh
blender --background --factory-startup --disable-autoexec --python-exit-code 1 \
  --python scripts/3d/inspect_glb.py -- /caminho/candidato.glb /caminho/inspecao.json
```

### Manifesto de triagem

Use uma entrada por candidato. Mantenha o manifesto de produção fora do payload do importador. Versione apenas a parte cujos direitos permitem inclusão no repositório.

| Campo | Conteúdo |
| --- | --- |
| Identidade | ID do candidato, revisão do catálogo, `versionId`, variante e diferenças de aplicação. |
| Origem e direitos | URL do item, autor, formato, data, termos aplicáveis e evidência de permissão de download, adaptação e entrega do GLB, com atribuição e restrições. |
| Reprodução | SHA-256 do original e do derivado quando existir, versão de todas as ferramentas, formato, comandos ou configuração, decisão de importação e ausências. |
| Fidelidade | Referências por vista, medições e desvio, detalhes externos e diferenças relevantes. Registre como a cabine foi excluída, onde a parte inferior foi simplificada e se há vazios visíveis durante a rotação. Vincule apenas capturas autorizadas. |
| Desempenho | Arquivo medido, bytes, triângulos renderizados, dimensões das texturas, extensões e relatório Khronos. Informe a causa de uma métrica indisponível. |
| Parecer | Decisão justificada, responsável, data, ajustes para RD-13 ou encaminhamento de substituição. Selecione no máximo um piloto na RD-05. |

## Renderização e otimização

| Tecnologia | Decisão para o showroom |
| --- | --- |
| GLB / glTF 2.0 | Formato de entrega adotado. Um GLB pode apontar para recursos externos, então a autonomia precisa ser verificada. [Especificação Khronos](https://registry.khronos.org/glTF/specs/2.0/glTF-2.0.html) |
| glTF Transform | Usar offline para inspeção e otimização seletiva. Começar por remoção de recursos ociosos e deduplicação, preservando temporariamente a hierarquia útil e comparando a saída por vista. [CLI](https://gltf-transform.dev/cli) |
| Meshoptimizer e Draco | Medir alternativas de compressão de geometria somente quando necessárias para o orçamento. Escolher uma extensão por candidato com evidência de tamanho, custo de decoder e abertura no celular. O `<model-viewer>` precisa da configuração explícita do decoder Meshopt. Draco usa decoder carregado quando necessário. [Meshoptimizer](https://github.com/zeux/meshoptimizer) · [Draco](https://github.com/google/draco) · [Suporte do viewer](https://modelviewer.dev/examples/loading/index.html) |
| KTX2 / Basis Universal | Avaliar quando texturas dominarem tamanho ou memória gráfica. Medir transcodificação, cor, mapas normais, transparência e nitidez de acabamentos. Configurar e testar transcoder antes de adotar na Preview. [Basis Universal](https://github.com/BinomialLLC/basis_universal) · [Suporte do viewer](https://modelviewer.dev/examples/loading/index.html) |
| Three.js / React Three Fiber / Drei | Adiar dependências diretas. A rotação do MVP cabe no `<model-viewer>`. Se houver requisito de interação por componente ou cena customizada, Three.js oferece controle da cena, R3F v9 documenta compatibilidade com React 19 e Drei fornece helpers. Reavaliar bundle, recursos gráficos, integração client-side com App Router e acessibilidade. [Three.js](https://threejs.org/docs/) · [R3F](https://r3f.docs.pmnd.rs/next/tutorials/v9-migration-guide) · [Drei](https://github.com/pmndrs/drei) |
| GSAP | Adiar. Órbita e zoom do MVP são controles do viewer. Reavaliar se surgir uma sequência de câmera ou transição sincronizada que justifique a biblioteca. [Documentação GSAP](https://gsap.com/docs/v3/) |
