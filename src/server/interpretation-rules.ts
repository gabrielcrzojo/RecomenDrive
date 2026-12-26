import { resolveInterpretation } from "../recommendations/clarification.ts";
import { conflictingFilterKeys, exclusionFields, filters, interpretation, textQuery, type Filters, type Interpreter } from "../recommendations/contract.ts";
import { matchVehicle, normalizeName, type Vehicle } from "./catalog/vehicles.ts";

type Answer = Awaited<ReturnType<Interpreter>>;
type Question = Extract<Answer, { status: "clarification" }>["question"]["code"];
type Criterion = { filters?: Filters; question?: Question; negated?: true };
type Rule = readonly [RegExp, (match: RegExpMatchArray) => Criterion];

const minimum = "(?:pelo menos|no minimo|a partir de)";
const decimal = "(?:[1-9]\\d{0,2}(?:\\.\\d{3})+|\\d+)(?:,\\d{1,2})?";
const amount = `(?:r\\$\\s*(${decimal})(?:\\s+(mil))?|(${decimal})\\s+(mil|reais))(?:\\s+reais)?`;
const weight = "(\\d+(?:,\\d{1,2})?)\\s*kg";
const ceilingWords = "por ate|de ate|ate|no maximo|meu teto e|meu orcamento e|orcamento de ate|orcamento de|meu limite e|nao quero gastar mais de|nao quero passar de|nao passo de|sem passar de|sem ultrapassar|abaixo de|menos de|com orcamento de ate|com orcamento de|com preco ate|com teto de|teto de";
const ceiling = `(?:${ceilingWords})`;
const carBody: Record<string, NonNullable<Filters["bodyType"]>> = {
  suv: "suv", suvs: "suv", "utilitario esportivo": "suv", seda: "sedan", sedan: "sedan", sedas: "sedan",
  hatch: "hatchback", hatches: "hatchback", hatchback: "hatchback", hatchbacks: "hatchback",
  picape: "pickup", picapes: "pickup", pickup: "pickup", pickups: "pickup", caminhonete: "pickup",
  perua: "wagon", van: "van", cupe: "coupe", conversivel: "convertible",
};
const gearbox: Record<string, NonNullable<Filters["transmission"]>> = {
  automatico: "automatic", automatica: "automatic", automaticos: "automatic", automaticas: "automatic",
  manual: "manual", manuais: "manual", cvt: "cvt",
  automatizado: "automated", "dupla embreagem": "dual_clutch", "marcha unica": "single_speed",
};
const motor: Record<string, NonNullable<Filters["powertrain"]>> = {
  "eletrico a bateria": "battery_electric", "eletricos a bateria": "battery_electric", "100% eletrico": "battery_electric",
  "totalmente eletrico": "battery_electric", "eletrico puro": "battery_electric", "movido a bateria": "battery_electric",
  "hibrido plug-in": "plug_in_hybrid", "hibrido convencional": "hybrid", "a combustao": "combustion", combustao: "combustion",
  "celula de combustivel": "fuel_cell",
};
const exclusion = "(?:sem|exceto|exclua|descarte|nao (?:aceito|quero|pode ser))";
const gearboxPrefix = "(?:(?:cambio|transmissao) )?";
const item = <V>(words: Record<string, V>, prefix = "") =>
  `${prefix}(?:${Object.keys(words).sort((a, b) => b.length - a.length).join("|")})\\b`;

function choiceRules<V>(
  words: Record<string, V>,
  exclude: (values: V[]) => Filters,
  prefix = "",
): Rule[] {
  const article = "(?:(?:um|uma) )?";
  const term = item(words, prefix);
  return [
    [new RegExp(`^${exclusion} (${article}${term}(?: nem ${article}${term})*)`), m => ({
      filters: exclude(m[1].split(" nem ").map(value => words[value.replace(/^(?:(?:um|uma) )?(?:(?:cambio|transmissao) )?/, "")])),
      negated: true,
    })],
    [new RegExp(`^${term}(?: ou ${article}${term})+$`), () => ({ question: "unsupported_requirement" })],
  ];
}

