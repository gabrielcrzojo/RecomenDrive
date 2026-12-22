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
  ["Carro_Pintura", { ratio: 0.54, error: 0.0018 }],
  ["Carro_Plastico_Brilho", { ratio: 0.30, error: 0.0020 }],
  ["Carro_Plastico", { ratio: 0.27, error: 0.0025 }],
  ["Carro_Cromado", { ratio: 0.33, error: 0.0012 }],
  ["Pneus · borracha", { ratio: 0.55, error: 0.0012 }],
  ["Vidros GS · fumê com fundo opaco", { ratio: 0.48, error: 0.0015 }],
  ["Carro_Freio", { ratio: 0.35, error: 0.0020 }],
  ["Carro_Freio_Disco", { ratio: 0.50, error: 0.0015 }],
]);
// Reserve more geometry where continuous strip lights cross the hood,
// the hatch or the front and rear painted bumper corners.
const paintedPanels = new Set([
  "Object_33", "Object_35", "Object_38", "Object_39", "Object_40", "Object_49",
]);
const measurements = [];
for (const node of meshNodes) {
  for (const primitive of node.getMesh().listPrimitives()) {
    const finish = primitive.getMaterial();
    const material = finish.getName();
    const profile = material === "Carro_Pintura" && paintedPanels.has(node.getName())
      ? { ratio: 0.84, error: 0.00065 }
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
    const [simplified, error] = MeshoptSimplifier.simplifyWithAttributes(
      new Uint32Array(indices.getArray()), positions, 3, attributes, weights.length,
      weights, null, 3 * Math.ceil(before * profile.ratio), profile.error,
      flags,
    );
    indices.setArray(simplified);
    compactPrimitive(primitive);
    measurements.push({ node: node.getName(), material, before, after: simplified.length / 3, error });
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
    quantizeNormal: 12,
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
  changes: "RecomenDrive RD-13: exterior para o GS brasileiro, materiais, rodas, fechamento e otimização.",
};

const bytes = await io.writeBinary(document);
await writeFile(output, bytes, { flag: "wx" });
console.log(JSON.stringify({
  bytes: bytes.byteLength,
  triangles: measurements.reduce((total, part) => total + part.after, 0),
  parts: measurements,
}, null, 2));
