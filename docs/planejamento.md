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
- **RD-07 — Consulta, ranking e razões.** Depende de RD-06. Usa SQL para elegibilidade e TypeScript para ordenação e explicação determinística.
- **RD-08 — Adaptador Groq.** Depende de RD-06. Integra GPT-OSS 20B com flag, chave apenas no servidor, saída validada, timeout e falhas tipadas. Preserva a busca manual quando a integração está indisponível.
- **RD-09 — Formulário e resultados.** Depende de RD-07 e RD-08. Integra busca textual, filtros editáveis, fontes e busca manual.
- **RD-10 — Avaliação inicial e documentação da API.** Depende de RD-09. O [guia da API e da avaliação](./api-recomendacoes.md) reúne o corpus de 24 pedidos rotulados, o contrato e as evidências da [issue #17](https://github.com/gabrielcrzojo/RecomenDrive/issues/17).

A revisão da Sprint 2 prevê um smoke autorizado da busca real na Preview com Groq e busca manual sobre o mesmo catálogo. Se faltar a chave, registre a pendência para o lançamento da busca textual. Vincule estes IDs às issues da Sprint 2 quando forem abertas.

# Sprint 3

- No início da RD-13, depois da triagem da RD-05 e da ampliação do catálogo na RD-11, confira a disponibilidade do teste gratuito do Rodin para a rodada experimental. Verifique as condições de prévia, exportação e uso no piloto. [Planos do Rodin](https://hyper3d.ai/pricing?lang=en) · [Guia de produção 3D](./producao-3d.md#geradores-3d)
