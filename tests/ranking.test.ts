import assert from "node:assert/strict";
import { test } from "node:test";
import { rankCandidates, type Candidate, type CityMeasurement, type Fact } from "../src/server/catalog/ranking.ts";

const source = { id: "teste", url: "https://example.org/ficha" };
function fact(value: number, unit: string): Fact {
  return { value, unit, source, fuel: null, protocol: null };
}
function car(id: string, trunk?: number, city: CityMeasurement[] = []): Candidate {
  return { facts: { trunk: trunk === undefined ? undefined : fact(trunk, "L") }, city, result: {
    versionId: id, name: id, modelYear: 2026,
    price: { amountCents: 1000, referenceDate: "2026-01-01", region: "BR", source },
    reasons: [{ code: "catalog_fact", text: "Preço de tabela.", source }],
  } };
}

test("empate, amplitude zero e ausência preservam ordem por ID e motivos", () => {
  const cars = [car("d", 5), car("c", 5), car("b"), car("a")];
  const rank = (c: Candidate[]) => rankCandidates(c, ["luggage_space", "urban_size"]);
  const answer = rank(cars);
  assert.deepEqual(answer, rank(cars.toReversed()));
  assert.deepEqual(answer.results.map(r => r.versionId), ["a","b","c"]);
  assert.equal(answer.comparisonNotes.length, 2);
  assert.equal(answer.results[0].reasons.length, 1);
});

test("desempata pelo preço quando a soma das prioridades só difere por arredondamento", () => {
  const cars = [car("a", 400), car("b", 500), car("c", 300), car("d", 300)];
  for (const [index, payload] of [850, 400, 300, 900].entries()) cars[index].facts.payload = fact(payload, "kg");
  cars[1].result.price.amountCents = 2000;
  const { results } = rankCandidates(cars, ["luggage_space", "cargo_capacity"]);
  assert.deepEqual(results.map(result => result.versionId), ["a", "b", "d"]);
});

test("consumo agrupa por combustível, protocolo e unidade e inverte L/100km", () => {
  const energy = (n: number, protocol: string, fuel = "gasoline", unit = "L/100km") =>
    ({ ...fact(n, unit), value: n, unit, protocol, fuel });
  const cars = [car("z", 0, [energy(5,"A")]), car("a", 1, [energy(10,"A")]),
    car("b", 0, [energy(2,"B")]), car("c", 0, [energy(2,"A","ethanol")]), car("d", 0, [energy(40,"A","gasoline","km/L")])];
  const ranked = rankCandidates(cars, ["city_efficiency", "luggage_space"]);
  assert.deepEqual(ranked.results.map(r => r.versionId), ["z","a","b"]);
  assert.deepEqual(ranked.results[0].reasons[1], {
    source, code: "priority_match", text: "Consumo urbano: 5 L/100km (gasoline, cidade, A).",
  });
  assert.equal(rankCandidates(cars, ["luggage_space", "city_efficiency"]).results[0].versionId, "a");
});

function urban(value: number, protocol: string): CityMeasurement {
  return { value, protocol, unit: "km/L", fuel: "gasoline", source };
}

test("desempata protocolos por componente mesmo quando um nome é prefixo do outro", () => {
  const cars = [car("a", 0, [urban(8, "PBEV")]), car("b", 0, [urban(12, "PBEV")]),
    car("c", 0, [urban(8, "PBEV 2026")]), car("d", 0, [urban(12, "PBEV 2026")])];
  const ranked = rankCandidates(cars, ["city_efficiency"]);
  assert.deepEqual(ranked.results.map(r => r.versionId), ["b", "a", "c"]);
  assert.deepEqual(rankCandidates(cars.toReversed(), ["city_efficiency"]), ranked);
  assert.match(ranked.results[2].reasons.at(-1)!.text, /8 km\/L .*PBEV 2026/);
});

test("comparação suspensa identifica medidas, fontes e protocolos sem pontuar", () => {
  const cars = [car("b", 0, [urban(12, "B")]), car("a", 0, [urban(8, "A")])];
  const { results, comparisonNotes } = rankCandidates(cars, ["city_efficiency"]);
  assert.deepEqual(results.map(r => r.versionId), ["a", "b"]);
  assert.match(comparisonNotes.join(" "), /gasoline, cidade, km\/L, A.*gasoline, cidade, km\/L, B/);
  assert.match(comparisonNotes.join(" "), /suspensa/);
  for (const [index, result] of results.entries()) {
    assert.deepEqual(result.reasons.at(-1), { code: "catalog_fact", source,
      text: `Consumo urbano fora da comparação: ${index === 0 ? "8" : "12"} km/L (gasoline, cidade, ${index === 0 ? "A" : "B"}).` });
    assert.ok(result.reasons.every(r => r.code !== "priority_match"));
  }
});
