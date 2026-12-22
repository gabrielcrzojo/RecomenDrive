import { useEffect, useId, useRef, useState, type RefObject } from "react";
import type { RecommendationResponse } from "../recommendations/contract";
import { versionErrors, versionResponse, versionsEndpoint, type VersionDetails } from "../versions/contract";
import { VersionSpecs } from "./version-specs";

export type Result = Extract<RecommendationResponse["body"], { status: "ok" }>["results"][number];
type PanelState = { versions: VersionDetails[] } | { message: string; searchAgain?: boolean };

export function VersionPanel({ dialog, revision, selected, onClose, onRemove, onSearchAgain }: {
  dialog: RefObject<HTMLDialogElement | null>;
  revision: string;
  selected: Result[];
  onClose: () => void;
  onRemove: (versionId: string) => void;
  onSearchAgain: () => void;
}) {
  const [attempt, retry] = useState(0);
  const [loaded, setLoaded] = useState<{ selected: Result[]; attempt: number; state: PanelState }>();
  const state = loaded?.selected === selected && loaded.attempt === attempt ? loaded.state : undefined;
  const title = useId();
  const closeButton = useRef<HTMLButtonElement>(null);
  const comparing = selected.length > 1;

  useEffect(() => {
    const element = dialog.current;
    if (element && !element.open) {
      element.showModal();
      closeButton.current?.focus();
    }
  }, [dialog]);

  useEffect(() => {
    const controller = new AbortController();
    const params = new URLSearchParams({ revision });
    for (const { versionId } of selected) params.append("versionId", versionId);
    const finish = (state: PanelState) => {
      if (!controller.signal.aborted) setLoaded({ selected, attempt, state });
    };

    async function load() {
      try {
        const response = await fetch(`${versionsEndpoint}?${params}`, { signal: controller.signal, cache: "no-store" });
        const { body } = versionResponse.parse({ http: response.status, body: await response.json() });
        if (body.status === "error") {
          finish({ message: versionErrors[body.code], searchAgain: body.code === "revision_changed" || body.code === "version_not_found" });
          return;
        }
        if (body.revision !== revision || body.versions.length !== selected.length || body.versions.some((version, i) => {
          const card = selected[i];
          const price = version.price;
          return version.versionId !== card.versionId || version.name !== card.name || version.modelYear !== card.modelYear
            || price.amountCents !== card.price.amountCents || price.referenceDate !== card.price.referenceDate
            || price.source.id !== card.price.source.id || price.source.url !== card.price.source.url;
        })) throw new Error("Ficha divergente do resultado da busca");
        finish({ versions: body.versions });
      } catch {
        finish({ message: versionErrors.catalog_unavailable });
      }
    }

    void load();
    return () => controller.abort();
  }, [revision, selected, attempt]);

  return <dialog ref={dialog} className="version-panel" aria-labelledby={title} onCancel={event => {
    event.preventDefault();
    onClose();
  }}>
    <header className="version-panel-header">
      <div>
        <h2 id={title}>{comparing ? `Comparação de ${selected.length} versões` : "Ficha da versão"}</h2>
        <p className="muted">Revisão {revision}</p>
      </div>
      <button ref={closeButton} className="secondary" onClick={onClose}>Fechar</button>
    </header>
    <div className="version-panel-body">
      {!comparing && (!state || "message" in state) && <p>{selected[0].name} · {selected[0].modelYear}</p>}
      {comparing && <ul className="version-selection" aria-label="Versões na comparação">
        {selected.map(version => <li key={version.versionId}>
          <span>{version.name} · {version.modelYear}</span>
          <button className="secondary" aria-label={`Remover ${version.name} · ano-modelo ${version.modelYear}`} onClick={() => {
            closeButton.current?.focus();
            onRemove(version.versionId);
          }}>Remover</button>
        </li>)}
      </ul>}
      <p role="status" className={state && "versions" in state ? "sr-only" : "feedback"}>
        {!state ? "Carregando dados das versões…" : "message" in state ? state.message : "Dados das versões carregados."}
      </p>
      {state && ("versions" in state ? <VersionSpecs versions={state.versions} />
        : <div className="actions">{state.searchAgain
          ? <button onClick={onSearchAgain}>Refazer busca</button>
          : <button onClick={() => {
            closeButton.current?.focus();
            retry(n => n + 1);
          }}>Tentar novamente</button>}</div>)}
    </div>
  </dialog>;
}
