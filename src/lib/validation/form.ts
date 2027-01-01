import type { z } from "zod";
import type { ErrorKey } from "@/lib/i18n";

// The schemas' messages are keys of messages/*.errors.
export const key = (name: ErrorKey) => name;

export type FieldErrors = Record<string, ErrorKey>;

export function toFieldErrors(error: z.ZodError): FieldErrors {
  const errors: FieldErrors = {};
  for (const issue of error.issues) {
    const isOwnMessage = /^[a-zA-Z]+$/.test(issue.message);
    errors[String(issue.path[0])] ??= isOwnMessage ? (issue.message as ErrorKey) : "invalid";
  }
  return errors;
}

// Response of the actions that save a whole form.
export type SaveResult = { fieldErrors?: FieldErrors; message?: string };
