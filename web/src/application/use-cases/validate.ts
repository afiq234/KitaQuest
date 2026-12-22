import type { z } from "zod";
import { ValidationError } from "@/domain";

/** Parses input with a domain schema; throws ValidationError(first issue) otherwise. */
export function validate<S extends z.ZodType>(schema: S, input: unknown): z.output<S> {
  const result = schema.safeParse(input);
  if (result.success) return result.data;
  const issue = result.error.issues[0];
  throw new ValidationError(issue?.message ?? "Check your input", issue?.path.join("."));
}

export function requireText(value: string, message: string, max = 2000): string {
  const text = value.trim();
  if (!text) throw new ValidationError(message);
  if (text.length > max) throw new ValidationError(`Keep it under ${max} characters`);
  return text;
}
