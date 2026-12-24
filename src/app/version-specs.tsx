import { useId, type ReactNode } from "react";
import { formatPriceReference } from "../recommendations/price-reference";
import { energyGroups } from "../versions/comparison";
import type { MarkerField, VersionDetails, VersionMarker } from "../versions/contract";
import { brl } from "./filter-fields";
import { VehicleViewer } from "./vehicle-viewer";

const markerLabels: Record<MarkerField, string> = {
  power: "Potência", top_speed: "Velocidade máxima", zero_to_hundred: "Aceleração de 0 a 100 km/h",
  consumption: "Consumo", range: "Autonomia", seats: "Lugares", length: "Comprimento",
  width: "Largura", height: "Altura", wheelbase: "Entre-eixos", trunk: "Porta-malas (L)",
  payload: "Carga útil (kg)", isofix: "ISOFIX",
};
const states = { unknown: "Indisponível", optional: "Opcional", absent: "Não ofertado", not_applicable: "Não aplicável" };
const fuels = { gasoline: "Gasolina", ethanol: "Etanol", diesel: "Diesel", electricity: "Eletricidade",
  natural_gas: "Gás natural", hydrogen: "Hidrogênio" };
const cycles = { city: "Urbano", highway: "Rodoviário", combined: "Combinado", other: "Outro ciclo" };
const number = new Intl.NumberFormat("pt-BR", { maximumFractionDigits: 20 });

type SpecRow = { key: string; title: string; detail?: string; note?: string; cells: ReactNode[] };

function markersCell(markers: VersionMarker[], version: VersionDetails, fallback = "Indisponível") {
  if (!markers.length) return <span className="muted">{fallback}</span>;
  return markers.map(marker => {
    const value = marker.state !== "known" ? states[marker.state]
      : typeof marker.value === "number" ? [number.format(marker.value), marker.unit].filter(Boolean).join(" ")
      : "Sim";
    const energy = marker.fuel && marker.cycle
      ? `${fuels[marker.fuel]} · ${cycles[marker.cycle]} · ${marker.unit} · ${marker.protocol}` : undefined;
    const subject = [markerLabels[marker.field], energy].filter(Boolean).join(" · ");
    return <div className="spec-value" key={marker.id}>
      <strong>{value}</strong>
      {marker.state !== "known" && energy && <p className="muted">{energy}</p>}
      {marker.condition && <p className="muted">{marker.condition}</p>}
      <a href={marker.source.url} title={marker.source.title} target="_blank" rel="noreferrer"
        aria-label={`Fonte de ${subject} de ${version.name} · ano-modelo ${version.modelYear} · ${marker.source.publisher} (abre em nova aba)`}>
        Fonte · {marker.source.publisher}
      </a>
      <p className="muted">{marker.location}</p>
    </div>;
  });
}

function SpecsTable({ title, versions, rows }: { title: string; versions: VersionDetails[]; rows: SpecRow[] }) {
  const id = useId();
  return <section className="spec-section" aria-labelledby={`${id}-heading`}>
    <h3 id={`${id}-heading`}>{title}</h3>
    <table className="spec-table" role="table" aria-labelledby={`${id}-heading`}>
      <thead role="rowgroup"><tr role="row">
        <th scope="col" role="columnheader">Dados da versão</th>
        {versions.map(version => <th key={version.versionId} scope="col" role="columnheader"
          id={`${id}-version-${version.versionId}`}>{version.name} · {version.modelYear}</th>)}
      </tr></thead>
      <tbody role="rowgroup">{rows.map(row => <tr key={row.key} role="row">
        <th scope="row" role="rowheader" id={`${id}-field-${row.key}`}>
          {row.title}
          {row.detail && <span className="spec-note">{row.detail}</span>}
          {row.note && <span className="spec-note">{row.note}</span>}
        </th>
        {versions.map((version, i) => <td key={version.versionId} role="cell"
          headers={`${id}-field-${row.key} ${id}-version-${version.versionId}`}>
          {versions.length > 1 && <div className="spec-cell-context" aria-hidden="true">
            {i > 0 && <p><strong>{row.title}</strong>{row.detail && ` · ${row.detail}`}</p>}
            <p>{version.name} · {version.modelYear}</p>
          </div>}
          {row.cells[i]}
        </td>)}
      </tr>)}</tbody>
    </table>
  </section>;
}

