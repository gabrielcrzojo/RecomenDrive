"use client";

import { useEffect, useRef, useState } from "react";
import { endpoint, response, textQuery, type Filters, type RecommendationRequest, type RecommendationResponse } from "../recommendations/contract";
import { describe, FilterFields, readFilters } from "./filter-fields";
import { Results } from "./results";

const messages = {
  invalid_request: "Pedido inválido. Confira os campos e envie novamente.",
  rate_limited: "Limite de interpretações atingido. Tente mais tarde ou use a busca manual.",
  ai_unavailable: "A interpretação está indisponível. Continue pela busca manual.",
  catalog_unavailable: "O catálogo está indisponível. A consulta depende da recuperação do banco. Tente novamente mais tarde.",
};

export default function Home() {
  const [query, setQuery] = useState("");
  const [initial, setInitial] = useState<Filters>({});
  const [manual, setManual] = useState(false);
  const [formVersion, setFormVersion] = useState(0);
  const [pending, setPending] = useState(false);
  const [answer, setAnswer] = useState<RecommendationResponse["body"]>();
  const [searchVersion, setSearchVersion] = useState(0);
  const [interpretedDraft, setInterpretedDraft] = useState<Filters>();
  const [message, setMessage] = useState("");
  const current = useRef<AbortController | null>(null);
  const searchStatus = useRef<HTMLParagraphElement>(null);
  const manualForm = useRef<HTMLFormElement>(null);
  const filterEdits = useRef(0);
  useEffect(() => () => current.current?.abort(), []);

  function cancel() {
    current.current?.abort();
    setPending(false);
  }

  function loadFilters(filters: Filters) {
    setInitial(filters);
    setFormVersion(n => n + 1);
    setInterpretedDraft(undefined);
  }

  async function search(input: RecommendationRequest) {
    cancel();
    const controller = new AbortController();
    const submittedFilterEdits = filterEdits.current;
    current.current = controller;
    setSearchVersion(version => version + 1);
    setPending(true);
    setAnswer(undefined);
    setInterpretedDraft(undefined);
    setMessage("");
    try {
      const result = await fetch(endpoint, {
        method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(input), signal: controller.signal,
      });
      const { body } = response.parse({ http: result.status, body: await result.json() });
      if (controller.signal.aborted) return;
      setAnswer(body);
      if (body.status === "error") {
        setMessage(messages[body.code]);
        if (input.mode === "text") setManual(true);
      } else {
        if (input.mode === "text") {
          if (filterEdits.current === submittedFilterEdits) {
            loadFilters(body.filters);
          } else setInterpretedDraft(body.filters);
          setManual(true);
        }
        if (body.status === "clarification") setMessage(body.question.text);
        else setMessage(body.status === "ok" ? `Busca concluída. Versões encontradas: ${body.results.length}.` : "Busca concluída sem versões confirmadas.");
      }
    } catch {
      if (!controller.signal.aborted) {
        setMessage("Falha na comunicação com a busca. Confira a conexão e tente novamente.");
        if (input.mode === "text") setManual(true);
      }
    } finally {
      if (!controller.signal.aborted) setPending(false);
    }
  }

  return <main>
    <header><p className="brandline">Guia de carros brasileiros</p><h1>RecomenDrive</h1></header>
    <section className="panel" aria-labelledby="search-title">
      <h2 id="search-title">Encontre seu carro</h2>
      <form onSubmit={event => {
        event.preventDefault();
        const parsed = textQuery.safeParse(query);
        if (!parsed.success) {
          cancel();
          setAnswer(undefined);
          setMessage("Descreva o carro em 1 a 500 caracteres.");
          return;
        }
        void search({ mode: "text", query: parsed.data });
      }}>
        <label>Que carro você procura?<textarea value={query} rows={3}
          placeholder="Ex. Volkswagen Polo manual até R$ 100 mil"
          onChange={event => setQuery(event.target.value)} /></label>
        <div className="actions"><button>Buscar por descrição</button>
          <button type="button" className="secondary" aria-expanded={manual} aria-controls="manual"
            onClick={() => setManual(value => !value)}>{manual ? "Recolher filtros" : "Abrir busca manual"}</button></div>
      </form>
      <p ref={searchStatus} role="status" tabIndex={-1} className="feedback">{pending ? "Consultando…" : message}</p>
      {interpretedDraft && <div>
        <p><strong>Filtros interpretados</strong> · {describe(interpretedDraft)}</p>
        <button type="button" className="secondary" onClick={() => {
          loadFilters(interpretedDraft);
          setManual(true);
        }}>Carregar filtros da interpretação</button>
      </div>}
      <form ref={manualForm} id="manual" hidden={!manual} onChange={() => { filterEdits.current += 1; }} onSubmit={event => {
        event.preventDefault();
        try {
          void search({ mode: "manual", filters: readFilters(event.currentTarget) });
        } catch (error) {
          cancel();
          setAnswer(undefined);
          setMessage(error instanceof Error ? error.message : messages.invalid_request);
        }
      }}>
        <h3>Revisar filtros</h3>
        <FilterFields key={formVersion} initial={initial} />
        <button>Buscar com estes filtros</button>
      </form>
    </section>
    {answer && (answer.status === "ok" || answer.status === "empty") && <Results key={searchVersion} answer={answer} onEdit={field => {
      setManual(true);
      requestAnimationFrame(() => {
        const input = manualForm.current?.elements.namedItem(field);
        if (input instanceof HTMLInputElement) input.focus();
      });
    }} onSearchAgain={() => {
      searchStatus.current?.focus();
      void search({ mode: "manual", filters: answer.filters });
    }} />}
  </main>;
}
