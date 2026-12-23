# Dolphin Mini GS 2027 · manifesto da RD-13

**Revisão r04 aprovada em 22/12/2026.** O GLB aprovado está custodiado fora do checkout. A RD-14 usa a vista frontal de três quartos renderizada a partir da r04 como pôster. Os IDs de publicação são `dolphin-mini-gs-br-2027-exterior-glb` e `dolphin-mini-gs-br-2027-exterior-cover`. [Issue #26](https://github.com/gabrielcrzojo/RecomenDrive/issues/26) · [Publicação e hash do pôster](./producao-3d.md#showroom-na-preview)

| Campo | Registro |
| --- | --- |
| ID estável do ativo | `dolphin-mini-gs-br-2027-exterior` |
| Versão compatível | `byd-dolphin-mini-g1-2027-gs-38-88-kwh`, BYD Dolphin Mini GS elétrico, 5 lugares, Brasil, ano-modelo 2027. [RD-11](./ampliacao-rd-11.md) |
| Revisão do catálogo | `rd-11-br-1`. ID conferido no lote curado, sobre a base `c4b4de5`. |
| Original | `2024_byd_dolphin_mini.glb`, *2024 BYD Dolphin Mini*, por tonielpro520. SHA-256 `4e8ae61ae9837721820cb23972622ef310ff9d5216ffde232d67a94f1db4e7c0`. [Item](https://sketchfab.com/3d-models/2024-byd-dolphin-mini-c4a97baaadda487faa7ed90ecd1b057d) · [Metadados Sketchfab](https://api.sketchfab.com/v3/models/c4a97baaadda487faa7ed90ecd1b057d) |
| Licença e crédito | CC BY 4.0, confirmada na API pública e no `asset.extras` do download. A revisão preserva título, autor, origem, licença e descrição das alterações em seus metadados. Texto para exibição: “Adaptado de 2024 BYD Dolphin Mini, por tonielpro520 (CC BY 4.0). RecomenDrive ajustou o exterior para representar o GS brasileiro 2027.” [Licença](https://creativecommons.org/licenses/by/4.0/) |
| Componentes e referências | A ficha do Sketchfab e o GLB identificam tonielpro520 como autor. A descrição usa uma foto externa como referência, sem indicar outro autor para a malha ou os mapas embutidos. As fotos de comparação e os modelos Ddiaz foram consultados visualmente. O derivado elimina o mapa do pneu com inscrição incompatível e conserva dois mapas do original. Emblemas e inscrições representam o veículo e fazem parte da revisão de atribuição. [Fotos do GS](https://kikoautos.com.br/carros/byd/dolphin-mini-eletrico/2027/766185) · [Ficha BYD, p. 2](https://www.byd.com/material/__CN/byd-site/br/fichas-tecnicas-2026/update-13-07-2026/07-13-2026---ficha-txiunica/BYD_DolphinMini_V2.pdf#page=2) · [Ddiaz Design](https://sketchfab.com/3d-models/2024-volkswagen-polo-170-tsi-ec0f4dfd1ca84a859725e4002e9cf120) |
| Ativo custodiado | `rd-13/candidatos/dolphin-mini-gs-r04.glb` na pasta local de artefatos da execução. Cena editável em `rd-13/trabalho/r03/dolphin-mini-gs.blend`. [Aceite do mantenedor](#aceite) |

## Aceite do mantenedor {#aceite}

Em 22/12/2026, Gabriel (`gabrielcrzojo`) aprovou o visual e os créditos da revisão r04. O SHA-256 aprovado é `a45edd9a0fc7523dad14671b53df455879b4388eb656c6087c377418df6fadbc`, conferido no binário custodiado e nos registros de validação. A RD-14 usa esse hash para conferir o arquivo recebido. [Vistas aprovadas](/rd-13/vistas-r04.jpg) · [Inspeção Blender](/rd-13/inspecao-r04.json) · [Relatório Khronos](/rd-13/khronos-r04.json)

## Antes e depois

| Arquivo | Bytes | Triângulos por instância | Texturas |
| --- | ---: | ---: | --- |
| Original conferido na RD-05 | 25.765.968 | 250.568 | 2 JPEG de 2.048² e 1 PNG de 512² |
| Candidato r03 | 1.165.296 | 113.421 | 1 JPEG de 2.048² e 1 PNG de 512² |
| **r04 aprovada** | **1.167.412** | **113.907** | 1 JPEG de 2.048² e 1 PNG de 512² |
| Limite do piloto | 4.000.000 | 120.000 | 2.048 px por dimensão |

O candidato mantém **3,762 m de comprimento**, 0,48% abaixo dos 3,780 m da ficha. A largura medida com retrovisores é 1,947 m. A altura é 1,612 m até a ponta da antena. O piso dos quatro pneus ficou em Y = 0,000526 m no glTF. Os faróis ocupam Z positivo e as lanternas traseiras, Z negativo. A origem está no centro da projeção do veículo no piso. O arquivo abre com 25 instâncias de malha e 27 primitivas, sem animação, skins ou dependências de imagens e buffers externos. [Inspeção Blender](/rd-13/inspecao-r04.json) · [Estrutura e eixos decodificados](/rd-13/estrutura-r04.json)

## Vistas para aceite

O exterior tem vidros fumê opacos e lentes dianteiras com material próprio para preservar projetores e refletores. Rodas bicolores, antena barbatana, emblema BYD e inscrição da tampa seguem as fotos do GS. A proteção inferior e os forros das caixas de roda fecham os vazios principais. Roda e inscrição são reconstruções a partir da referência, e os pneus têm acabamento liso no flanco.

![Frente, lateral, traseira e três quartos do Dolphin Mini GS, candidato r04](/rd-13/vistas-r04.jpg)

O Blender reimportou cada GLB para as capturas. A r04 preserva 2.156 triângulos do capô e 1.688 da tampa durante a redução. O reflexo ficou mais uniforme na borda do capô e as ondulações observadas na faixa inferior da tampa deixaram de aparecer nas capturas de comparação. A comparação usa a mesma pintura, iluminação e posições de câmera para as duas revisões. A volta completa foi conferida em 36 posições de 10°. [Comparação dos reflexos r03 × r04](/rd-13/reflexos-r04.jpg)

Para conferir a geometria que gera o reflexo, foram lançados raios em grades ortográficas contra a malha intermediária e os dois GLBs decodificados. A amostragem abrangeu 1.071 pontos no capô e 1.326 na tampa. O percentil 95 da diferença angular entre as normais interpoladas do capô e da malha intermediária caiu de 1,988° para 0,027°. Na tampa, a maior diferença da amostra caiu de 6,756° para 0,092°. [Medição de normais](/rd-13/normais-r04.json)

Vistas renderizadas a partir de *2024 BYD Dolphin Mini*, tonielpro520, CC BY 4.0. Derivado e iluminação de estúdio do RecomenDrive. [Original](/rd-13/original.jpg) · [Roda, farol e parte inferior](/rd-13/detalhes-r04.jpg) · [Amostras da volta](/rd-13/orbita-r04.jpg) · [Obra original](https://sketchfab.com/3d-models/2024-byd-dolphin-mini-c4a97baaadda487faa7ed90ecd1b057d) · [Licença](https://creativecommons.org/licenses/by/4.0/)

## Reprodução

Use Blender 5.3.0 (`02f0899d78e3`) e Node 24.24.0. Mantenha `ORIGINAL`, `TRABALHO`, `FERRAMENTAS`, `GLB` e `EVIDENCIAS` em caminhos fora do checkout. Use diretórios de saída livres. A preparação recusa o original em caso de divergência no hash.

```sh
sha256sum "$ORIGINAL"
mkdir -p "$TRABALHO" "$EVIDENCIAS"
npm install --prefix "$FERRAMENTAS" --save-exact --ignore-scripts \
  @gltf-transform/core@4.3.0 @gltf-transform/extensions@4.3.0 \
  @gltf-transform/functions@4.3.0 meshoptimizer@1.3.0 draco3dgltf@1.5.7
blender --background --factory-startup --disable-autoexec --python-exit-code 1 \
  --python scripts/3d/prepare_dolphin_mini.py -- "$ORIGINAL" "$TRABALHO"
node scripts/3d/optimize_dolphin_mini.mjs \
  "$TRABALHO/dolphin-mini-gs-malhas.glb" "$GLB" "$FERRAMENTAS"
sha256sum "$GLB"
blender --background --factory-startup --disable-autoexec --python-exit-code 1 \
  --python scripts/3d/inspect_glb.py -- "$GLB" "$EVIDENCIAS/inspecao.json"
gltf_validator "$GLB"
blender --background --factory-startup --disable-autoexec --python-exit-code 1 \
  --python scripts/3d/render_dolphin_mini.py -- "$GLB" "$EVIDENCIAS/vistas" --orbit
blender --background --factory-startup --disable-autoexec --python-exit-code 1 \
  --python scripts/3d/render_dolphin_mini.py -- "$GLB" "$EVIDENCIAS/reflexos" --panels-only
```

O Blender exporta o intermediário em glTF 2.0 GLB, com modificadores aplicados, metadados, Y para cima e imagens em modo automático. A simplificação usa limites por peça e material, fixa as bordas abertas e considera normais e UVs. A r04 também fixa os vértices do capô e da tampa e verifica a contagem de triângulos preservados em ambos os painéis. As peças opacas compatíveis são agrupadas no derivado. Draco usa `edgebreaker`, velocidades 5/5 e quantização de 16 bits para posições na mesma grade, 12 para normais e 14 para UVs. A pintura usa `KHR_materials_clearcoat`. `KHR_draco_mesh_compression` é a única extensão obrigatória e precisa de decoder no futuro visualizador. [ADR-04](./requisitos.md#adr-04)

O Khronos glTF Validator 2.0.0-dev.3.10 reportou zero erros e zero avisos. As 27 ocorrências informativas `UNUSED_OBJECT` apontam para buffer views de primitivas Draco. A ocorrência `UNSUPPORTED_EXTENSION` refere-se a Draco. O Blender e o decoder Draco 1.5.7 recuperaram a geometria do arquivo, e as duas imagens abriram embutidas. Uma segunda execução da preparação e exportação reproduziu o mesmo SHA-256 neste ambiente. Em qualquer reexportação, repita hash, inspeção, validação e capturas. [Relatório Khronos da r04](/rd-13/khronos-r04.json) · [Relatório histórico da r03](/rd-13/khronos-r03.json)

## Rodin

Em 22/12/2026, o site anunciava plano Free, prévias para parte dos modelos e uma oferta de teste de sete dias. A Hyper3D documentava prévias de Gen-2.5 Extreme-Low e Low para não assinantes, exportação de modelos legados no Free e cobrança por resultado com créditos diretos a US$ 1,50. A oferta de exportação ilimitada consta no Creator. A disponibilidade e a licença comercial da exportação no teste de sete dias ficaram sem confirmação em conta. Sem autorização para enviar as fotos ao serviço e com o original conferido à disposição, a RD-13 prosseguiu no Blender. [Planos](https://hyper3d.ai/pricing?lang=en) · [Gen-2.5](https://hyper3d.ai/blog/its-leaving-us-rodin-gen-1-5-farewell/) · [Termos](https://hyper3d.ai/legal/terms?lang=en)
