import assert from "node:assert/strict";
import { test } from "node:test";
import { energyGroups } from "../src/versions/comparison.ts";
import { parseVersionLookup, versionDetails, type VersionMarker } from "../src/versions/contract.ts";

test("aceita de um a três versionId repetidos em ordem e uma única revisão", () => {
  for (const ids of [["b"], ["b", "a"], ["b", "a", "c"]]) {
    const query = new URLSearchParams({ revision: "rd-11-br-1" });
    for (const id of ids) query.append("versionId", id);
    assert.deepEqual(parseVersionLookup(query), { revision: "rd-11-br-1", versionIds: ids });
  }
  for (const query of [
    "revision=rd-11-br-1", "versionId=a", "revision=&versionId=a", "revision=RD-11&versionId=a",
    "revision=rd-11&revision=rd-11&versionId=a", "revision=rd-11&versionId=a&versionId=a",
    "revision=rd-11&versionId=a&versionId=b&versionId=c&versionId=d", "revision=rd-11&versionId=a,b",
    "revision=rd-11&versionId=a%00", "revision=rd-11&versionId=a%0A", "revision=rd-11&versionId=",
    "revision=rd-11&versionId=a&versionId%5B%5D=b", "revision=rd-11&versionId=a&extra=b",
    "revision=rd-11&versionId=" + "a".repeat(97),
  ]) assert.equal(parseVersionLookup(new URLSearchParams(query)), undefined, query);
});

const source = { id: "fonte", url: "https://example.test/ficha", title: "Ficha", publisher: "Fabricante" };
const measurement = {
  id: "medida", field: "consumption", state: "known", value: 12, unit: "km/L", fuel: "gasoline",
  cycle: "city", protocol: "PBEV 2026", condition: null, method: "Ensaio", location: "p. 1", source,
} satisfies VersionMarker;
const profile = (versionId: string, markers: VersionMarker[]) => ({
  versionId, name: versionId, make: "Marca", model: "Modelo", modelYear: 2026, generation: "G1", engine: "1.0",
  transmission: "Manual", trim: "Base", price: { amountCents: 10_000_000, referenceDate: "2026-01-01",
    region: "BR" as const, source: { id: source.id, url: source.url } }, priceLocation: "p. 1", markers,
});

test("agrupa só medições com combustível, ciclo, unidade e protocolo compatíveis", () => {
  const first = profile("primeira", [measurement, { ...measurement, id: "estrada", value: 14, cycle: "highway" }]);
  for (const [override, difference] of [
    [{ fuel: "ethanol" }, "combustível"], [{ cycle: "highway" }, "ciclo"],
    [{ unit: "L/100km" }, "unidade"], [{ protocol: "PBEV 2025" }, "protocolo"],
  ] as const) {
    const groups = energyGroups([profile("primeira", [measurement]), profile("segunda", [{ ...measurement, ...override }])], "consumption");
    assert.equal(groups.length, 2);
    assert.ok(groups.every(group => !group.comparable));
    assert.deepEqual(groups[0].differences, [difference]);
  }
  const groups = energyGroups([first, profile("segunda", [{ ...measurement, value: 13 }]), profile("terceira", [])], "consumption");
  assert.equal(groups.length, 2);
  assert.deepEqual(groups.map(group => [group.reference.value, group.reference.cycle, group.comparable]), [
    [12, "city", true], [14, "highway", false],
  ]);
  assert.deepEqual([...groups[0].byVersion.keys()], ["primeira", "segunda"]);
  assert.equal(energyGroups([first, profile("segunda", [])], "consumption").every(group => !group.comparable), true);
});

test("normaliza grafias do protocolo sem perder a grafia de cada medição", () => {
  const protocol = "Ensaio Padrão 2026";
  const decomposed = protocol.toUpperCase().normalize("NFD");
  const groups = energyGroups([
    profile("primeira", [{ ...measurement, protocol }]),
    profile("segunda", [{ ...measurement, protocol: decomposed }]),
    profile("terceira", [{ ...measurement, protocol: "Ensaio Padrão 2025" }]),
  ], "consumption");
  assert.equal(groups.length, 2);
  assert.deepEqual(groups.map(({ comparable, differences }) => [comparable, differences]),
    [[true, ["protocolo"]], [false, ["protocolo"]]]);
  assert.equal(groups[0].byVersion.get("primeira")?.[0].protocol, protocol);
  assert.equal(groups[0].byVersion.get("segunda")?.[0].protocol, decomposed);
});

test("explica a incompatibilidade pelas medições mais próximas", () => {
  const reference = { ...measurement, fuel: "ethanol" as const };
  const groups = energyGroups([
    profile("primeira", [reference]),
    profile("segunda", [
      { ...reference, protocol: "PBEV 2025" },
      { ...reference, id: "rodovia", cycle: "highway", protocol: "PBEV 2025" },
      { ...reference, id: "gasolina", fuel: "gasoline", protocol: "PBEV 2025" },
    ]),
  ], "consumption");
  assert.equal(groups[0].comparable, false);
  assert.deepEqual(groups[0].differences, ["protocolo"]);
});

test("valida unidades e distingue ISOFIX de série, ausência e zero", () => {
  const isofix: VersionMarker = { ...measurement, id: "isofix", field: "isofix", state: "known",
    value: true, unit: null, fuel: null, cycle: null, protocol: null };
  const trunk: VersionMarker = { ...isofix, id: "porta-malas", field: "trunk", value: 0, unit: "L" };
  const optional: VersionMarker = { ...isofix, state: "optional", value: null };
  const absent: VersionMarker = { ...isofix, state: "absent", value: null };
  const parse = (markers: VersionMarker[]) => versionDetails.safeParse({
    status: "ok", revision: "rd-11-br-1", versions: [profile("primeira", markers)],
  });
  for (const markers of [[isofix, trunk], [optional], [absent], [{ ...trunk, state: "unknown", value: null }]] as VersionMarker[][]) {
    const result = parse(markers);
    assert.ok(result.success);
    assert.deepEqual(result.data.versions[0].markers.map(marker => marker.value), markers.map(marker => marker.value));
  }
  for (const marker of [{ ...isofix, value: false }, { ...optional, value: false },
    { ...trunk, unit: "kg" }, { ...measurement, cycle: null },
    { ...measurement, state: "unknown", value: 0 }, { ...measurement, source: { ...source, url: "javascript:alert(0)" } },
  ] as VersionMarker[]) assert.equal(parse([marker]).success, false);
});
