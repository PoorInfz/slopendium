import { z } from "zod";
import { type FieldErrors, key } from "./form";

export const USERNAME_PATTERN = /^[a-z0-9][a-z0-9_-]{2,23}$/i;

// Paths and names that could cause confusion or impersonation.
export const RESERVED_USERNAMES: ReadonlySet<string> = new Set([
  "admin",
  "administrator",
  "administrador",
  "moderator",
  "moderador",
  "root",
  "system",
  "sistema",
  "support",
  "soporte",
  "staff",
  "api",
  "login",
  "register",
  "settings",
  "games",
  "submit",
  "ai-lab",
  "null",
  "undefined",
]);

export const emailSchema = z
  .string()
  .trim()
  .min(1, key("required"))
  .max(254, key("tooLong"))
  .toLowerCase()
  .pipe(z.email(key("email")));

export const usernameSchema = z
  .string()
  .trim()
  .min(1, key("required"))
  .regex(USERNAME_PATTERN, key("usernameFormat"))
  .refine((value) => !RESERVED_USERNAMES.has(value.toLowerCase()), key("usernameReserved"));

const newPasswordSchema = z.string().min(10, key("passwordShort")).max(128, key("passwordLong"));
const currentPasswordSchema = z.string().min(1, key("required")).max(128, key("passwordLong"));

export const registerSchema = z.object({
  username: usernameSchema,
  email: emailSchema,
  password: newPasswordSchema,
});

export const loginSchema = z.object({
  identifier: z.string().trim().min(1, key("required")).max(254, key("tooLong")).toLowerCase(),
  password: currentPasswordSchema,
});

export const resetSchema = z.object({ token: z.string().min(1).max(100), password: newPasswordSchema });

// The current password is missing for accounts that only sign in with a provider. The
// actions check whether the account has one.
export const passwordSchema = z.object({ current: currentPasswordSchema.optional(), password: newPasswordSchema });

export const deleteAccountSchema = z.object({
  confirmation: z.string().trim().min(1, key("required")).max(254, key("tooLong")),
  "confirmation-password": currentPasswordSchema.optional(),
});

export type FormState = {
  fieldErrors?: FieldErrors;
  // General message, already translated.
  message?: string;
  // What was typed is sent back, except the password, so the form isn't cleared.
  values?: Record<string, string>;
};
