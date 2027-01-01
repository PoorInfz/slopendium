import "dotenv/config";
import { drizzle } from "drizzle-orm/postgres-js";
import postgres from "postgres";
import * as schema from "../src/db/schema";

export function openDatabase() {
  const url = process.env.DATABASE_URL;
  if (!url) throw new Error("DATABASE_URL is missing. Copy .env.example to .env.");
  const client = postgres(url, { max: 1, onnotice: () => undefined });
  return { db: drizzle(client, { schema }), close: () => client.end() };
}

export function run(task: () => Promise<void>) {
  task().catch((error: unknown) => {
    console.error(error);
    process.exitCode = 1;
  });
}
