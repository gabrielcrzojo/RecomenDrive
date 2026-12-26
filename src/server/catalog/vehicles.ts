import { sql } from "drizzle-orm";
import type { NodePgDatabase } from "drizzle-orm/node-postgres";

export type Vehicle = {
  make: string;
  model: string;
  trim: string;
  modelId: string;
  versionId: string;
};

export type VehicleSnapshot = { revision: string; vehicles: Vehicle[] };

export async function readVehicles(db: Pick<NodePgDatabase, "execute">, signal?: AbortSignal): Promise<VehicleSnapshot> {
  signal?.throwIfAborted();
  const { rows } = await db.execute<Vehicle & { revision: string }>(sql`
    SELECT p.revision_id AS revision, m.make, m.name AS model, v.trim,
      m.id AS "modelId", v.id AS "versionId"
    FROM catalog_publication p
    LEFT JOIN catalog_versions v ON v.revision_id = p.revision_id AND v.active
    LEFT JOIN catalog_models m ON (m.revision_id, m.id) = (v.revision_id, v.model_id)
    WHERE p.singleton`);
  signal?.throwIfAborted();
  if (!rows.length) throw new Error("Catálogo sem revisão publicada");
  return { revision: rows[0].revision, vehicles: rows.filter(row => row.versionId) };
}

export function normalizeName(value: string) {
  return value.toLocaleLowerCase("pt-BR").normalize("NFD").replace(/\p{M}/gu, "")
    .replace(/\s+/g, " ").trim();
}

type Match = { label: string; modelId: string; versionId?: string };

// O alias VW identifica a marca. Os nomes e acabamentos vêm exclusivamente da publicação.
export function matchVehicle(text: string, vehicles: readonly Vehicle[]) {
  const input = normalizeName(text);
  const matches = new Map<string, Match>();
  let length = 0;
  for (const { make, model, trim, modelId, versionId } of vehicles) {
    const brand = normalizeName(make);
    const prefixes = ["", brand, ...(brand === "volkswagen" ? ["vw"] : [])];
    for (const prefix of prefixes) {
      const name = normalizeName([prefix, model].filter(Boolean).join(" "));
      for (const specific of [false, true]) {
        const term = specific ? name + " " + normalizeName(trim) : name;
        if (term.length < length || (input !== term && !input.startsWith(term + " "))) continue;
        if (term.length > length) matches.clear();
        length = term.length;
        const label = [make, model, ...(specific ? [trim] : [])].join(" ");
        matches.set(specific ? `version:${versionId}` : `model:${modelId}`, { label, modelId, ...(specific && { versionId }) });
      }
    }
  }
  if (!length) return;
  const rest = input.slice(length).trimStart();
  if (matches.size > 1) return { ambiguous: true, rest } as const;
  return { ...matches.values().next().value!, rest };
}

// Protege também nomes em frases que o analisador não conseguiu decompor por inteiro.
export function mentionsVehicle(text: string, vehicles: readonly Vehicle[]) {
  const words = normalizeName(text).replace(/[,;.!?]+/g, " ").split(/\s+/);
  const tokens = new Set(words);
  return vehicles.some(({ model }) => {
    const name = normalizeName(model).split(" ");
    if (!tokens.has(name[0])) return false;
    return words.some((word, index) => word === name[0] && name.every((token, offset) => words[index + offset] === token));
  });
}
