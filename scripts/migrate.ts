import { sql } from "drizzle-orm";
import { migrate } from "drizzle-orm/postgres-js/migrator";
import { openDatabase, run } from "./client";

run(async () => {
  const { db, close } = openDatabase();
  try {
    // If several copies start at once, one migrates and the rest wait. The lock is released
    // when the connection closes.
    await db.execute(sql`select pg_advisory_lock(hashtext('slopendium:migrations'))`);
    await migrate(db, { migrationsFolder: "drizzle" });
    console.log("Migrations applied.");
  } finally {
    await close();
  }
});
