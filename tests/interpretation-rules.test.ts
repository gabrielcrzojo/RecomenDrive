import assert from "node:assert/strict";
import { test } from "node:test";
import { createHybridInterpreter, interpretByRules } from "../src/server/interpretation-rules.ts";
import { matchVehicle } from "../src/server/catalog/vehicles.ts";

const polo = { make: "Volkswagen", model: "Polo", trim: "Track", modelId: "vw-polo", versionId: "vw-polo-track" };

test("identifica tokens inteiros, prefere o nome mais específico e pede a marca em caso de colisão", () => {
  const vehicles = [polo, { ...polo, make: "Outra", modelId: "outra-polo", versionId: "outra-polo-track" }];
  assert.equal(matchVehicle("polonaise", vehicles), undefined);
  assert.equal(matchVehicle("Polo2", vehicles), undefined);
  assert.deepEqual(matchVehicle("Polo", vehicles), { ambiguous: true, rest: "" });
  assert.deepEqual(matchVehicle("  VW   PÓLO   Track manual ", vehicles), {
    label: "Volkswagen Polo Track", modelId: polo.modelId, versionId: polo.versionId, rest: "manual",
  });
  const ambiguous = interpretByRules("Polo manual até R$ 90 mil", vehicles);
  assert.ok(ambiguous?.status === "clarification");
  assert.equal(ambiguous.question.code, "ambiguous_vehicle");
  assert.deepEqual(ambiguous.filters, { transmission: "manual", maxPriceCents: 9_000_000 });
});

test("frases naturais reconhecem critérios verificáveis sem inventar requisitos", () => {
  for (const [query, filters] of [
    ["Quero um carro econômico para usar na cidade", { priorities: ["city_efficiency"] }],
    ["Gostaria de um hatchback com transmissão manual e cinco lugares até 100 mil reais",
      { bodyType: "hatchback", transmission: "manual", minSeats: 5, maxPriceCents: 10_000_000 }],
    ["Caminhonete com carga útil de no mínimo 700 kg", { bodyType: "pickup", minPayloadKg: 700 }],
    ["Quero um veículo 100% elétrico com câmbio automático de até 120 mil reais",
      { powertrain: "battery_electric", transmission: "automatic", maxPriceCents: 12_000_000 }],
    ["VW Polo manual até R$ 100 mil", { vehicle: "Volkswagen Polo", transmission: "manual", maxPriceCents: 10_000_000 }],
    ["Polo sem câmbio automático", { vehicle: "Volkswagen Polo", excludedTransmissions: ["automatic"] }],
    ["Volkswagen Polo sem ISOFIX de série", { vehicle: "Volkswagen Polo", excludeIsofix: true }],
    ["Polo com orçamento de até R$ 90 mil", { vehicle: "Volkswagen Polo", maxPriceCents: 9_000_000 }],
    ["Polo abaixo de R$ 96.690", { vehicle: "Volkswagen Polo", maxPriceCents: 9_668_999 }],
    ["Prefiro porta malas amplo e depois o mais barato", { priorities: ["luggage_space", "lower_price"] }],
  ] as const) assert.deepEqual(interpretByRules(query, [polo]), { status: "interpreted", filters }, query);
  for (const [query, filters] of [
    ["Quero um carro confortável para viajar com a família", {}],
    ["Quero um carro esportivo e potente", {}],
    ["Quero um sedã com câmbio manual. E teto solar", { bodyType: "sedan", transmission: "manual" }],
    ["Polo com bancos de couro e até R$ 90 mil", { vehicle: "Volkswagen Polo", maxPriceCents: 9_000_000 }],
    ["Fusca até R$ 90 mil", { maxPriceCents: 9_000_000 }],
    ["Volkswagen Modelo Inexistente", {}],
    ["Polo manual e automático", { vehicle: "Volkswagen Polo" }],
    ["Polo até 90 mil e até 100 mil", { vehicle: "Volkswagen Polo" }],
    ["Polo até R$ 90 mil e sem ISOFIX e manual", { vehicle: "Volkswagen Polo", maxPriceCents: 9_000_000, excludeIsofix: true }],
    ["Polo e não quero Polo", {}],
    ["Não quero Polo", {}],
  ] as const) {
    const answer = interpretByRules(query, [polo]);
    assert.ok(answer?.status === "clarification", query);
    assert.deepEqual(answer.filters, filters, query);
  }
});

