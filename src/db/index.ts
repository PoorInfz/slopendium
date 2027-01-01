import "server-only";
import { drizzle } from "drizzle-orm/postgres-js";
import postgres from "postgres";
import { getEnv } from "@/lib/env";
import * as schema from "./schema";

function connect() {
  return drizzle(postgres(getEnv().DATABASE_URL, { max: 10 }), { schema });
}

type Database = ReturnType<typeof connect>;

// In development the module reloads on every change: reusing the connection from globalThis
// avoids running out of PostgreSQL connections.
const store = globalThis as typeof globalThis & { slopendiumDb?: Database };

export function getDb(): Database {
  store.slopendiumDb ??= connect();
  return store.slopendiumDb;
}
