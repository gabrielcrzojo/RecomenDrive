import "server-only";
import { createGroqInterpreter } from "./interpreter.ts";

export const interpretText = createGroqInterpreter(() => ({
  enabled: process.env.AI_ENABLED === "true",
  key: process.env.GROQ_API_KEY?.trim(),
  model: process.env.GROQ_MODEL?.trim() || undefined,
}));
