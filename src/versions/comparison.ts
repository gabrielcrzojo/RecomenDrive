import { protocolKey } from "../server/catalog/domain.ts";
import type { VersionDetails, VersionMarker } from "./contract.ts";

const criteria = { fuel: "combustível", cycle: "ciclo", unit: "unidade", protocol: "protocolo" } as const;
const matchingFields = Object.keys(criteria) as (keyof typeof criteria)[];

function matchingValue(marker: VersionMarker, criterion: keyof typeof criteria) {
  const value = marker[criterion];
  return criterion === "protocol" && value ? protocolKey(value) : value;
}

export function energyGroups(versions: VersionDetails[], field: "consumption" | "range") {
  const measurements = versions.flatMap(version => version.markers
    .filter(marker => marker.field === field && marker.state === "known")
    .map(marker => ({ versionId: version.versionId, marker })));
  const groups = new Map<string, { reference: VersionMarker; byVersion: Map<string, VersionMarker[]> }>();
  for (const { versionId, marker } of measurements) {
    const key = JSON.stringify(matchingFields.map(criterion => matchingValue(marker, criterion)));
    const group = groups.get(key) ?? { reference: marker, byVersion: new Map<string, VersionMarker[]>() };
    group.byVersion.set(versionId, [...(group.byVersion.get(versionId) ?? []), marker]);
    groups.set(key, group);
  }
  return Array.from(groups.values(), ({ reference, byVersion }) => {
    const alternatives = measurements.filter(item => !byVersion.has(item.versionId)).map(({ marker }) =>
      matchingFields.filter(criterion => matchingValue(marker, criterion) !== matchingValue(reference, criterion)));
    const distance = Math.min(...alternatives.map(fields => fields.length));
    const nearest = alternatives.filter(fields => fields.length === distance);
    return {
      reference, byVersion,
      comparable: byVersion.size >= 2,
      differences: matchingFields.filter(criterion => nearest.length > 0 && nearest.every(fields => fields.includes(criterion)))
        .map(criterion => criteria[criterion]),
    };
  });
}
