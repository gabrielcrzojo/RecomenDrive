# RecomenDrive

[Demo pública do MVP](https://recomendrive.vercel.app) · [Release v0.1.0 e evidências](./diario.md#fechamento-rd-20) · [Changelog no repositório](https://github.com/gabrielcrzojo/RecomenDrive/blob/main/CHANGELOG.md)

**Arquitetura:** navegador → API Next.js → interpretação híbrida (regras, catálogo e Groq) → validação Zod → filtros SQL no PostgreSQL → ranking e explicações TypeScript. A busca manual pula a interpretação. O showroom obtém a mídia aprovada do Blob somente após a abertura. Veja o [contrato](./contrato-busca.md), a [API](./api-recomendacoes.md) e as [decisões](#decisoes-de-arquitetura).

[Planejamento](./planejamento.md) · [Catálogo](./catalogo.md) · [Diário](./diario.md) · [Contribuição](./contribuicao.md)

[Sprint 3 · Entregas e evidências](./planejamento.md#sprint-3) · [Revisão móvel da RD-15](./diario.md#revisao-movel-rd-15) · [Sprint 4 · Entrada e entregas](./planejamento.md#sprint-4) · [Dicionário do catálogo](./dicionario-catalogo.md)

[Expansão pós-MVP da galeria 3D](./expansao-showrooms.md) · [Produção 3D automotiva](./producao-3d.md) · [Triagem do piloto 3D](./triagem-piloto-3d.md) · [Manifesto do Dolphin Mini GS](./manifesto-dolphin-mini-gs.md)

[Amostra brasileira do catálogo](./amostra-catalogo.md) · [Ampliação brasileira do catálogo](./ampliacao-rd-11.md) · [Contrato de busca](./contrato-busca.md)

[Auditoria técnica pós-Sprint 1](./auditoria-sprint-1.md)

## Requisitos funcionais

- [RF-01 · Busca textual.](./requisitos.md#rf-01)
- [RF-02 · Busca manual.](./requisitos.md#rf-02)
- [RF-03 · Esclarecimento.](./requisitos.md#rf-03)
- [RF-04 · Resultado.](./requisitos.md#rf-04)
- [RF-05 · Comparação e ficha.](./requisitos.md#rf-05)
- [RF-06 · Showroom.](./requisitos.md#rf-06)
- [RF-07 · Importação.](./requisitos.md#rf-07)
- [RF-08 · Falhas.](./requisitos.md#rf-08)
- [RF-09 · Documentação estática.](./requisitos.md#rf-09)

## Regras de negócio

- [BR-01 · Identidade.](./requisitos.md#br-01)
- [BR-02 · Orçamento.](./requisitos.md#br-02)
- [BR-03 · Obrigatórios.](./requisitos.md#br-03)
- [BR-04 · Preferências.](./requisitos.md#br-04)
- [BR-05 · Comparabilidade.](./requisitos.md#br-05)
- [BR-06 · Ordem reproduzível.](./requisitos.md#br-06)
- [BR-07 · Mídia.](./requisitos.md#br-07)
- [BR-08 · Revisão e lacunas.](./requisitos.md#br-08)
- [BR-09 · Desempenho.](./requisitos.md#br-09)

## Requisitos não funcionais

- [RNF-01 · Latência.](./requisitos.md#rnf-01)
- [RNF-02 · Interpretação.](./requisitos.md#rnf-02)
- [RNF-03 · Acessibilidade.](./requisitos.md#rnf-03)
- [RNF-04 · Desempenho 3D.](./requisitos.md#rnf-04)
- [RNF-05 · Segurança e privacidade.](./requisitos.md#rnf-05)
- [RNF-06 · Reprodutibilidade.](./requisitos.md#rnf-06)
- [RNF-07 · Implantação e recuperação.](./requisitos.md#rnf-07)
- [RNF-08 · Documentação.](./requisitos.md#rnf-08)

## Decisões de arquitetura

- [ADR-01 · Aplicação e catálogo / Aceito.](./requisitos.md#adr-01)
- [ADR-02 · Recomendador / Aceito.](./requisitos.md#adr-02)
- [ADR-03 · Inferência / Aceito e em avaliação.](./requisitos.md#adr-03)
- [ADR-04 · Publicação 3D / Aceito.](./requisitos.md#adr-04)
- [ADR-05 · Dados e releases / Aceito.](./requisitos.md#adr-05)
- [ADR-06 · Documentação / Aceito para o plano.](./requisitos.md#adr-06)

[API de recomendações e avaliação do piloto](./api-recomendacoes.md)

[Proteção e operação da demo · RD-18](./operacao-demo.md)
