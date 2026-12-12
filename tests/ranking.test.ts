import assert from "node:assert/strict";
import { test } from "node:test";
import { rankCandidates, type Candidate, type Fact } from "../src/server/catalog/ranking.ts";

const source = { id: "teste", url: "https://example.org/ficha" };
function fact(value: number, unit: string): Fact {
  return { value, unit, source, fuel: null, protocol: null };
}
function car(id: string, trunk?: number, city: Fact[] = []): Candidate {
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

test("consumo agrupa por combustível, protocolo e unidade e inverte L/100km", () => {
  const energy = (n: number, protocol: string, fuel = "gasoline", unit = "L/100km") =>
    ({ ...fact(n, unit), protocol, fuel });
  const cars = [car("z", 0, [energy(5,"A")]), car("a", 1, [energy(10,"A")]),
    car("b", 0, [energy(2,"B")]), car("c", 0, [energy(2,"A","ethanol")]), car("d", 0, [energy(40,"A","gasoline","km/L")])];
  const ranked = rankCandidates(cars, ["city_efficiency", "luggage_space"]);
  assert.deepEqual(ranked.results.map(r => r.versionId), ["z","a","b"]);
  assert.deepEqual(ranked.results[0].reasons[1], {
    source, code: "priority_match", text: "Consumo urbano: 5 L/100km (gasoline, cidade, A).",
  });
  assert.equal(rankCandidates(cars, ["luggage_space", "city_efficiency"]).results[0].versionId, "a");
});
