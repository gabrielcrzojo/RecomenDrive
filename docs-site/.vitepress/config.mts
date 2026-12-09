import { defineConfig } from "vitepress";
import { checkLinks } from "./check-links.mts";

export default defineConfig({
  title: "RecomenDrive",
  lang: "pt-BR",
  srcDir: "../docs",
  ignoreDeadLinks: false,
  buildEnd: checkLinks,
});