test("regras convertem unidades e preservam a ordem das preferências", () => {
  assert.deepEqual(interpretByRules("Busco uma picape manual até R$ 91,25 mil, com carga útil de no mínimo 620,5 kg. Prefiro preço menor e depois porta-malas grande."), {
    status: "interpreted",
    filters: {
      bodyType: "pickup",
      transmission: "manual",
      maxPriceCents: 9_125_000,
      minPayloadKg: 620.5,
      priorities: ["lower_price", "luggage_space"],
    },
  });
  assert.deepEqual(interpretByRules("Quero um sedã com carga útil de pelo menos 525 kg e no mínimo quatro assentos"), {
    status: "interpreted",
    filters: { bodyType: "sedan", minPayloadKg: 525, minSeats: 4 },
  });
  assert.deepEqual(interpretByRules("Prefiro o menor preço e depois maior capacidade de carga entre as picapes."), {
    status: "interpreted",
    filters: { bodyType: "pickup", priorities: ["lower_price", "cargo_capacity"] },
  });
  assert.deepEqual(interpretByRules("Prefiro porta-malas grande e exijo uma picape."), {
    status: "interpreted",
    filters: { bodyType: "pickup", priorities: ["luggage_space"] },
  });
});

test("esclarecimentos mantêm os critérios independentes", () => {
  const monthly = interpretByRules("Posso gastar até R$ 1.800 por mês, mas preciso de ISOFIX.");
  assert.equal(monthly?.status, "clarification");
  if (monthly?.status !== "clarification") return;
  assert.equal(monthly.question.code, "monthly_budget");
  assert.deepEqual(monthly.filters, { requiresIsofix: true });

  const luggage = interpretByRules("Quero um SUV e preciso de no mínimo 450 litros de porta-malas.");
  assert.equal(luggage?.status, "clarification");
  assert.deepEqual(luggage?.filters, { bodyType: "suv" });
});

test("escopos incertos, alternativas entre campos e trechos desconhecidos passam inteiros à Groq", async () => {
  const requests: string[] = [];
  const fallback = { status: "error", code: "ai_unavailable" } as const;
  const interpret = createHybridInterpreter(async query => {
    requests.push(query);
    return fallback;
  });
  const unknown = [
    "Quero SUV ou manual, até R$ 95 mil",
    "Não aceito câmbio manual e CVT",
    "Não quero câmbio manual cvt",
    "Não aceito câmbio manual, CVT",
    "Quero SUV e manual se for econômico",
    "SUV até R$ 90 mil, mas não automático",
    "Prefiro um SUV",
    "Prefiro porta-malas grande e uma picape.",
    "Prefiro menor preço e uma picape até R$ 100 mil.",
    "Prefiro menor preço; uma picape até R$ 100 mil ou um SUV até R$ 120 mil.",
    "Viajo com crianças pequenas e quero um carro seguro",
    "Quero um SUV de pelo menos 500 kg",
    "Picape e pelo menos 500 kg",
    "Quero até R$ 80 mil e pagar R$ 1.500 por mês",
    "Até R$ 99.99",
  ];
  for (const phrase of unknown) assert.deepEqual(await interpret(phrase), fallback);
  assert.deepEqual(requests, unknown);
  assert.deepEqual(await interpret("Quero um SUV manual até R$ 95 mil"), {
    status: "interpreted", filters: { bodyType: "suv", transmission: "manual", maxPriceCents: 9_500_000 },
  });
  assert.deepEqual(requests, unknown);
});

test("contexto de viagem com crianças mantém apenas os requisitos explícitos", async () => {
  const interpret = createHybridInterpreter(async () => { throw new Error("Chamada inesperada à Groq"); });
  for (const phrase of ["Viajo com crianças", "Viajamos com as crianças.", "Vou viajar com crianças!"]) {
    const answer = await interpret(phrase);
    assert.ok(answer.status === "clarification");
    assert.equal(answer.question.code, "unrecognized_query");
    assert.deepEqual(answer.filters, {});
  }
  assert.deepEqual(await interpret("Viajo com crianças e preciso de ISOFIX de série."), {
    status: "interpreted", filters: { requiresIsofix: true },
  });
  assert.deepEqual(await interpret("Vamos viajar com crianças. Quero um SUV e no mínimo cinco lugares."), {
    status: "interpreted", filters: { bodyType: "suv", minSeats: 5 },
  });
});


test("exclusão explícita mantém outros requisitos e dispensa de ISOFIX deixa o critério livre", () => {
  assert.deepEqual(interpretByRules("Quero um SUV sem ISOFIX. Não aceito manual nem CVT. Exceto híbrido plug-in."), {
    status: "interpreted",
    filters: { bodyType: "suv", excludeIsofix: true, excludedTransmissions: ["manual", "cvt"], excludedPowertrains: ["plug_in_hybrid"] },
  });
  assert.deepEqual(interpretByRules("Não preciso de ISOFIX. Quero um automático."), {
    status: "interpreted",
    filters: { transmission: "automatic" },
  });
});

