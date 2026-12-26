import { exclusionFields, filters, type Filters } from "../recommendations/contract";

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

const exclusionGroups = [
  { name: "excludedTransmissions", label: "Câmbios a excluir", options: transmission },
  { name: "excludedBodyTypes", label: "Carrocerias a excluir", options: bodies },
  { name: "excludedPowertrains", label: "Propulsões a excluir", options: propulsion },
] as const;

export const brl = new Intl.NumberFormat("pt-BR", { style: "currency", currency: "BRL" });

export function describe(f: Filters) {
  return [
    f.vehicle && `Modelo ou versão · ${f.vehicle}`,
    f.maxPriceCents !== undefined && `Até ${brl.format(f.maxPriceCents / 100)}`,
    f.bodyBudgets?.map(option =>
      `${bodies[option.bodyType]}${option.transmission ? ` · ${transmission[option.transmission]}` : ""} até ${brl.format(option.maxPriceCents / 100)}`
    ).join(" ou "),
    f.transmission && transmission[f.transmission], f.bodyType && bodies[f.bodyType], f.powertrain && propulsion[f.powertrain],
    f.minSeats && `Pelo menos ${f.minSeats} lugares`,
    f.minPayloadKg !== undefined && `Carga a partir de ${f.minPayloadKg} kg`, f.requiresIsofix && "ISOFIX de série",
    f.excludeIsofix && "Sem ISOFIX",
    ...exclusionGroups.flatMap(({ name, options }) => {
      const labels: Record<string, string> = options;
      return (f[name] ?? []).map(value => `Excluir ${labels[value]}`);
    }),
    ...(f.priorities ?? []).map((p, i) => `${i + 1}ª prioridade · ${priorities[p]}`),
  ].filter(Boolean).join(" · ") || "Todos os veículos elegíveis";
}

function readBudget(price: string) {
  const match = /^(\d+|\d{1,3}(?:\.\d{3})+)(?:,(\d{1,2}))?$/.exec(price);
  if (!match) throw new Error("Informe o teto em reais com até duas casas decimais, por exemplo 130.000,50.");
  return Number(match[1].replaceAll(".", "") + (match[2] ?? "").padEnd(2, "0"));
}

export function readFilters(form: HTMLFormElement) {
  const data = new FormData(form);
  const value = (name: string) => String(data.get(name) ?? "").trim();
  const price = value("price");
  const draft: Record<string, unknown> = {};
  if (value("vehicle")) draft.vehicle = value("vehicle");
  if (price) draft.maxPriceCents = readBudget(price);
  const bodyBudgets = [...data.entries()].flatMap(([name, field]) => {
    if (!name.startsWith("bodyBudget-")) return [];
    const budget = String(field).trim();
    const bodyType = name.slice("bodyBudget-".length);
    const gearbox = value(`bodyTransmission-${bodyType}`);
    if (!budget && gearbox) throw new Error("Informe o teto da carroceria com câmbio específico.");
    if (!budget) return [];
    return [{ bodyType, maxPriceCents: readBudget(budget), ...(gearbox && { transmission: gearbox }) }];
  });
  if (bodyBudgets.length) draft.bodyBudgets = bodyBudgets;
  for (const name of ["bodyType", "transmission", "powertrain"]) if (value(name)) draft[name] = value(name);
  for (const name of ["minSeats", "minPayloadKg"]) if (value(name)) draft[name] = Number(value(name));
  if (data.has("requiresIsofix")) draft.requiresIsofix = true;
  if (data.has("excludeIsofix")) draft.excludeIsofix = true;
  for (const name of exclusionFields) {
    const excluded = data.getAll(name);
    if (excluded.length) draft[name] = excluded;
  }
  const ordered = data.getAll("priority").filter(Boolean);
  if (new Set(ordered).size !== ordered.length) throw new Error("Escolha prioridades diferentes ou deixe a posição livre.");
  if (ordered.length) draft.priorities = ordered;
  const parsed = filters.safeParse(draft);
  if (!parsed.success) {
    const conflict = parsed.error.issues.find(issue => issue.code === "custom" && issue.path.length === 0);
    throw new Error(conflict?.message ?? "Confira o teto máximo de R$ 21.474.836,47, os lugares, a carga útil e as exclusões.");
  }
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
  type BodyType = keyof typeof bodies;
  const budgetOrder = new Set<BodyType>([
    ...(f.bodyBudgets ?? []).map(option => option.bodyType),
    ...Object.keys(bodies) as BodyType[],
  ]);
  return <div className="fields">
    <label>Teto de preço (R$)<input name="price" inputMode="decimal" placeholder="Ex. 130.000,00"
      defaultValue={f.maxPriceCents === undefined ? "" : (f.maxPriceCents / 100).toFixed(2).replace(".", ",")} /></label>
    <Select label="Câmbio" name="transmission" options={transmission} value={f.transmission} />
    <Select label="Carroceria" name="bodyType" options={bodies} value={f.bodyType} />
    <details className="exclusions" open={Boolean(f.bodyBudgets?.length)}>
      <summary>Tetos e câmbios por carroceria</summary>
      <p>Preencha o teto de cada carroceria que quer incluir e selecione o câmbio quando houver um requisito específico.</p>
      <div className="fields">
        {[...budgetOrder].map(bodyType => {
          const budget = f.bodyBudgets?.find(option => option.bodyType === bodyType);
          return <fieldset key={bodyType}>
            <legend>{bodies[bodyType]}</legend>
            <label>{bodies[bodyType]} até (R$)
              <input name={`bodyBudget-${bodyType}`} inputMode="decimal"
                defaultValue={budget === undefined ? "" : (budget.maxPriceCents / 100).toFixed(2).replace(".", ",")} />
            </label>
            <Select label={`Câmbio · ${bodies[bodyType]}`} name={`bodyTransmission-${bodyType}`}
              options={transmission} value={budget?.transmission} />
          </fieldset>;
        })}
      </div>
    </details>
    <Select label="Propulsão" name="powertrain" options={propulsion} value={f.powertrain} />
    <label>Mínimo de lugares<input name="minSeats" type="number" min="1" step="1" defaultValue={f.minSeats} /></label>
    <label>Modelo ou versão<input name="vehicle" maxLength={362} placeholder="Ex. Volkswagen Polo" defaultValue={f.vehicle} /></label>
    <label>Carga útil mínima (kg)<input name="minPayloadKg" type="number" min="0" step="any" defaultValue={f.minPayloadKg} /></label>
    <label className="check"><input name="requiresIsofix" type="checkbox" defaultChecked={f.requiresIsofix} /> Exigir ISOFIX de série</label>
    <details className="exclusions" open={Boolean(f.excludeIsofix || exclusionFields.some(key => f[key]?.length))}>
      <summary>Excluir opções</summary>
      <div className="fields">
        {exclusionGroups.map(({ name, label, options }) => <fieldset key={name}>
          <legend>{label}</legend>
          {Object.entries(options).map(([value, text]) => <label key={value} className="check">
            <input type="checkbox" name={name} value={value}
              defaultChecked={f[name]?.some(item => item === value)} />{text}
          </label>)}
        </fieldset>)}
        <label className="check"><input type="checkbox" name="excludeIsofix" defaultChecked={f.excludeIsofix} />
          Exigir ausência de ISOFIX
        </label>
      </div>
    </details>
    {[0, 1, 2].map(i => <Select key={i} label={`${i + 1}ª prioridade`} name="priority" options={priorities} value={f.priorities?.[i]} />)}
  </div>;
}
