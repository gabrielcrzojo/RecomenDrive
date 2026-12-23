"use client";

import { useEffect, useId, useRef, useState } from "react";
import type { VersionMedia } from "../versions/contract";

const loadDeadlineMs = 15_000;
const dracoDecoder = "https://www.gstatic.com/draco/versioned/decoders/1.5.7/";
const dracoFiles = {
  "draco_decoder.js": "5656ccaf1f50300e3c318e15c3313430483f3866cd9c25f22fbf9d6f229e6728",
  "draco_wasm_wrapper.js": "e8049906ef3f8f75d3456c22a3f31bfdfe5b5b5bd09ccdec613b9e9a49d554d8",
  "draco_decoder.wasm": "2516a4e43526d71787bf2f678f951329f7f858f8f15f42d4bc9e370b31a0da3a",
} as const;
type ViewerState = "image" | "loading" | "ready" | "error" | "timeout";
type Credits = NonNullable<VersionMedia["images"][number]["credits"]>;
type ModelViewer = typeof import("@google/model-viewer").ModelViewerElement;
let decoderUrls: Map<string, string> | undefined;

async function setupDraco(registration: ModelViewer, signal: AbortSignal) {
  if (decoderUrls) return;
  const files = typeof WebAssembly === "object" ? ["draco_wasm_wrapper.js", "draco_decoder.wasm"] as const : ["draco_decoder.js"] as const;
  const assets = await Promise.all(files.map(async file => {
    const url = dracoDecoder + file;
    const response = await fetch(url, { signal, credentials: "omit" });
    if (!response.ok) throw new Error(`Decoder Draco indisponível (${response.status})`);
    const bytes = await response.arrayBuffer();
    const hash = new Uint8Array(await crypto.subtle.digest("SHA-256", bytes));
    if (Array.from(hash, byte => byte.toString(16).padStart(2, "0")).join("") !== dracoFiles[file]) {
      throw new Error("SHA-256 divergente no decoder Draco");
    }
    return { url, bytes };
  }));
  signal.throwIfAborted();
  if (decoderUrls) return;

  // Three.js keeps the first decoder load promise, including a rejection. Resolve the
  // transport and validate the files before letting it initialize the decoder.
  decoderUrls = new Map(assets.map(({ url, bytes }) => [url, URL.createObjectURL(new Blob([bytes]))]));
  registration.mapURLs(url => decoderUrls?.get(url) ?? url);
}

