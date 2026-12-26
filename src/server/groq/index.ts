import "server-only";
import { createGroqInterpreter } from "./interpreter.ts";

const settings = () => ({
  enabled: process.env.AI_ENABLED === "true",
  key: process.env.GROQ_API_KEY?.trim(),
  model: process.env.GROQ_MODEL?.trim() || undefined,
});

export const interpretWithGroq = createGroqInterpreter(settings);

export function interpretationEnabled() {
  return settings().enabled;
}

export function groqEnabled() {
  return interpretationEnabled() && Boolean(settings().key);
}
