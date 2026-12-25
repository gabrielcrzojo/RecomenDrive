import { glob, readFile } from "node:fs/promises";

const names = ["GROQ_API_KEY", "AI_LIMIT_SECRET", "DATABASE_URL", "DATABASE_URL_UNPOOLED"];
const markers = [
  ...names,
  ...names.map(name => process.env[name]).filter((value): value is string => Boolean(value)),
  "gsk_", "postgresql://", "RD18-privado-72c9",
];
let files = 0;
for await (const path of glob(".next/static/**/*.{js,css,map}")) {
  const contents = await readFile(path, "utf8");
  if (markers.some(marker => contents.includes(marker))) {
    throw new Error("Referência sensível no conteúdo público.");
  }
  files++;
}
if (!files) throw new Error("Compile a aplicação antes da inspeção.");
console.log(`RD-18 · ${files} arquivos públicos verificados, zero ocorrências.`);
