import { z } from "zod";
import { resolveInterpretation } from "../../recommendations/clarification.ts";
import { filters, interpretation, questionCode, type Filters } from "../../recommendations/contract.ts";

// O provedor exige chaves presentes. O contrato público representa ausência por omissão.
export const providerFields = z.strictObject(filters.shape).omit({ vehicle: true }).shape;
const nullableFields = Object.fromEntries(
  Object.entries(providerFields).map(([name, field]) => [name, field.unwrap().nullable()] as const),
);
const budgetFields = filters.shape.bodyBudgets.unwrap().element;
const providerOutput = z.strictObject({
  filters: z.strictObject({
    ...nullableFields,
    bodyBudgets: z.array(budgetFields.extend({ transmission: budgetFields.shape.transmission.unwrap().nullable() }))
      .min(1).max(budgetFields.shape.bodyType.options.length).nullable(),
  }),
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
    const { bodyBudgets, ...common } = result.filters;
    const interpretedFilters = Object.fromEntries(Object.entries(common).filter(([, field]) => field !== null)) as Filters;
    if (bodyBudgets) interpretedFilters.bodyBudgets = bodyBudgets.map(({ transmission, ...budget }) => ({
      ...budget, ...(transmission && { transmission }),
    }));
    return interpretation.parse(resolveInterpretation(interpretedFilters, result.questionCode ?? undefined));
  } catch {
    return { status: "error", code: "ai_unavailable" };
  }
}
