// Nombre de la restricción UNIQUE incumplida, o null si el error es otro.
// Drizzle envuelve el error original de PostgreSQL en `cause`.
export function uniqueViolation(error: unknown): string | null {
  for (let current = error; current instanceof Error; current = current.cause) {
    if ("code" in current && current.code === "23505" && "constraint_name" in current) {
      return String(current.constraint_name);
    }
  }
  return null;
}