export function VersionSpecs({ versions }: { versions: VersionDetails[] }) {
  const multiple = versions.length > 1;
  const fieldRow = (field: MarkerField): SpecRow => ({
    key: field, title: markerLabels[field],
    note: field === "top_speed" ? "Dado informativo" : undefined,
    cells: versions.map(version => markersCell(version.markers.filter(item => item.field === field), version)),
  });

  function energyRows(field: "consumption" | "range"): SpecRow[] {
    const groups = energyGroups(versions, field);
    if (!groups.length) return [fieldRow(field)];
    const rows = groups.map(({ reference, byVersion, comparable, differences }, i): SpecRow => {
      const difference = differences.length ? new Intl.ListFormat("pt-BR").format(differences) : "";
      const note = !multiple ? undefined
        : comparable ? difference ? `Comparação direta entre as medições desta linha. Outros dados diferem em ${difference}.`
          : "Medições com combustível, ciclo, unidade e protocolo compatíveis."
        : difference ? `Comparação direta suspensa por diferença de ${difference}.`
          : "Comparação direta suspensa por falta de outra medição compatível.";
      return {
        key: `${field}-${i}`,
        title: markerLabels[field],
        detail: [reference.fuel && fuels[reference.fuel], reference.cycle && cycles[reference.cycle],
          reference.unit, reference.protocol].filter(Boolean).join(" · "),
        note,
        cells: versions.map(version => markersCell(byVersion.get(version.versionId) ?? [], version, "Sem medição neste grupo")),
      };
    });
    const measurements = versions.map(version => version.markers.filter(marker => marker.field === field));
    if (measurements.some(items => !items.length || items.some(item => item.state !== "known"))) {
      rows.push({ key: field, title: markerLabels[field], cells: versions.map((version, i) =>
        markersCell(measurements[i].filter(item => item.state !== "known"), version,
          measurements[i].length ? "Medições acima" : "Indisponível")) });
    }
    return rows;
  }

  return <>
    <SpecsTable title="Identificação e preço" versions={versions} rows={[
      { key: "identity", title: "Versão", cells: versions.map(v => <>
        <strong>{v.make} {v.model} {v.trim}</strong>
        <p className="muted">Ano-modelo {v.modelYear} · Geração {v.generation} · {v.engine} · {v.transmission}</p>
      </>) },
      { key: "price", title: "Preço de tabela", cells: versions.map(({ price, priceLocation, name, modelYear }) => {
        const reference = formatPriceReference(price.referenceDate, price.source.id);
        return <>
          <strong>{brl.format(price.amountCents / 100)}</strong>
          <p className="muted">Brasil · <time dateTime={reference.dateTime}>{reference.label}</time></p>
          <a href={price.source.url} target="_blank" rel="noreferrer"
            aria-label={`Consultar fonte do preço de ${name} · ano-modelo ${modelYear} (abre em nova aba)`}>Consultar fonte do preço</a>
          <p className="muted">{priceLocation}</p>
        </>;
      }) },
    ]} />
    {!multiple && <VehicleViewer key={versions[0].versionId} name={`${versions[0].make} ${versions[0].model} ${versions[0].trim} ${versions[0].modelYear}`}
      media={versions[0].media} />}
    <SpecsTable title="Desempenho" versions={versions} rows={(["power", "top_speed", "zero_to_hundred"] as const).map(field => fieldRow(field))} />
    <SpecsTable title="Economia" versions={versions} rows={[...energyRows("consumption"), ...energyRows("range")]} />
    <SpecsTable title="Espaço" versions={versions}
      rows={(["seats", "length", "width", "height", "wheelbase", "trunk", "payload"] as const).map(field => fieldRow(field))} />
    <SpecsTable title="Equipamentos" versions={versions} rows={[fieldRow("isofix")]} />
  </>;
}