const seatNumber: Record<string, number> = {
  um: 1, dois: 2, tres: 3, quatro: 4, cinco: 5, seis: 6, sete: 7, oito: 8, nove: 9,
};

function cents(match: RegExpMatchArray, cue = match[0]) {
  const [reais, fraction = ""] = (match[1] ?? match[3]).replaceAll(".", "").split(",");
  const value = (Number(reais) * 100 + Number(fraction.padEnd(2, "0"))) * (match[2] || match[4] === "mil" ? 1_000 : 1);
  return /(?:^| )(?:abaixo de|menos de) /.test(cue) ? value - 1 : value;
}

const requirementRules: Rule[] = [
  // O contexto da viagem, sozinho, não exige assentos nem ISOFIX (BR-04).
  [/^(?:viajo|viajamos|vou viajar|vamos viajar) com (?:as )?criancas$/, () => ({})],
  ...choiceRules(gearbox, excludedTransmissions => ({ excludedTransmissions }), gearboxPrefix),
  ...choiceRules(carBody, excludedBodyTypes => ({ excludedBodyTypes })),
  ...choiceRules(motor, excludedPowertrains => ({ excludedPowertrains })),
  [/^(?:nao (?:preciso de|exijo|faco questao de) isofix|isofix dispensavel)(?: de serie)?\b/, () => ({ negated: true })],
  [new RegExp(`^${exclusion} isofix(?: de serie)?\\b`), () => ({ filters: { excludeIsofix: true }, negated: true })],
  [new RegExp(`^(?:parcelas? de|prestacoes de|meu limite mensal e|meu orcamento mensal e) ${amount}(?: por mes| mensais?)?\\b`),
    () => ({ question: "monthly_budget" })],
  [new RegExp(`^(?:${ceiling}\\s+)?${amount}\\s+(?:por mes|mensais?)\\b`), () => ({ question: "monthly_budget" })],
  [/^(?:pagar por mes|parcela mensal)\b/, () => ({ question: "monthly_budget" })],
  [new RegExp(`^${ceiling}\\s+${amount}(?=\\s|$)`), m => ({ filters: { maxPriceCents: cents(m) } })],
  [new RegExp(`^${minimum}\\s+\\d+(?:,\\d{1,2})?\\s*(?:l|litros?) de porta-malas\\b`),
    () => ({ question: "unsupported_requirement" })],
  [new RegExp(`^(?:(?:(?:com )?carga util de |que carregue |transportar )${minimum}\\s+${weight}(?: de carga)?|${minimum}\\s+${weight} de carga)\\b`),
    m => ({ filters: { minPayloadKg: Number((m[1] ?? m[2]).replace(",", ".")) } })],
  [new RegExp(`^(?:${minimum}\\s+)?(\\d+|${Object.keys(seatNumber).join("|")})\\s+(?:lugares|assentos)\\b`),
    m => ({ filters: { minSeats: seatNumber[m[1]] ?? Number(m[1]) } })],
  [/^isofix(?: de serie)?\b/, () => ({ filters: { requiresIsofix: true } })],
  [new RegExp(`^${gearboxPrefix}(${Object.keys(gearbox).join("|")})\\b`), m => ({ filters: { transmission: gearbox[m[1]] } })],
  [new RegExp(`^(${Object.keys(carBody).join("|")})\\b`), m => ({ filters: { bodyType: carBody[m[1]] } })],
  [new RegExp(`^(${Object.keys(motor).join("|")})\\b`), m => ({ filters: { powertrain: motor[m[1]] } })],
  [/^(?:confortavel|esportivo|potente|seguro|luxuoso|teto solar|ar condicionado|bancos de couro|tracao 4x4|4x4|a gasolina|flex|diesel|hibrido|eletrico)(?: para viajar com a familia)?\b/,
    () => ({ question: "unsupported_requirement" })],
];

