import "server-only";
import { drizzle } from "drizzle-orm/postgres-js";
import postgres from "postgres";
import { getEnv } from "@/lib/env";
import * as schema from "./schema";

function connect() {
  return drizzle(postgres(getEnv().DATABASE_URL, { max: 10 }), { schema });
}

type Database = ReturnType<typeof connect>;

// En desarrollo el módulo se recarga con cada cambio: reutilizar la conexión
// desde globalThis evita agotar las de PostgreSQL.
const store = globalThis as typeof globalThis & { slopendiumDb?: Database };

export function getDb(): Database {
  store.slopendiumDb ??= connect();
  return store.slopendiumDb;
}
