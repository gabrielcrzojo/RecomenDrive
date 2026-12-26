import { writeFile } from "node:fs/promises";
import { createRequire } from "node:module";
import { resolve } from "node:path";

const [source, output, toolDirectory] = process.argv.slice(2);
if (!source || !output || !toolDirectory) {
  throw new Error("Uso: node optimize_dolphin_mini.mjs entrada.glb saída.glb diretório-das-ferramentas");
}

const requireTool = createRequire(resolve(toolDirectory, "package.json"));
const { Logger, NodeIO } = requireTool("@gltf-transform/core");
const { ALL_EXTENSIONS } = requireTool("@gltf-transform/extensions");
const { compactPrimitive, draco, flatten, join, prune, transformMesh, weld } =
  requireTool("@gltf-transform/functions");
const { MeshoptSimplifier } = requireTool("meshoptimizer");
const draco3d = requireTool("draco3dgltf");

await MeshoptSimplifier.ready;
if (!MeshoptSimplifier.supported) {
  throw new Error("O ambiente não oferece suporte ao simplificador de malhas.");
}
const io = new NodeIO().registerExtensions(ALL_EXTENSIONS).registerDependencies({
  "draco3d.encoder": await draco3d.createEncoderModule(),
});
const document = await io.read(source);
document.setLogger(new Logger(Logger.Verbosity.WARN));
const root = document.getRoot();

// The editable scene keeps inherited transforms. Bake the static mesh into
// one coordinate system for a shared position quantization grid in the GLB.
await document.transform(flatten({ cleanup: false }), weld());
const identity = [1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1];
const meshNodes = root.listNodes().filter((node) => node.getMesh());
if (new Set(meshNodes.map((node) => node.getMesh())).size !== meshNodes.length) {
  throw new Error("A cena de preparação deve ter uma malha distinta por peça.");
}
for (const node of meshNodes) {
  transformMesh(node.getMesh(), node.getWorldMatrix());
  node.setMatrix(identity);
}

// Targets vary by material. The maximum error is in meters, and open borders
// are locked so panels, trims and glazing retain their shared contours.
const profiles = new Map([
  ["Carro_Pintura", { ratio: 0.92, error: 0.00035 }],
  ["Carro_Plastico_Brilho", { ratio: 0.30, error: 0.0020 }],
  ["Carro_Plastico", { ratio: 0.27, error: 0.0025 }],
  ["Carro_Cromado", { ratio: 0.33, error: 0.0012 }],
  ["Pneus · borracha", { ratio: 0.55, error: 0.0012 }],
  ["Vidros GL · fumê com fundo opaco", { ratio: 0.78, error: 0.00055 }],
  ["Carro_Freio", { ratio: 0.35, error: 0.0020 }],
  ["Carro_Freio_Disco", { ratio: 0.50, error: 0.0015 }],
]);
// Use a lower simplification error on painted edges and bumper corners.
const paintedPanels = new Set([
  "Object_33", "Object_35", "Object_38", "Object_39", "Object_40", "Object_49",
]);

// The source batches each panel with other painted components. In the
// normalized GLB coordinates, these bounds isolate the complete hood and hatch.
const reflectionPanels = new Map([
  ["Object_35", { name: "capô", halfWidth: 0.79, longitudinalSign: 1, nearZ: 1.06, triangles: 2156 }],
  ["Object_39", { name: "tampa traseira", halfWidth: 0.58, longitudinalSign: -1, nearZ: 1.63, triangles: 1688 }],
]);

function lockPanelVertices(positions, panel) {
  const locks = new Uint8Array(positions.length / 3);
  for (let vertex = 0; vertex < locks.length; vertex += 1) {
    const offset = vertex * 3;
    if (Math.abs(positions[offset]) < panel.halfWidth
        && panel.longitudinalSign * positions[offset + 2] > panel.nearZ) {
      locks[vertex] = 1;
    }
  }
  return locks;
}

function countLockedTriangles(indices, locks) {
  let count = 0;
  for (let offset = 0; offset < indices.length; offset += 3) {
    if (locks[indices[offset]] && locks[indices[offset + 1]] && locks[indices[offset + 2]]) {
      count += 1;
    }
  }
  return count;
}

