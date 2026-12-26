// Preload exclusivo do processo Next iniciado pelo Playwright.
import { providerFields } from "../../src/server/groq/output.ts";
import { mockInterpreter } from "../../src/recommendations/mock.ts";

const originalFetch = globalThis.fetch;
globalThis.fetch = async (input, init) => {
  const url = input instanceof Request ? input.url : String(input);
  if (url !== "https://api.groq.com/openai/v1/chat/completions") return originalFetch(input, init);
  const request = new Request(input, init);
  const { messages } = await request.json();
  const interpreted = await mockInterpreter(JSON.parse(messages[1].content).pedido);
  if (interpreted.status === "error") return new Response(null, { status: interpreted.code === "rate_limited" ? 429 : 503 });
  const empty = Object.fromEntries(Object.keys(providerFields).map(key => [key, null]));
  const content = JSON.stringify({
    filters: { ...empty, ...interpreted.filters },
    questionCode: interpreted.status === "clarification" ? interpreted.question.code : null,
  });
  return Response.json({ choices: [{ finish_reason: "stop", message: { content } }] });
};
