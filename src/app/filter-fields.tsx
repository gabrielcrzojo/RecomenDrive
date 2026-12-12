import { filters, type Filters } from "../recommendations/contract";

const transmission = {
  manual: "Manual", automatic: "Automático", cvt: "CVT", automated: "Automatizado",
  dual_clutch: "Dupla embreagem", single_speed: "Marcha única",
};
const bodies = {
  hatchback: "Hatch", sedan: "Sedã", suv: "SUV", pickup: "Picape", wagon: "Perua",
  van: "Van", coupe: "Cupê", convertible: "Conversível", other: "Outra",
};
const propulsion = {
  combustion: "Combustão", hybrid: "Híbrido", plug_in_hybrid: "Híbrido plug-in",
  battery_electric: "Elétrico a bateria", fuel_cell: "Célula de combustível",
};
const priorities = {
  luggage_space: "Porta-malas maior", cargo_capacity: "Maior carga útil", city_efficiency: "Eficiência urbana",
  urban_size: "Menor comprimento", lower_price: "Menor preço",
};

export const brl = new Intl.NumberFormat("pt-BR", { style: "currency", currency: "BRL" });

export function describe(f: Filters) {
  return [
    f.maxPriceCents !== undefined && `Até ${brl.format(f.maxPriceCents / 100)}`,
    f.transmission && transmission[f.transmission], f.bodyType && bodies[f.bodyType], f.powertrain && propulsion[f.powertrain],
    f.minSeats && `Pelo menos ${f.minSeats} lugares`,
    f.minPayloadKg !== undefined && `Carga a partir de ${f.minPayloadKg} kg`, f.requiresIsofix && "ISOFIX de série",
    ...(f.priorities ?? []).map((p, i) => `${i + 1}ª prioridade · ${priorities[p]}`),
  ].filter(Boolean).join(" · ") || "Todos os veículos elegíveis";
}

export function readFilters(form: HTMLFormElement) {
  const data = new FormData(form);
  const value = (name: string) => String(data.get(name) ?? "").trim();
  const price = value("price");
  const draft: Record<string, unknown> = {};
  if (price) {
    const match = /^(\d+|\d{1,3}(?:\.\d{3})+)(?:,(\d{1,2}))?$/.exec(price);
    if (!match) throw new Error("Informe o teto em reais com até duas casas decimais, por exemplo 130.000,50.");
    draft.maxPriceCents = Number(match[1].replaceAll(".", "") + (match[2] ?? "").padEnd(2, "0"));
  }
  for (const name of ["bodyType", "transmission", "powertrain"]) if (value(name)) draft[name] = value(name);
  for (const name of ["minSeats", "minPayloadKg"]) if (value(name)) draft[name] = Number(value(name));
  if (data.has("requiresIsofix")) draft.requiresIsofix = true;
  const ordered = data.getAll("priority").filter(Boolean);
  if (new Set(ordered).size !== ordered.length) throw new Error("Escolha prioridades diferentes ou deixe a posição livre.");
  if (ordered.length) draft.priorities = ordered;
  const parsed = filters.safeParse(draft);
  if (!parsed.success) throw new Error("Confira o teto máximo de R$ 21.474.836,47, os lugares e a carga útil.");
  return parsed.data;
}

function Select({ name, label, options, value }: {
  name: string; label: string; options: Record<string, string>; value?: string;
}) {
  return <label>{label}<select name={name} defaultValue={value ?? ""}>
    <option value="">Sem preferência</option>
    {Object.entries(options).map(([key, text]) => <option key={key} value={key}>{text}</option>)}
  </select></label>;
}

export function FilterFields({ initial: f }: { initial: Filters }) {
  return <div className="fields">
    <label>Teto de preço (R$)<input name="price" inputMode="decimal" placeholder="Ex. 130.000,00"
      defaultValue={f.maxPriceCents === undefined ? "" : (f.maxPriceCents / 100).toFixed(2).replace(".", ",")} /></label>
    <Select label="Câmbio" name="transmission" options={transmission} value={f.transmission} />
    <Select label="Carroceria" name="bodyType" options={bodies} value={f.bodyType} />
    <Select label="Propulsão" name="powertrain" options={propulsion} value={f.powertrain} />
    <label>Mínimo de lugares<input name="minSeats" type="number" min="1" step="1" defaultValue={f.minSeats} /></label>
    <label>Carga útil mínima (kg)<input name="minPayloadKg" type="number" min="0" step="any" defaultValue={f.minPayloadKg} /></label>
    <label className="check"><input name="requiresIsofix" type="checkbox" defaultChecked={f.requiresIsofix} /> Exigir ISOFIX de série</label>
    {[0, 1, 2].map(i => <Select key={i} label={`${i + 1}ª prioridade`} name="priority" options={priorities} value={f.priorities?.[i]} />)}
  </div>;
}