const priorityRules: Rule[] = [
  [/^(?:porta[- ]malas (?:grande|maior|espacoso|amplo)|maior porta[- ]malas|mala maior)\b/, () => ({ filters: { priorities: ["luggage_space"] } })],
  [/^(?:o )?(?:menor preco|preco menor|mais barato|pagar menos)\b/, () => ({ filters: { priorities: ["lower_price"] } })],
  [/^(?:maior capacidade de carga|maior carga util|carga util maior)\b/, () => ({ filters: { priorities: ["cargo_capacity"] } })],
  [/^(?:comprimento menor|menor comprimento|mais curto)\b/, () => ({ filters: { priorities: ["urban_size"] } })],
  [/^(?:economico (?:para (?:usar|andar|rodar) )?na cidade|(?:baixo|menor) consumo (?:urbano|na cidade)|maior eficiencia urbana)\b/,
    () => ({ filters: { priorities: ["city_efficiency"] } })],
];
const allRules = [...requirementRules, ...priorityRules];
const introduction = /^(?:(?:(?<requirement>quero|procuro|busco|exijo|preciso(?: de| que seja)?|posso gastar|entre|pode ser|gostaria de|estou procurando|tenho interesse em)|para) )?(?:(?:um|uma|os|as|o|a) )?(?:(?:carro|veiculo|modelo) )?/i;

const budgetBody = `(?<body>${item(carBody)})`;
const budgetArticle = "(?:(?:um|uma|o|a) )?";
const budgetScope = "(?:(?:se for|se eu optar por|para|no caso de|quero|procuro|busco) )?";
const budgetCue = `(?:${ceilingWords}|vou ate|posso ir ate|aceito ate|consigo pagar ate|meu limite e|o total fica em)`;
const budgetMoney = `(?<money>${amount})`;
const budgetGearbox = `(?:(?:com|de) )?${gearboxPrefix}(?<transmission>${item(gearbox)})`;
const scopedPrices = [
  new RegExp(`^${budgetScope}${budgetArticle}${budgetBody} ${budgetGearbox},? ${budgetCue} ${budgetMoney}(?=$|[ ,])`),
  new RegExp(`^${budgetScope}${budgetArticle}${budgetBody},? ${budgetCue} ${budgetMoney}(?: ${budgetGearbox})?(?=$|[ ,])`),
  new RegExp(`^${budgetCue} ${budgetMoney} para ${budgetArticle}${budgetBody}(?: ${budgetGearbox})?(?=$|[ ,])`),
];
const budgetConnector = /^(?:, *(?:(?:mas|ou|e|ja) )?| (?:mas|ou|e|ja) )/;
const budgetNumber = new RegExp(`^${amount}$`);
function scopedPricesIn(sentence: string) {
  const options: NonNullable<Filters["bodyBudgets"]> = [];
  let rest = normalizeName(sentence);
  while (rest) {
    const branch = scopedPrices.map(pattern => rest.match(pattern)).find(match => match?.groups);
    if (!branch?.groups) return;
    const value = branch.groups.money.match(budgetNumber);
    if (!value) return;
    const maxPriceCents = cents(value, branch[0]);
    if (!filters.shape.maxPriceCents.safeParse(maxPriceCents).success) return;
    const transmission = gearbox[branch.groups.transmission];
    options.push({ bodyType: carBody[branch.groups.body], maxPriceCents, ...(transmission && { transmission }) });
    const remainder = rest.slice(branch[0].length).trimEnd();
    if (!remainder) return options;
    const connector = remainder.match(budgetConnector);
    if (!connector) return;
    rest = remainder.slice(connector[0].length);
  }
}