const measurements = [];
for (const node of meshNodes) {
  for (const primitive of node.getMesh().listPrimitives()) {
    const finish = primitive.getMaterial();
    const material = finish.getName();
    const profile = material === "Carro_Pintura" && paintedPanels.has(node.getName())
      ? { ratio: 0.99, error: 0.00020 }
      : profiles.get(material);
    const indices = primitive.getIndices();
    const before = indices.getCount() / 3;
    if (!profile || before < 450) {
      measurements.push({ node: node.getName(), material, before, after: before });
      continue;
    }

    const positions = primitive.getAttribute("POSITION").getArray();
    const normals = primitive.getAttribute("NORMAL").getArray();
    const uvs = primitive.getAttribute("TEXCOORD_0")?.getArray();
    const normalWeight = material === "Carro_Pintura" ? 0.04 : 0.025;
    const weights = [normalWeight, normalWeight, normalWeight];
    if (uvs) weights.push(0.04, 0.04);
    const attributes = new Float32Array((positions.length / 3) * weights.length);
    for (let vertex = 0; vertex < positions.length / 3; vertex += 1) {
      const offset = vertex * weights.length;
      attributes.set(normals.subarray(vertex * 3, vertex * 3 + 3), offset);
      if (uvs) attributes.set(uvs.subarray(vertex * 2, vertex * 2 + 2), offset + 3);
    }
    const textured = finish.getBaseColorTexture() || finish.getNormalTexture()
      || finish.getMetallicRoughnessTexture() || finish.getOcclusionTexture()
      || finish.getEmissiveTexture();
    const flags = ["LockBorder", "ErrorAbsolute"];
    if (!textured) flags.push("Permissive");
    const sourceIndices = new Uint32Array(indices.getArray());
    const panel = reflectionPanels.get(node.getName());
    const locks = panel ? lockPanelVertices(positions, panel) : null;
    if (panel && countLockedTriangles(sourceIndices, locks) !== panel.triangles) {
      throw new Error(`A malha de origem do ${panel.name} diverge do inventário da RD-13.`);
    }
    const [simplified, error] = MeshoptSimplifier.simplifyWithAttributes(
      sourceIndices, positions, 3, attributes, weights.length,
      weights, locks, 3 * Math.ceil(before * profile.ratio), profile.error,
      flags,
    );
    if (panel && countLockedTriangles(simplified, locks) !== panel.triangles) {
      throw new Error(`A simplificação alterou a contagem de triângulos do ${panel.name}.`);
    }
    indices.setArray(simplified);
    compactPrimitive(primitive);
    measurements.push({
      node: node.getName(), material, before, after: simplified.length / 3, error,
      ...(panel && { preservedPanel: panel.name, lockedTriangles: panel.triangles }),
    });
  }
}

await document.transform(
  join({
    cleanup: false,
    filter: (node) => node.getMesh()?.listPrimitives().every(
      (part) => part.getMaterial().getAlphaMode() === "OPAQUE",
    ) ?? false,
  }),
  prune({ keepExtras: true }),
  draco({
    method: "edgebreaker",
    encodeSpeed: 5,
    decodeSpeed: 5,
    quantizePosition: 16,
    quantizeNormal: 14,
    quantizeTexcoord: 14,
    quantizationVolume: "scene",
  }),
);
root.getAsset().copyright = "2024 BYD Dolphin Mini by tonielpro520, CC BY 4.0";
root.getAsset().extras = {
  title: "2024 BYD Dolphin Mini",
  author: "tonielpro520 (https://sketchfab.com/tonielpro520)",
  source: "https://sketchfab.com/3d-models/2024-byd-dolphin-mini-c4a97baaadda487faa7ed90ecd1b057d",
  license: "https://creativecommons.org/licenses/by/4.0/",
  changes: "RecomenDrive G3D-02: exterior GL brasileiro, rodas reconstruídas, textura de borracha procedural, divisórias com normais suavizadas, acabamento, emblemas e fechamento; capô e tampa preservados na otimização.",
};

const bytes = await io.writeBinary(document);
await writeFile(output, bytes, { flag: "wx" });
console.log(JSON.stringify({
  bytes: bytes.byteLength,
  triangles: measurements.reduce((total, part) => total + part.after, 0),
  parts: measurements,
}, null, 2));
