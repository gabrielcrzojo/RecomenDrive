# Amostra brasileira do catálogo

A RD-04 reúne seis versões de quatro modelos vendidos no Brasil, com ano-modelo 2026 ou 2027. A coleta foi fechada em 10/12/2026. O lote usa o mesmo [contrato do importador](./catalogo.md) da RD-03 e fica em `data/curadoria/`. [Issue #4](https://github.com/gabrielcrzojo/RecomenDrive/issues/4) · [Lote curado](https://github.com/gabrielcrzojo/RecomenDrive/blob/main/data/curadoria/amostra-br-2026-2027.json)

## Versões para a triagem 3D

As duas versões do Tera acrescentam diferenças de motor, câmbio e preço. As duas do Dolphin Mini acrescentam diferenças de bateria, autonomia e preço. A amostra preserva os quatro modelos do recorte inicial. Use os IDs abaixo ao registrar os vínculos de mídia na [RD-05](https://github.com/gabrielcrzojo/RecomenDrive/issues/5).

| Versão | ID | Ano-modelo | Preço de tabela (centavos) | Referência |
| --- | --- | ---: | ---: | --- |
| Volkswagen Polo Track 1.0 MPI manual | `vw-polo-g6-2026-mpi-m5-track` | 2026 | 9.669.000 | 20/05/2026, [Volkswagen](https://newsroom-br.itd.vw.com.br/news/2875) |
| Volkswagen Tera MPI 1.0 manual | `vw-tera-g1-2026-mpi-m5` | 2026 | 10.719.000 | 08/06/2026, [Volkswagen](https://www.vwnews.com.br/news/2890) |
| Volkswagen Tera Comfort 170 TSI automático | `vw-tera-g1-2026-170-tsi-a6-comfort` | 2026 | 13.319.000 | 20/05/2026, [Volkswagen](https://newsroom-br.itd.vw.com.br/news/2875) |
| BYD Dolphin Mini GL, 5 lugares | `byd-dolphin-mini-g1-2027-gl-30-08-kwh` | 2027 | 11.899.000 | 10/12/2026, [BYD](https://prod2.byd.com/br/Calculadorafinanceira) |
| BYD Dolphin Mini GS, 5 lugares | `byd-dolphin-mini-g1-2027-gs-38-88-kwh` | 2027 | 11.999.000 | 10/12/2026, [BYD](https://prod2.byd.com/br/Calculadorafinanceira) |
| Fiat Strada Endurance Cabine Plus 1.3 manual | `fiat-strada-g2-2027-13-m5-endurance-cabine-plus` | 2027 | 11.699.000 | 10/12/2026, [Fiat](https://strada.fiat.com.br/monte.html/?year=2027) |

Nos três Volkswagen, a referência é o valor cheio zero-quilômetro publicado pela fabricante para a linha 2026. No Polo Track e no Tera Comfort, ele aparece antes do desconto da parceria. No Tera MPI, a Volkswagen identifica expressamente o preço de tabela. Os configuradores consultados em dezembro exibiam a linha VW 2027. A disponibilidade registra comercialização na data comprovada pela evidência, e os preços VW correspondem a períodos anteriores à coleta. As ofertas vinculadas seguem em registros próprios, com região quando informada. [Volkswagen, referência de maio](https://newsroom-br.itd.vw.com.br/news/2875) · [Volkswagen, referência de junho](https://www.vwnews.com.br/news/2890)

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
| Comprimento | V | A | A | V | V | V |
| Largura | V | V | V | V | V | V |
| Altura | V | A | A | V | V | V |
| Entre-eixos | V | V | V | V | V | V |
| Potência | V | V | V | V | V | V |
| Velocidade máxima | V | V | V | V | V | V |
| 0–100 km/h | V | V | V | V | V | A |
| Consumo | A | V | V | V | V | V |
| Autonomia elétrica | N/A | N/A | N/A | V | V | N/A |
| **Verificados / aplicáveis** | **24/25** | **23/25** | **23/25** | **25/26** | **25/26** | **23/24** |

A busca verificou **94,7% dos campos aplicáveis** (143 de 151). Das 156 células da matriz, oito ficaram sem valor verificado e cinco são não aplicáveis. Os 14 campos obrigatórios de publicação foram verificados nas seis versões (84/84, **100%**).

### Medições de energia

Use a edição de 09/12/2026 do PBEV, 18º ciclo. O ano-modelo está nos documentos comerciais ou técnicos da variante. Os ensaios do PBEV usam gasolina de referência E22. Os números elétricos da tabela abaixo vêm das colunas de índice energético e autonomia elétrica, sem subdivisão de cidade e estrada nessas colunas. [Tabela PBEV](https://www.gov.br/inmetro/pt-br/assuntos/regulamentacao/avaliacao-da-conformidade/programa-brasileiro-de-etiquetagem/tabelas-de-eficiencia-energetica/veiculos-automotivos-pbe-veicular/mascara-pbev-2026_19_jan-rev01.pdf/@@download/file)

| Variante na tabela | Etanol cidade / estrada (km/L) | Gasolina cidade / estrada (km/L) | Eletricidade (MJ/km) | Autonomia elétrica (km) |
| --- | --- | --- | ---: | ---: |
| `POLO TRACK 1.0 MPI`, p. 2 | A / A | A / A | N/A | N/A |
| `TERA MPI`, p. 2 | 9,3 / 10,4 | 13,4 / 15,0 | N/A | N/A |
| `TERA COMFORT TSI`, p. 6 | 8,6 / 10,3 | 12,2 / 14,5 | N/A | N/A |
| `DOLPHIN MINI GL 5 EV`, p. 1 | N/A | N/A | 0,39 | 224 |
| `DOLPHIN MINI GS 5 EV`, p. 1 | N/A | N/A | 0,41 | 280 |
| `STRADA ENDURAN CS13`, p. 9 | 9,1 / 10,1 | 13,0 / 14,7 | N/A | N/A |

### Correspondências, lacunas e conflitos

- **Polo Track**. A linha específica do Track no PBEV tem o índice energético de 1,48 MJ/km e deixa em branco as quatro células de km/L. O contrato exige um combustível para normalizar a observação. Os valores da linha `POLO MPI` pertencem a outra linha de homologação. [PBEV, p. 2](https://www.gov.br/inmetro/pt-br/assuntos/regulamentacao/avaliacao-da-conformidade/programa-brasileiro-de-etiquetagem/tabelas-de-eficiencia-energetica/veiculos-automotivos-pbe-veicular/mascara-pbev-2026_19_jan-rev01.pdf/@@download/file#page=2)
- **Tera**. O Comfort de 2026 corresponde à linha 170 TSI com transmissão A-6. A linha 2027 mudou para 200 TSI e A-8. O manual MY26 apresenta faixas de comprimento e altura sem vincular cada extremo a uma versão. Para o MPI, a VW divulgou 13,2 e 14,7 km/L com gasolina em fevereiro. O lote conserva essa observação e seleciona os 13,4 e 15,0 km/L da linha correspondente no PBEV de dezembro. A causa da divergência de consumo segue em revisão. [Manual Tera 2026](https://www.vw.com.br/idhub/content/dam/onehub_pkw/importers/br/literatura-de-bordo/manual-tera/Manual_de_instrucoes_Tera_26A.5B1.TER.66.pdf) · [Linha 2027](https://www.vwnews.com.br/news/3114) · [Comunicado sobre o MPI](https://vwnews.com.br/news/2740)
- **Dolphin Mini**. O configurador identifica GL e GS de cinco lugares como Brazil SKD-2 e mostra autonomias comerciais de 300 e 380 km sem indicar o protocolo no seletor. A ficha brasileira e as linhas `GL 5 EV` e `GS 5 EV` coincidem em 224 e 280 km. A seleção usa o PBEV e conserva os valores comerciais com seu protocolo indefinido. A carga útil das duas versões fica em revisão porque a ficha fornece as massas sem declarar a capacidade nem as condições do peso em ordem de marcha. [Configurador BYD](https://prod2.byd.com/br/Calculadorafinanceira) · [Ficha técnica BYD](https://www.byd.com/br/car/dolphin-mini)
- **Strada Endurance**. O manual MY27 confirma 720 kg de carga útil e 1.354 L de caçamba. O campo de porta-malas é não aplicável. A cabine tem dois lugares, e o manual veda o ISOFIX no banco dianteiro do passageiro. A altura selecionada é a da configuração sem barras de teto (1.577 mm). A medida com barras (1.612 mm) fica como observação. O manual MY27 confirma a velocidade máxima. O 0–100 permanece em revisão porque a rede Fiat divulga 11,6 s sem a condição de medição e a ficha de fábrica que informa etanol é do MY24. [Fiat, manual MY27](https://document-uploader-service.k8s.fcalatam.com.br/v1/file/download/MANUAL_SERVICE/6aa7fb427309f8108b1febae?file_name=MANUAIS-DE-BORDO-STRADA_2026-2027-ED03-02-09-2026.pdf) · [Leauto, ficha MY27](https://www.fiat.grupoleauto.com.br/fiat-leauto-campinho/novos/fiat-strada) · [Fiat, ficha MY24](https://www.media.stellantis.com/br-pt/download-model-document/256?v=1753795003)

Nos três Volkswagen, a carga útil foi calculada pela diferença entre o PBT e o peso em ordem de marcha da configuração básica documentada no manual. O lote versiona os fatos individuais, unidades, referências e notas de curadoria. Os documentos, imagens e tabelas integrais ficam nas páginas de origem.

## Validação da revisão

A revisão `rd-04-amostra-br-1` foi importada em banco local descartável, com PostgreSQL 17.12 e as migrações do repositório. O dry-run retornou `valid` com `publishedRevision: null`. A aplicação retornou `published`, e a repetição retornou `unchanged`. A exportação da revisão confirma quatro modelos e seis versões. [Saídas do importador](https://github.com/gabrielcrzojo/RecomenDrive/blob/main/data/curadoria/validacao-rd-04.json) · [Revisão exportada](https://github.com/gabrielcrzojo/RecomenDrive/blob/main/data/curadoria/revisao-rd-04-amostra-br-1.json)

```sh
pnpm catalog:migrate
pnpm catalog:import data/curadoria/amostra-br-2026-2027.json --revision rd-04-amostra-br-1 --dry-run
pnpm catalog:import data/curadoria/amostra-br-2026-2027.json --revision rd-04-amostra-br-1
pnpm --silent catalog:export --revision rd-04-amostra-br-1 > /tmp/revisao-rd-04-amostra-br-1.json
```

A instalação congelada, o lint, a verificação de tipos e o build da documentação passaram. A suíte de integração passou com 18 testes e o teste em Chromium também passou. O build padrão do Next.js encontrou um bloqueio de porta interna do Turbopack no ambiente local. O build passou com `pnpm build --webpack`.
