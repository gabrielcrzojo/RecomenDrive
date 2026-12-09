import { glob, readFile } from "node:fs/promises";
import { join, posix, sep } from "node:path";
import { parse, type DefaultTreeAdapterMap } from "parse5";
import type { SiteConfig } from "vitepress";

type HtmlNode = DefaultTreeAdapterMap["node"];

function readPage(html: string) {
  const anchors = new Set<string>();
  const links = new Set<string>();

  function visit(node: HtmlNode) {
    if ("attrs" in node) {
      const id = node.attrs.find((attr) => attr.name === "id");
      if (id) anchors.add(id.value);

      if (node.tagName === "a") {
        const name = node.attrs.find((attr) => attr.name === "name");
        const href = node.attrs.find((attr) => attr.name === "href");
        if (name) anchors.add(name.value);
        if (href) links.add(href.value);
      }
    }

    if ("childNodes" in node) {
      for (const child of node.childNodes) visit(child);
    }
  }

  visit(parse(html));
  return { anchors, links };
}

export async function checkLinks({ outDir, site, cleanUrls }: SiteConfig) {
  const base = new URL(site.base, "https://docs.invalid/");
  const pages = new Map<string, ReturnType<typeof readPage>>();

  for await (const file of glob("**/*.html", { cwd: outDir })) {
    const path = file.split(sep).map(encodeURIComponent).join("/");
    pages.set(path, readPage(await readFile(join(outDir, file), "utf8")));
  }

  const brokenLinks: string[] = [];

  for (const [file, { links }] of pages) {
    const pageUrl = file.replace(/(^|\/)index\.html$/, "$1");
    const source = new URL(cleanUrls ? pageUrl.replace(/\.html$/, "") : pageUrl, base);

    for (const href of links) {
      const target = new URL(href, source);
      if (target.origin !== base.origin || !target.pathname.startsWith(base.pathname)) continue;

      const path = target.pathname.slice(base.pathname.length);
      const extension = posix.extname(path);
      if (extension && extension !== ".html") continue;

      const page = path === "" || path.endsWith("/")
        ? pages.get(path + "index.html")
        : pages.get(path) ?? pages.get(path + ".html") ?? pages.get(path + "/index.html");
      const anchor = decodeURIComponent(target.hash.slice(1));
      if (!page || (anchor && anchor.toLowerCase() !== "top" && !page.anchors.has(anchor))) {
        brokenLinks.push(`${file} → ${href}`);
      }
    }
  }

  if (brokenLinks.length) {
    throw new Error(`Links internos inválidos:\n${brokenLinks.join("\n")}`);
  }
}
