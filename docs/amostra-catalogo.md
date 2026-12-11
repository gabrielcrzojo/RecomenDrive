# Amostra brasileira do catálogo

A RD-04 reúne seis versões de quatro modelos vendidos no Brasil, com ano-modelo 2026 ou 2027. A coleta inicial foi fechada em 10/12/2026. Uma segunda busca em 11/12/2026 confirmou cinco campos. O lote usa o [contrato do importador](./catalogo.md) da RD-03 e fica em `data/curadoria/`. [Issue #4](https://github.com/gabrielcrzojo/RecomenDrive/issues/4) · [Lote revisado](https://github.com/gabrielcrzojo/RecomenDrive/blob/0f7f6ea5c02ea73d911a596dc36f2704e874dd0b/data/curadoria/amostra-br-2026-2027.json)

## Versões para a triagem 3D

As duas versões do Tera acrescentam diferenças de motor, câmbio e preço. As duas do Dolphin Mini acrescentam diferenças de bateria, autonomia e preço. A amostra preserva os quatro modelos do recorte inicial. Use os IDs abaixo ao registrar os vínculos de mídia na [RD-05](https://github.com/gabrielcrzojo/RecomenDrive/issues/5).

| Versão | ID | Ano-modelo | Preço de tabela (centavos) | Referência |
| --- | --- | ---: | ---: | --- |
| Volkswagen Polo Track 1.0 MPI manual | `vw-polo-g6-2026-mpi-m5-track` | 2026 | 9.669.000 | 26/06/2026, [Volkswagen](https://www.vwnews.com.br/news/2915) |
| Volkswagen Tera MPI 1.0 manual | `vw-tera-g1-2026-mpi-m5` | 2026 | 10.719.000 | 08/06/2026, [Volkswagen](https://www.vwnews.com.br/news/2890) |
| Volkswagen Tera Comfort 170 TSI automático | `vw-tera-g1-2026-170-tsi-a6-comfort` | 2026 | 12.699.000 | 26/05/2025, [tabela Volkswagen reproduzida na AutoData, p. 45](https://www.autodata.com.br/revistas/flipbook/422-2025-06/files/assets/common/downloads/422-2025-06.pdf#page=45) |
| BYD Dolphin Mini GL, 5 lugares | `byd-dolphin-mini-g1-2027-gl-30-08-kwh` | 2027 | 11.899.000 | 10/12/2026, [BYD](https://prod2.byd.com/br/Calculadorafinanceira) |
| BYD Dolphin Mini GS, 5 lugares | `byd-dolphin-mini-g1-2027-gs-38-88-kwh` | 2027 | 11.999.000 | 10/12/2026, [BYD](https://prod2.byd.com/br/Calculadorafinanceira) |
| Fiat Strada Endurance Cabine Plus 1.3 manual | `fiat-strada-g2-2027-13-m5-endurance-cabine-plus` | 2027 | 11.699.000 | 10/12/2026, [Fiat](https://strada.fiat.com.br/monte.html/?year=2027) |

Para os Volkswagen, os valores são referências históricas de zero-quilômetro. A Volkswagen identifica o valor habitual do Polo Track e o preço de tabela do Tera MPI em comunicados de junho de 2026. A página histórica de ofertas do Polo retorna HTTP 404, e os configuradores exibem a linha 2027. Para o Comfort, a seleção usa a tabela nacional da apresentação de lançamento. A fabricante confirma o valor e o câmbio de seis marchas no anúncio da abertura de vendas. As ofertas e as referências posteriores seguem em registros próprios, com região quando indicada. [Polo Track](https://www.vwnews.com.br/news/2915) · [Tera MPI](https://www.vwnews.com.br/news/2890) · [Tera Comfort](https://www.vwnews.com.br/news/2441)

## Cobertura por campo

Cada célula mede um campo do dicionário em uma versão. **V** indica evidência verificada e selecionada, inclusive a ausência comprovada de equipamento. **A** indica ausência de valor selecionado, inclusive valores em revisão. **N/A** indica não aplicável com evidência. A cobertura divide os campos verificados pelo total aplicável. Consumo conta como um campo por versão, e os recortes por combustível, ciclo e unidade aparecem na seção seguinte. Para preço, a matriz considera o tipo `list`.

| Campo | Polo Track | Tera MPI | Tera Comfort | Dolphin GL | Dolphin GS | Strada Endurance |
| --- | :---: | :---: | :---: | :---: | :---: | :---: |
| Marca | V | V | V | V | V | V |
| Modelo | V | V | V | V | V | V |
| Geração | V | V | V | V | V | V |
| Ano-modelo | V | V | V | V | V | V |
| Motor | V | V | V | V | V | V |
| Câmbio | V | V | V | V | V | V |
| Acabamento | V | V | V | V | V | V |
| Disponibilidade | V | V | V | V | V | V |
| Carroceria | V | V | V | V | V | V |
| Tipo de câmbio | V | V | V | V | V | V |
| Propulsão | V | V | V | V | V | V |
| Vetor energético | V | V | V | V | V | V |
| Lugares | V | V | V | V | V | V |
| Preço de tabela | V | V | V | V | V | V |
| ISOFIX de série | V | V | V | V | V | V (ausente) |
| Carga útil | V | V | V | A | A | V |
| Porta-malas | V | V | V | V | V | N/A |
| Comprimento | V | V | V | V | V | V |
| Largura | V | V | V | V | V | V |
| Altura | V | V | V | V | V | V |
| Entre-eixos | V | V | V | V | V | V |
| Potência | V | V | V | V | V | V |
| Velocidade máxima | V | V | V | V | V | V |
| 0–100 km/h | V | V | V | V | V | A |
| Consumo | V | V | V | V | V | V |
| Autonomia elétrica | N/A | N/A | N/A | V | V | N/A |
| **Verificados / aplicáveis** | **25/25** | **25/25** | **25/25** | **25/26** | **25/26** | **23/24** |

A cobertura passou de 94,7% para **98,0% dos campos aplicáveis** (148 de 151). Das 156 células da matriz, três ficaram sem valor verificado e cinco são não aplicáveis. Os 14 campos obrigatórios de publicação têm evidência nas seis versões (84/84, **100%**).

### Medições de energia

O Polo Track usa o PBEV 2025, 17º ciclo, na edição de 24/11/2025. As outras versões usam a edição de 09/12/2026, 18º ciclo, que identifica a gasolina de referência E22. O ano-modelo vem dos documentos comerciais ou técnicos da variante. As colunas de índice energético e autonomia elétrica não discriminam cidade e estrada. [PBEV 2025](https://www.gov.br/inmetro/pt-br/assuntos/regulamentacao/avaliacao-da-conformidade/programa-brasileiro-de-etiquetagem/tabelas-de-eficiencia-energetica/veiculos-automotivos-pbe-veicular/mascara-pbev-2025-mar-11.pdf/@@download/file) · [PBEV 2026](https://www.gov.br/inmetro/pt-br/assuntos/regulamentacao/avaliacao-da-conformidade/programa-brasileiro-de-etiquetagem/tabelas-de-eficiencia-energetica/veiculos-automotivos-pbe-veicular/mascara-pbev-2026_19_jan-rev01.pdf/@@download/file)

| Variante na tabela | Etanol cidade / estrada (km/L) | Gasolina cidade / estrada (km/L) | Eletricidade (MJ/km) | Autonomia elétrica (km) |
| --- | --- | --- | ---: | ---: |
| `POLO TRACK 1.0 MPI`, PBEV 2025, p. 3 | 9,3 / 10,9 | 13,5 / 15,7 | N/A | N/A |
| `TERA MPI`, p. 2 | 9,3 / 10,4 | 13,4 / 15,0 | N/A | N/A |
| `TERA COMFORT TSI`, p. 6 | 8,6 / 10,3 | 12,2 / 14,5 | N/A | N/A |
| `DOLPHIN MINI GL 5 EV`, p. 1 | N/A | N/A | 0,39 | 224 |
| `DOLPHIN MINI GS 5 EV`, p. 1 | N/A | N/A | 0,41 | 280 |
| `STRADA ENDURAN CS13`, p. 9 | 9,1 / 10,1 | 13,0 / 14,7 | N/A | N/A |

### Correspondências, lacunas e conflitos

- **Polo Track**. O Inmetro informa os quatro valores em km/L na linha do Track 1.0 MPI flex, manual de cinco marchas, na atualização de novembro de 2025. A edição de dezembro de 2026 mantém a linha específica do Track e deixa essas quatro células vazias. O índice de 1,48 MJ/km aparece nas duas edições. O lote preserva esse índice na nota porque o contrato exige um combustível para normalizar `consumption`. [PBEV 2025, p. 3](https://www.gov.br/inmetro/pt-br/assuntos/regulamentacao/avaliacao-da-conformidade/programa-brasileiro-de-etiquetagem/tabelas-de-eficiencia-energetica/veiculos-automotivos-pbe-veicular/mascara-pbev-2025-mar-11.pdf/@@download/file#page=3) · [PBEV 2026, p. 2](https://www.gov.br/inmetro/pt-br/assuntos/regulamentacao/avaliacao-da-conformidade/programa-brasileiro-de-etiquetagem/tabelas-de-eficiencia-energetica/veiculos-automotivos-pbe-veicular/mascara-pbev-2026_19_jan-rev01.pdf/@@download/file#page=2)
- **Tera**. As fichas de lançamento da Volkswagen confirmam comprimento e altura até o teto de 4.147 e 1.478 mm no MPI e de 4.151 e 1.504 mm no Comfort 170 TSI A-6. As duas declaram porta-malas de 350 L no padrão VDA. O manual MY26 apresenta faixas de comprimento e de altura com longarinas. A linha 2027 do Comfort usa motor 200 TSI e câmbio A-8. Para o MPI, a revisão mantém a divulgação VW de 13,2 e 14,7 km/L com gasolina e seleciona 13,4 e 15,0 km/L do Inmetro de dezembro. A causa da diferença de consumo segue em revisão. [Ficha MPI](https://carroscomcamanzi.com.br/wp-content/uploads/2025/05/Ficha-Tecnica-VW-Tera-1.0-MPI-MT.pdf) · [Ficha 170 TSI automático](https://carroscomcamanzi.com.br/wp-content/uploads/2025/05/Ficha-Tecnica-VW-Tera-1.0-170-TSI-AT.pdf) · [Linha 2027](https://www.vwnews.com.br/news/3114) · [Consumo divulgado pela VW](https://vwnews.com.br/news/2740)
- **Dolphin Mini**. O configurador identifica GL e GS de cinco lugares como Brazil SKD-2 e mostra autonomias comerciais de 300 e 380 km sem indicar o protocolo no seletor. A ficha brasileira e as linhas `GL 5 EV` e `GS 5 EV` coincidem em 224 e 280 km. A seleção usa o PBEV. A carga útil segue em revisão. A ficha brasileira informa massas sem declarar as condições da pesagem, e as capacidades publicadas para o Cargo e para o Chile se referem a outras configurações ou mercados. [Ficha brasileira](https://www.byd.com/br/car/dolphin-mini) · [Dolphin Mini Cargo](https://bydbrasil.com.br/correios-recebem-para-teste-o-primeiro-veiculo-eletrico-byd-dolphin-mini-cargo/) · [Ficha chilena](https://www.byd.com/material/byd-site/cl/new-flyers/Ficha%20T%C3%A9cnica%20-%20DOLPHIN%20MINI%20-%202026.06.pdf#page=2)
- **Strada Endurance**. O manual MY27 confirma 720 kg de carga útil e 1.354 L de caçamba. O campo de porta-malas é não aplicável. A cabine tem dois lugares, e o manual veda o ISOFIX no banco dianteiro do passageiro. A altura selecionada é a da configuração sem barras de teto (1.577 mm). A medida com barras (1.612 mm) fica como observação. O manual MY27 confirma a velocidade máxima. O 0–100 permanece em revisão porque a rede Fiat divulga 11,6 s sem a condição de medição e a ficha de fábrica que informa etanol é do MY24. [Fiat, manual MY27](https://document-uploader-service.k8s.fcalatam.com.br/v1/file/download/MANUAL_SERVICE/6aa7fb427309f8108b1febae?file_name=MANUAIS-DE-BORDO-STRADA_2026-2027-ED03-02-09-2026.pdf) · [Leauto, ficha MY27](https://www.fiat.grupoleauto.com.br/fiat-leauto-campinho/novos/fiat-strada) · [Fiat, ficha MY24](https://www.media.stellantis.com/br-pt/download-model-document/256?v=1753795003)

No Polo, a carga útil foi calculada pela diferença entre o PBT e o peso em ordem de marcha da configuração básica do manual. Nos Tera, o valor selecionado vem das fichas de lançamento. O lote versiona os fatos individuais, unidades, referências e notas de curadoria. Os documentos, imagens e tabelas integrais ficam nas páginas de origem.

## Validação da revisão

Ao reproduzir a carga da amostra, use um banco de teste vazio ou um banco com apenas a revisão curada anterior. Reserve um banco separado para a fixture sintética. O importador preserva registros omitidos quando combina o lote com a revisão atual.

A `rd-04-amostra-br-2` foi importada em PostgreSQL 17.12 descartável após recriar a `rd-04-amostra-br-1`. O dry-run retornou `valid` e manteve a primeira revisão publicada. A importação retornou `published`, e a repetição retornou `unchanged`. Foram conferidos o conteúdo do lote exportado, os seis IDs e a preservação da revisão anterior. [Saídas do importador](https://github.com/gabrielcrzojo/RecomenDrive/blob/0f7f6ea5c02ea73d911a596dc36f2704e874dd0b/data/curadoria/validacao-rd-04.json) · [Revisão 2 exportada](https://github.com/gabrielcrzojo/RecomenDrive/blob/0f7f6ea5c02ea73d911a596dc36f2704e874dd0b/data/curadoria/revisao-rd-04-amostra-br-2.json) · [Revisão 1 exportada](https://github.com/gabrielcrzojo/RecomenDrive/blob/6745286bfb129b0fff6388803e262261bfd4c954/data/curadoria/revisao-rd-04-amostra-br-1.json)

```sh
pnpm catalog:migrate
pnpm catalog:import data/curadoria/amostra-br-2026-2027.json --revision rd-04-amostra-br-2 --dry-run
pnpm catalog:import data/curadoria/amostra-br-2026-2027.json --revision rd-04-amostra-br-2
pnpm --silent catalog:export --revision rd-04-amostra-br-2 > /tmp/revisao-rd-04-amostra-br-2.json
```

A instalação congelada, o lint, a verificação de tipos e o build da documentação passaram. A suíte de integração passou com 18 testes e o teste em Chromium também passou. O build padrão do Next.js encontrou um bloqueio de porta interna do Turbopack no ambiente local. O build passou com `pnpm build --webpack`.