export function VehicleViewer({ name, media }: { name: string; media?: VersionMedia }) {
  const [state, setState] = useState<ViewerState>("image");
  const [imageIndex, setImageIndex] = useState(0);
  const host = useRef<HTMLDivElement>(null);
  const button = useRef<HTMLButtonElement>(null);
  const stage = useId();
  const active = state === "loading" || state === "ready";
  const url = media?.showroom?.url;
  const decoder = media?.showroom?.decoder;

  useEffect(() => {
    const container = host.current;
    if (!active || !url || !container) return;

    const controller = new AbortController();
    const { signal } = controller;
    let objectUrl: string | undefined;
    let viewer: InstanceType<ModelViewer> | undefined;

    function fail(reason: "error" | "timeout") {
      if (signal.aborted) return;
      controller.abort();
      if (container?.contains(document.activeElement)) button.current?.focus();
      setState(reason);
    }

    const loaded = () => {
      if (signal.aborted) return;
      window.clearTimeout(deadline);
      setState("ready");
    };
    const failed = () => fail("error");
    const deadline = window.setTimeout(() => fail("timeout"), loadDeadlineMs);

    async function mount(elementHost: HTMLDivElement, modelUrl: string) {
      const context = document.createElement("canvas").getContext("webgl2");
      if (!context) throw new Error("WebGL 2 indisponível");
      context.getExtension("WEBGL_lose_context")?.loseContext();

      const existing = customElements.get("model-viewer") as ModelViewer | undefined;
      const registration = existing ?? (await import("@google/model-viewer")).ModelViewerElement;
      if (signal.aborted) return;

      const response = await fetch(modelUrl, { signal, credentials: "omit" });
      if (!response.ok) throw new Error(`GLB indisponível (${response.status})`);
      const bytes = await response.blob();
      if (signal.aborted) return;
      if (decoder === "draco") await setupDraco(registration, signal);
      if (signal.aborted) return;

      objectUrl = URL.createObjectURL(bytes);
      viewer = document.createElement("model-viewer") as InstanceType<ModelViewer>;
      // Each activation owns a new object URL that is revoked on close.
      registration.modelCacheSize = 0;
      if (decoder === "draco") registration.dracoDecoderLocation = dracoDecoder;
      viewer.setAttribute("alt", `Modelo 3D do exterior de ${name}`);
      viewer.setAttribute("camera-controls", "");
      viewer.setAttribute("touch-action", "pan-y");
      viewer.setAttribute("interaction-prompt", "none");
      viewer.setAttribute("loading", "eager");
      viewer.addEventListener("load", loaded, { once: true });
      viewer.addEventListener("error", failed);
      elementHost.append(viewer);
      viewer.setAttribute("src", objectUrl);
    }

    void mount(container, url).catch(failed);
    return () => {
      controller.abort();
      window.clearTimeout(deadline);
      if (viewer) {
        const element = viewer;
        element.removeEventListener("load", loaded);
        element.removeEventListener("error", failed);
        const clearSource = () => element.removeAttribute("src");
        if (element.loaded) clearSource();
        // A decode already in progress can finish after the element disconnects.
        else element.addEventListener("load", clearSource, { once: true });
        element.remove();
      }
      if (objectUrl) URL.revokeObjectURL(objectUrl);
    };
  }, [active, decoder, name, url]);

  const image = media?.images[imageIndex];
  const imageCredits = state !== "ready" ? image?.credits : undefined;
  const credits = imageCredits ?? media?.showroom?.credits;
  const status = {
    image: "", loading: "Carregando o modelo 3D…", ready: "Modelo 3D carregado. Arraste ou use as setas no modelo para girar.",
    error: "Não foi possível abrir o modelo 3D. Você pode tentar novamente.",
    timeout: "O carregamento 3D demorou demais. Você pode tentar novamente.",
  }[state];

  return <figure className="version-media" aria-label={`Mídia de ${name}`}>
    {url && <div className="vehicle-actions">
      <button ref={button} type="button" className={active ? "secondary" : undefined} aria-controls={stage}
        onClick={() => {
          setState(active ? "image" : "loading");
          button.current?.focus();
        }}>
        {active ? "Voltar à imagem" : state === "image" ? "Ver em 3D" : "Tentar 3D novamente"}
      </button>
    </div>}
    <div id={stage} className="vehicle-stage">
      {state !== "ready" && (image
        // The catalog supplies the original image URL and can fall back to another source.
        // eslint-disable-next-line @next/next/no-img-element
        ? <img key={image.url} src={image.url} alt={`${image.kind === "cover" ? "Imagem do exterior" : "Foto"} de ${name}`}
          referrerPolicy="no-referrer" onError={() => setImageIndex(index => index + 1)} />
        : <p className="muted">Imagem indisponível · {name}</p>)}
      {active && <div ref={host} className="vehicle-viewer" inert={state !== "ready"} />}
    </div>
    {url && <p className="feedback" role="status">{status}</p>}
    {credits && <figcaption className="vehicle-credits muted"><CreditLinks credits={credits}
      subject={imageCredits ? "Imagem adaptada" : "Modelo 3D adaptado"} /></figcaption>}
  </figure>;
}

function CreditLinks({ credits, subject }: { credits: Credits; subject: string }) {
  return <>
    <p>{subject} de <a href={credits.sourceUrl} target="_blank" rel="noreferrer">{credits.title}</a>, por {credits.author} · <a
      href={credits.licenseUrl} target="_blank" rel="noreferrer">{credits.license}</a></p>
    <p>{credits.changes} {credits.differences}</p>
  </>;
}
