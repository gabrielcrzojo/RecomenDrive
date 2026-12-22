import { z } from "zod";
import { idPattern } from "./domain.ts";

export const catalogId = z.string().max(96).regex(new RegExp(idPattern), "Use um identificador minúsculo separado por hífens.");

// In Unicode mode this matches isolated surrogates, not valid pairs.
export function isWellFormedUnicode(value: string) {
  return !/[\uD800-\uDFFF]/u.test(value);
}

export function isStorableText(value: string) {
  return !value.includes("\0") && isWellFormedUnicode(value);
}

export const catalogUrl = z.url({ protocol: /^https?$/ }).max(2_048)
  .refine(isStorableText, "Use uma URL Unicode válida, sem caractere nulo.")
  .refine((value) => {
    try {
      const parsed = new URL(value);
      return !parsed.username && !parsed.password;
    } catch {
      return false;
    }
  }, "Use uma URL HTTP(S) sem credenciais.");
