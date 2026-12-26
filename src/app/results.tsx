import { useRef, useState } from "react";
import type { RecommendationResponse } from "../recommendations/contract";
import { formatPriceReference } from "../recommendations/price-reference";
import { brl, describe } from "./filter-fields";
import { VersionPanel, type Result } from "./version-panel";

type CatalogAnswer = Extract<RecommendationResponse["body"], { status: "ok" | "empty" }>;

export function Results({ answer, onSearchAgain, onEdit }: {
  answer: CatalogAnswer;
  onSearchAgain: () => void;
  onEdit: (field: "price" | "vehicle") => void;
}) {
  const [selectedIds, setSelectedIds] = useState<string[]>([]);
  const [panel, setPanel] = useState<Result[]>();
  const dialog = useRef<HTMLDialogElement>(null);
  const opener = useRef<HTMLButtonElement>(null);
  const checkboxes = useRef(new Map<string, HTMLInputElement>());
  const selected = answer.results.filter(result => selectedIds.includes(result.versionId));
  const reason = answer.status === "empty" ? answer.emptyReason : undefined;

  function closePanel(focus: HTMLElement | null = opener.current) {
    dialog.current?.close();
    setPanel(undefined);
    focus?.focus();
  }

  return <section aria-label="Resultado da busca">
    <h2>{answer.status === "ok" ? "Versões recomendadas" : "Nenhuma versão confirmada"}</h2>
    <p><strong>Filtros aplicados</strong> · {describe(answer.filters)}</p>
    <p className="muted">Revisão {answer.revision}</p>
    {reason?.code === "above_budget" && <div>
      <p>O menor preço de tabela de {answer.filters.vehicle} que atende aos demais filtros é{" "}
        <strong>{brl.format(reason.minimumPrice.amountCents / 100)}</strong>, acima do teto de{" "}
        {brl.format(answer.filters.maxPriceCents! / 100)}.</p>
      <p><a href={reason.minimumPrice.source.url}>Consultar fonte do preço</a></p>
      <div className="actions"><button type="button" onClick={() => onEdit("price")}>Editar orçamento</button></div>
    </div>}
    {reason && reason.code !== "above_budget" && <div>
      <p>{reason.code === "vehicle_not_found" ? "Não encontramos esse modelo ou versão no catálogo publicado."
        : "Esse nome corresponde a mais de um modelo ou versão. Especifique a marca ou o acabamento."}</p>
      <div className="actions"><button type="button" onClick={() => onEdit("vehicle")}>Editar modelo ou versão</button></div>
    </div>}
    {!reason && answer.coverage.code === "no_eligible" && <p>Nenhuma versão atende a todos os critérios. Ajuste os filtros e busque novamente.</p>}
    {answer.coverage.unverifiedVersions > 0 && <p>Faltam dados para confirmar {answer.coverage.unverifiedVersions} versão(ões). Você pode flexibilizar um critério e buscar novamente.</p>}
    {answer.comparisonNotes?.map(note => <p key={note}>{note}</p>)}
    <div className="cards">{answer.results.map(r => {
      const priceReference = formatPriceReference(r.price.referenceDate, r.price.source.id);
      return <article key={r.versionId}>
        <p className="muted">Ano-modelo {r.modelYear}</p>
        <h3>{r.name}</h3>
        <p className="price">{brl.format(r.price.amountCents / 100)}</p>
        <p>Preço de tabela · Brasil · <time dateTime={priceReference.dateTime}>{priceReference.label}</time></p>
        <a href={r.price.source.url}>Consultar fonte do preço</a>
        <h4>Por que apareceu</h4>
        <ul>{r.reasons.map((reason, i) => <li key={i}>{reason.text} <a href={reason.source.url}>Fonte</a></li>)}</ul>
        <div className="actions">
          <button type="button" className="secondary" aria-haspopup="dialog" aria-label={`Ver ficha de ${r.name} · ano-modelo ${r.modelYear}`}
            onClick={event => {
              opener.current = event.currentTarget;
              setPanel([r]);
            }}>Ver ficha</button>
        </div>
        {answer.results.length > 1 && <label className="check compare-check">
          <input type="checkbox" ref={element => {
            if (element) checkboxes.current.set(r.versionId, element);
            else checkboxes.current.delete(r.versionId);
          }} checked={selectedIds.includes(r.versionId)} aria-label={`Selecionar ${r.name} · ano-modelo ${r.modelYear} para comparar`}
            onChange={event => {
              const checked = event.currentTarget.checked;
              setSelectedIds(ids => checked ? [...ids, r.versionId] : ids.filter(id => id !== r.versionId));
            }} /> Selecionar para comparar
        </label>}
      </article>;
    })}</div>
    {answer.results.length > 1 && <div className="actions compare-actions">
      <button type="button" disabled={selected.length < 2} aria-haspopup="dialog" onClick={event => {
        opener.current = event.currentTarget;
        setPanel(selected);
      }}>Comparar</button>
      <p aria-live="polite">{selected.length} de {answer.results.length} versões selecionadas</p>
    </div>}
    {panel && <VersionPanel dialog={dialog} revision={answer.revision} selected={panel} onClose={() => closePanel()}
      onRemove={versionId => {
        const remaining = panel.filter(version => version.versionId !== versionId);
        setSelectedIds(ids => ids.filter(id => id !== versionId));
        if (remaining.length > 1) setPanel(remaining);
        else closePanel(checkboxes.current.get(versionId) ?? null);
      }} onSearchAgain={() => {
        closePanel(null);
        onSearchAgain();
      }} />}
  </section>;
}
