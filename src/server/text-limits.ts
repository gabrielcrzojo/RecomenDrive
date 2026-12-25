import "server-only";
import { createHmac } from "node:crypto";
import { isIP, SocketAddress } from "node:net";
import { ipAddress } from "@vercel/functions";
import type { Interpreter } from "../recommendations/contract.ts";
import { runStage } from "../recommendations/evaluate.ts";
import { admitText } from "./db.ts";
import { defaultGroqModel } from "./groq/interpreter.ts";

function clientIdentity(request: Request) {
  const address = process.env.VERCEL === "1" ? ipAddress(request) : "127.0.0.1";
  const secret = process.env.AI_LIMIT_SECRET;
  const version = address && isIP(address);
  if (!address || !version || !secret || Buffer.byteLength(secret) < 32) {
    throw new Error("Identificação do cliente indisponível.");
  }
  const ip = new SocketAddress({ address, family: version === 6 ? "ipv6" : "ipv4" }).address;
  const windowId = Math.floor(Date.now() / 60_000);
  return { windowId, key: createHmac("sha256", secret).update(`${windowId}:${ip}`).digest() };
}

export function withTextLimit(scope: "client" | "global", request: Request, interpret: Interpreter): Interpreter {
  return async (query, signal) => {
    const started = performance.now();
    let admitted: boolean | undefined;
    try {
      const timeout = AbortSignal.timeout(750);
      const deadline = signal ? AbortSignal.any([signal, timeout]) : timeout;
      admitted = await runStage(() => {
        if (scope === "global") return admitText(null, null);
        const { key, windowId } = clientIdentity(request);
        return admitText(key, windowId);
      }, deadline);
      deadline.throwIfAborted();
    } catch {
      admitted = undefined;
    }
    const status = admitted === true ? "admitted" : admitted === false ? "rate_limited" : "ai_unavailable";
    console.info({
      event: "recommendation.limit", scope, status, durationMs: Math.round(performance.now() - started),
      model: process.env.GROQ_MODEL?.trim() || defaultGroqModel,
    });
    if (status !== "admitted") return { status: "error", code: status };
    return interpret(query, signal);
  };
}
