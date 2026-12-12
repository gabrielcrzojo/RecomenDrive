import { z } from "zod";

export function isStorableText(value: string) {
  return !value.includes("\0") && value.isWellFormed();
}

export const catalogUrl = z.url({ protocol: /^https?$/ }).max(2_048)
  .refine(isStorableText, "Use uma URL Unicode válida, sem caractere nulo.")
  .refine((value) => {
    const parsed = URL.parse(value);
    return parsed !== null && !parsed.username && !parsed.password;
  }, "Use uma URL HTTP(S) sem credenciais.");
