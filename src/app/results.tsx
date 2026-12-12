import type { RecommendationResponse } from "../recommendations/contract";
import { brl, describe } from "./filter-fields";

type CatalogAnswer = Extract<RecommendationResponse["body"], { status: "ok" | "empty" }>;

export function Results({ answer }: { answer: CatalogAnswer }) {
  return <section aria-label="Resultado da busca">
    <h2>{answer.status === "ok" ? "Versões recomendadas" : "Nenhuma versão confirmada"}</h2>
    <p><strong>Filtros aplicados</strong> · {describe(answer.filters)}</p>
    <p className="muted">Revisão {answer.revision}</p>
    {answer.coverage.code === "no_eligible" && <p>Nenhuma versão atende a todos os critérios. Ajuste os filtros e busque novamente.</p>}
    {answer.coverage.unverifiedVersions > 0 && <p>Faltam dados para confirmar {answer.coverage.unverifiedVersions} versão(ões). Você pode flexibilizar um critério e buscar novamente.</p>}
    {answer.comparisonNotes?.map(note => <p key={note}>{note}</p>)}
    <div className="cards">{answer.results.map(r => <article key={r.versionId}>
      <p className="muted">Ano-modelo {r.modelYear}</p>
      <h3>{r.name}</h3>
      <p className="price">{brl.format(r.price.amountCents / 100)}</p>
      <p>Preço de tabela · Brasil · <time dateTime={r.price.referenceDate}>{r.price.referenceDate.split("-").reverse().join("/")}</time></p>
      <a href={r.price.source.url}>Consultar fonte do preço</a>
      <h4>Por que apareceu</h4>
      <ul>{r.reasons.map((reason, i) => <li key={i}>{reason.text} <a href={reason.source.url}>Fonte</a></li>)}</ul>
    </article>)}</div>
  </section>;
}
