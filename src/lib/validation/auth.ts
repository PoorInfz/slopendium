import { z } from "zod";
import { type FieldErrors, key } from "./form";

export const USERNAME_PATTERN = /^[a-z0-9][a-z0-9_-]{2,23}$/i;

// Rutas y nombres que darían pie a confusión o suplantación.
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

export const registerSchema = z.object({
  username: usernameSchema,
  email: emailSchema,
  password: z.string().min(10, key("passwordShort")).max(128, key("passwordLong")),
});

export const loginSchema = z.object({
  identifier: z.string().trim().min(1, key("required")).max(254, key("tooLong")).toLowerCase(),
  password: z.string().min(1, key("required")).max(128, key("passwordLong")),
});

export type FormState = {
  fieldErrors?: FieldErrors;
  // Mensaje general ya traducido.
  message?: string;
  // Se devuelve lo escrito, salvo la contraseña, para no vaciar el formulario.
  values?: Record<string, string>;
};
