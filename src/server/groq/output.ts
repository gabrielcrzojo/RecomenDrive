import { z } from "zod";
import { filters, interpretation, questionCode } from "../../recommendations/contract.ts";

// O provedor exige chaves presentes. O contrato público representa ausência por omissão.
const nullableFields = Object.fromEntries(
  Object.entries(filters.shape).map(([name, field]) => [name, field.unwrap().nullable()] as const),
);
const providerOutput = z.strictObject({
  filters: z.strictObject(nullableFields),
  questionCode: questionCode.nullable(),
});

export const responseFormat = {
  type: "json_schema",
  json_schema: {
    name: "interpretacao",
    strict: true,
    schema: z.toJSONSchema(providerOutput),
  },
} as const;

const questions = {
  monthly_budget: "Qual é o preço total máximo do veículo?",
  conflicting_requirements: "Qual dos requisitos conflitantes você deseja manter?",
  unsupported_requirement: "Podemos seguir sem o requisito que o catálogo não consegue verificar?",
} satisfies Record<z.infer<typeof questionCode>, string>;

const completion = z.object({
  choices: z.tuple([z.object({
    finish_reason: z.literal("stop"),
    message: z.object({ refusal: z.null().optional(), content: z.string() }),
  })]),
});

export function parseGroqCompletion(value: unknown): z.infer<typeof interpretation> {
  try {
    const { message } = completion.parse(value).choices[0];
    const result = providerOutput.parse(JSON.parse(message.content));
    const interpretedFilters = Object.fromEntries(Object.entries(result.filters).filter(([, field]) => field !== null));
    const code = result.questionCode;
    return interpretation.parse(code === null
      ? { status: "interpreted", filters: interpretedFilters }
      : { status: "clarification", filters: interpretedFilters, question: { code, text: questions[code] } });
  } catch {
    return { status: "error", code: "ai_unavailable" };
  }
}