test("alternativas, conflito e parcela pedem esclarecimento sem perder critérios independentes", () => {
  for (const [phrase, expected] of [
    ["Quero manual ou CVT. Até R$ 90 mil.", { filters: { maxPriceCents: 9_000_000 }, code: "unsupported_requirement" }],
    ["Preciso de automático e manual. Quero um SUV.", { filters: { bodyType: "suv" }, code: "conflicting_requirements" }],
    ["Quero SUV. Preciso de sedã. Exclua picape. Exclua SUV.", { filters: { excludedBodyTypes: ["pickup"] }, code: "conflicting_requirements" }],
    ["Quero CVT. Sem automático. Até R$ 98 mil.", { filters: { maxPriceCents: 9_800_000 }, code: "conflicting_requirements" }],
    ["Parcelas de R$ 1.700. Preciso de ISOFIX.", { filters: { requiresIsofix: true }, code: "monthly_budget" }],
  ] as const) {
    const result = interpretByRules(phrase);
    assert.ok(result?.status === "clarification", phrase);
    assert.deepEqual(result.filters, expected.filters, phrase);
    assert.equal(result.question.code, expected.code, phrase);
  }
});

test("interpreta tetos por carroceria e preserva critérios comuns sem chamar a Groq", async () => {
  const fallback = async () => { throw new Error("O pedido é verificável pelas regras"); };
  const interpret = createHybridInterpreter(fallback);
  assert.deepEqual(await interpret("Sem câmbio manual. Para um cupê, até R$ 127.500,75; se for um SUV, posso ir até R$ 149 mil."), {
    status: "interpreted",
    filters: {
      bodyBudgets: [{ bodyType: "coupe", maxPriceCents: 12_750_075 }, { bodyType: "suv", maxPriceCents: 14_900_000 }],
      excludedTransmissions: ["manual"],
    },
  });
});

test("mantém a associação quando o preço aparece antes da carroceria", () => {
  assert.deepEqual(interpretByRules("Até R$ 93 mil para um hatch ou até R$ 120 mil para um sedã. Preciso de ISOFIX."), {
    status: "interpreted",
    filters: {
      bodyBudgets: [{ bodyType: "hatchback", maxPriceCents: 9_300_000 }, { bodyType: "sedan", maxPriceCents: 12_000_000 }],
      requiresIsofix: true,
    },
  });
});

test("não transforma parcela, correção ou teto comum em alternativas por carroceria", () => {
  assert.deepEqual(interpretByRules("Para um SUV, até R$ 123 mil."), {
    status: "interpreted",
    filters: { bodyType: "suv", maxPriceCents: 12_300_000 },
  });
  for (const query of [
    "Para SUV, até R$ 145 mil; para SUV, até R$ 95 mil.",
    "Até R$ 122 mil para SUV, mas até R$ 1.500 por mês para hatch.",
    "SUV até R$ 120 mil; hatch até R$ 87 mil. Quero um hatch.",
  ]) assert.equal(interpretByRules(query), undefined, query);
});

test("associa o câmbio e o teto à carroceria sem tornar o câmbio global", async () => {
  const interpret = createHybridInterpreter(async () => { throw new Error("Groq inesperada"); });
  const result = await interpret("Até R$ 102 mil para um sedã manual ou para um SUV com câmbio CVT até R$ 148 mil. Em ambos, preciso de ISOFIX.");
  assert.deepEqual(result, {
    status: "interpreted",
    filters: {
      bodyBudgets: [
        { bodyType: "sedan", maxPriceCents: 10_200_000, transmission: "manual" },
        { bodyType: "suv", maxPriceCents: 14_800_000, transmission: "cvt" },
      ],
      requiresIsofix: true,
    },
  });
});

test("aplica um teto comum explícito junto dos tetos por carroceria", () => {
  const result = interpretByRules("Hatch manual até R$ 120 mil ou SUV automático até R$ 140 mil. Em ambos, até R$ 130 mil.");
  assert.ok(result?.status === "interpreted");
  assert.deepEqual(result.filters, {
    maxPriceCents: 13_000_000,
    bodyBudgets: [
      { bodyType: "hatchback", maxPriceCents: 12_000_000, transmission: "manual" },
      { bodyType: "suv", maxPriceCents: 14_000_000, transmission: "automatic" },
    ],
  });
});

test("preserva os tetos quando o conflito textual é de câmbio", () => {
  const result = interpretByRules("Hatch manual até R$ 98 mil ou SUV manual até R$ 150 mil. Em ambos, câmbio CVT.");
  assert.ok(result?.status === "clarification");
  assert.equal(result.question.code, "conflicting_requirements");
  assert.deepEqual(result.filters, {
    bodyBudgets: [
      { bodyType: "hatchback", maxPriceCents: 9_800_000 },
      { bodyType: "suv", maxPriceCents: 15_000_000 },
    ],
  });
});

test("não promove o câmbio de uma alternativa a requisito global", () => {
  assert.equal(interpretByRules("Quero SUV ou hatch manual. Preciso de ISOFIX."), undefined);
});