function interpretBodyBudgets(query: string): Exclude<Answer, { status: "error" }> | undefined {
  const alternatives: NonNullable<ReturnType<typeof scopedPricesIn>> = [];
  const independent: { text: string; explicitlyShared: boolean }[] = [];
  let preference = false;
  for (const sentence of query.replace(/[.!?]$/, "").split(/[.;]\s+|\n+/)) {
    if (sentence.trimStart().match(introduction)?.groups?.requirement) preference = false;
    const options = scopedPricesIn(sentence);
    if (options) {
      if (preference) return;
      alternatives.push(...options);
    } else {
      preference ||= /\bprefiro\s/i.test(sentence);
      const commonPrefix = /^(?:em ambos|nos dois casos|em qualquer das opções),?\s+/i.exec(sentence);
      independent.push({ text: sentence.slice(commonPrefix?.[0].length ?? 0), explicitlyShared: Boolean(commonPrefix) });
    }
  }
  if (alternatives.length < 2) return;

  const shared: ReturnType<typeof interpretOrdinaryRules> = independent.length
    ? interpretOrdinaryRules(independent.map(clause => clause.text).join("; "))
    : { status: "interpreted", filters: {} };
  if (shared?.status !== "interpreted" || shared.filters.bodyType) return;
  if (shared.filters.maxPriceCents !== undefined && independent.some(({ text, explicitlyShared }) => {
    if (explicitlyShared) return false;
    const clause = interpretOrdinaryRules(text);
    return clause?.status === "interpreted" && clause.filters.maxPriceCents !== undefined;
  })) return;
  // Uma repetição de carroceria pode ser uma correção do teto anterior.
  const bodyBudgets = filters.shape.bodyBudgets.unwrap().safeParse(alternatives);
  if (!bodyBudgets.success) return;
  const answer = interpretation.safeParse(resolveInterpretation({ ...shared.filters, bodyBudgets: bodyBudgets.data }));
  if (answer.success && answer.data.status !== "error") return answer.data;
}

export function interpretByRules(query: string, vehicles?: readonly Vehicle[]): Exclude<Answer, { status: "error" }> | undefined {
  const input = textQuery.safeParse(query);
  if (!input.success) return;
  return interpretBodyBudgets(input.data) ?? interpretOrdinaryRules(input.data, vehicles);
}

