import { defineConfig } from "drizzle-kit";

export default defineConfig({
  dialect: "postgresql",
  schema: "./src/server/catalog/schema.ts",
  out: "./drizzle",
});
