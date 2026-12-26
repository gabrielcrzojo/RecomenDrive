import { readFile, readdir } from "node:fs/promises";
import { join, posix } from "node:path";
import { parse, type DefaultTreeAdapterMap } from "parse5";
import type { SiteConfig } from "vitepress";

type HtmlNode = DefaultTreeAdapterMap["node"];
type LinkConfig = Pick<SiteConfig, "outDir" | "cleanUrls"> & { site: Pick<SiteConfig["site"], "base"> };

// Artifacts are public-facing. Never print matching content; report only the path.
const blockedFile = /^(?:\.env(?:\..*)?|.*\.(?:pem|key|p12|pfx|har|sqlite3?|db))$/i;
const textFile = /\.(?:html|css|js|mjs|cjs|json|map|svg|txt|xml|md|ya?ml)$/i;
const credentialPatterns = [
  /\bgsk_[A-Za-z0-9]{20,}\b/,
  /\bgh[pousr]_[A-Za-z0-9]{20,}\b/,
  /\bgithub_pat_[A-Za-z0-9_]{20,}\b/,
  /\bAKIA[A-Z0-9]{16}\b/,
  /-----BEGIN (?:[A-Z]+ )?PRIVATE KEY-----/,
  /postgres(?:ql)?:\/\/[^\s@]+:[^\s@]+@[^\s/]+\.neon\.tech\b/i,
];

async function artifactFiles(outDir: string) {
  const files = new Map<string, string>();
  async function visit(parts: string[]) {
    for (const entry of await readdir(join(outDir, ...parts), { withFileTypes: true })) {
      const path = [...parts, entry.name];
      const relative = path.join("/");
      if (entry.isSymbolicLink() || blockedFile.test(entry.name)) {
        throw new Error(`Arquivo não permitido no artefato documental: ${relative}`);
      }
      if (entry.isDirectory()) await visit(path);
      else if (entry.isFile()) {
        const absolute = join(outDir, ...path);
        if (textFile.test(entry.name)) {
          const content = await readFile(absolute, "utf8");
          if (credentialPatterns.some(pattern => pattern.test(content))) {
            throw new Error(`Possível credencial no artefato documental: ${relative}`);
          }
        }
        files.set(path.map(encodeURIComponent).join("/"), absolute);
      }
    }
  }
  await visit([]);
  return files;
}

function readPage(html: string) {
  const anchors = new Set<string>();
  const links = new Set<string>();
  const assets = new Set<string>();

  function visit(node: HtmlNode) {
    if ("attrs" in node) {
      const attr = (name: string) => node.attrs.find(item => item.name === name)?.value;
      const id = attr("id");
      if (id) anchors.add(id);

      if (node.tagName === "a") {
        const name = attr("name");
        const href = attr("href");
        if (name) anchors.add(name);
        if (href) links.add(href);
      }
      if (node.tagName === "link") {
        const href = attr("href");
        if (href) assets.add(href);
      }
      if (["img", "script", "source", "video", "audio", "iframe"].includes(node.tagName)) {
        const src = attr("src");
        if (src) assets.add(src);
      }
      if (node.tagName === "video") {
        const poster = attr("poster");
        if (poster) assets.add(poster);
      }
    }

    if ("childNodes" in node) {
      for (const child of node.childNodes) visit(child);
    }
  }

  visit(parse(html));
  return { anchors, links, assets };
}

export async function checkLinks({ outDir, site, cleanUrls }: LinkConfig) {
  const base = new URL(site.base, "https://docs.invalid/");
  const files = await artifactFiles(outDir);
  const pages = new Map<string, ReturnType<typeof readPage>>();

  for (const [path, absolute] of files) {
    if (path.endsWith(".html")) pages.set(path, readPage(await readFile(absolute, "utf8")));
  }

  const brokenLinks: string[] = [];

  for (const [file, { links, assets }] of pages) {
    const pageUrl = file.replace(/(^|\/)index\.html$/, "$1");
    const source = new URL(cleanUrls ? pageUrl.replace(/\.html$/, "") : pageUrl, base);

    for (const href of [...links, ...assets]) {
      const target = new URL(href, source);
      if (target.origin !== base.origin || !target.pathname.startsWith(base.pathname)) continue;

      const path = target.pathname.slice(base.pathname.length);
      const extension = posix.extname(path);
      if (assets.has(href) || (extension && extension !== ".html")) {
        if (!files.has(path)) brokenLinks.push(`${file} → ${href}`);
        continue;
      }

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