function interpretOrdinaryRules(query: string, vehicles?: readonly Vehicle[]): Exclude<Answer, { status: "error" }> | undefined {
  // Separe antes de tirar acentos. O verbo “é” pode fazer parte do teto.
  const parts = query.toLocaleLowerCase("pt-BR").replace(/[.!?]$/, "")
    .split(/(\s+(?:e(?: depois)?|mas)\s+|\s+(?=prefiro\s|entre\s)|[.,;]\s+(?:(?:mas|e)\s+)?)/);
  const criteria: Filters = {};
  let question: Question | undefined;
  let preference = false;
  let negated = false;
  const conflicted = new Map<keyof Filters, Set<unknown>>();

  for (let index = 0; index < parts.length; index += 2) {
    let rest = normalizeName(parts[index]);
    if (!rest) return;
    if (negated && /^(?:e(?: depois)?|,\s*(?:e)?)$/.test(parts[index - 1]?.trim() ?? "") &&
      !/^(?:quero|procuro|busco|preciso|exijo|nao|sem|exceto|exclua|descarte|prefiro) /.test(rest)) {
      if (!vehicles) return;
      question ??= "unrecognized_query";
      continue;
    }
    negated = false;
    if (rest.startsWith("prefiro ")) {
      preference = true;
      rest = rest.slice("prefiro ".length);
    } else {
      const prefix = rest.match(introduction);
      if (prefix?.groups?.requirement) preference = false;
      rest = rest.slice(prefix?.[0].length ?? 0);
    }
    if (!rest) return;

    while (rest) {
      rest = rest.replace(/^com (?=(?:cambio|transmissao|isofix|porta[- ]malas|carga util|(?:\d+|\w+) (?:lugares|assentos)|pelo menos|no minimo|a partir de|bancos de couro|teto solar|ar condicionado)\b)/, "");
      const excludedVehicle = vehicles && rest.match(new RegExp(`^${exclusion} (?:(?:um|uma|o|a) )?`));
      const vehicle = vehicles && !preference && matchVehicle(rest.slice(excludedVehicle?.[0].length ?? 0), vehicles);
      if (vehicle) {
        if (excludedVehicle) {
          question = "unsupported_requirement";
          if ("label" in vehicle && criteria.vehicle === vehicle.label) {
            question = "conflicting_requirements";
            delete criteria.vehicle;
          }
        } else if ("ambiguous" in vehicle || (criteria.vehicle && criteria.vehicle !== vehicle.label)) {
          question = "ambiguous_vehicle";
          delete criteria.vehicle;
        } else if (question !== "ambiguous_vehicle" && !question) criteria.vehicle = vehicle.label;
        rest = vehicle.rest;
        continue;
      }
      const rules = preference ? priorityRules : allRules;
      let matched = false;
      for (const [pattern, apply] of rules) {
        const match = rest.match(pattern);
        if (!match) continue;
        const remainder = rest.slice(match[0].length);
        if (remainder && !/^\s/.test(remainder)) return;
        const result = apply(match);
        if (result.negated && remainder && !/^ (?:ate|por ate|de ate|no maximo) /.test(remainder)) {
          if (!vehicles) return;
          question ??= "unrecognized_query";
        }
        const { priorities, ...mandatory } = result.filters ?? {};
        for (const key of exclusionFields) {
          const additions = mandatory[key];
          if (additions) {
            Object.assign(criteria, { [key]: [...new Set([...(criteria[key] ?? []), ...additions])] });
            delete mandatory[key];
          }
        }
        for (const key of Object.keys(mandatory) as (keyof typeof mandatory)[]) {
          const alternatives = conflicted.get(key);
          if (alternatives) {
            alternatives.add(mandatory[key]);
            continue;
          }
          if (Object.hasOwn(criteria, key) && criteria[key] !== mandatory[key]) {
            if (key !== "transmission" && key !== "bodyType" && key !== "powertrain") {
              if (!vehicles) return;
              conflicted.set(key, new Set([criteria[key], mandatory[key]]));
              delete criteria[key];
              continue;
            }
            // Automático genérico pode incluir o tipo específico. A Groq interpreta a composição.
            if (key === "transmission" && [criteria[key], mandatory[key]].includes("automatic") &&
              [criteria[key], mandatory[key]].some(value => value !== "manual" && value !== "automated" && value !== "automatic")) {
              if (!vehicles) return;
              question = "unsupported_requirement";
              delete criteria[key];
              continue;
            }
            conflicted.set(key, new Set([criteria[key], mandatory[key]]));
            delete criteria[key];
          } else {
            Object.assign(criteria, { [key]: mandatory[key] });
          }
        }
        negated ||= result.negated === true;
        if (priorities) criteria.priorities = [...(criteria.priorities ?? []), ...priorities];
        if (result.question) {
          if (question && question !== "unrecognized_query" && question !== result.question) {
            if (!vehicles) return;
          } else question = result.question;
        }
        rest = remainder.trimStart();
        matched = true;
        break;
      }
      if (!matched) {
        if (!vehicles) return;
        // Um trecho desconhecido nunca autoriza uma busca parcial. Preserve os demais critérios editáveis.
        question ??= "unrecognized_query";
        rest = rest.replace(/^\S+\s*/, "");
      }
    }
  }

  if (!vehicles && question === "monthly_budget" && criteria.maxPriceCents !== undefined) return;
  const choiceExclusions = [
    ["transmission", "excludedTransmissions"], ["bodyType", "excludedBodyTypes"], ["powertrain", "excludedPowertrains"],
  ] as const;
  for (const [key, exclusion] of choiceExclusions) {
    const alternatives = conflicted.get(key);
    if (!alternatives || !criteria[exclusion]) continue;
    const independent = criteria[exclusion].filter(option => ![...alternatives].some(value =>
      conflictingFilterKeys({ [key]: value, [exclusion]: [option] }).length > 0));
    if (independent.length) Object.assign(criteria, { [exclusion]: independent });
    else delete criteria[exclusion];
  }
  if (vehicles && question === "unrecognized_query" && !Object.keys(criteria).length) {
    const name = normalizeName(query).replace(introduction, "");
    // Um nome ausente ou uma marca sem modelo não pode virar uma busca genérica.
    if (!/^[\p{L}\d-]+$/u.test(name) && !vehicles.some(({ make }) => name.startsWith(normalizeName(make) + " "))) return;
  }
  const answer = interpretation.safeParse(resolveInterpretation(criteria, conflicted.size ? "conflicting_requirements" : question));
  if (answer.success && answer.data.status !== "error") return answer.data;
}

export function createHybridInterpreter(
  groq: Interpreter,
  resolve: (query: string, signal?: AbortSignal) => Answer | undefined | Promise<Answer | undefined> = query => interpretByRules(query),
): Interpreter {
  return async (query, signal) => (await resolve(query, signal)) ?? groq(query, signal);
}
