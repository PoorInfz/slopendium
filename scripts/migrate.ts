import { sql } from "drizzle-orm";
import { migrate } from "drizzle-orm/postgres-js/migrator";
import { openDatabase, run } from "./client";

run(async () => {
  const { db, close } = openDatabase();
  try {
    // Si arrancan varias copias a la vez, migra una y las demás esperan. El bloqueo
    // se libera al cerrar la conexión.
    await db.execute(sql`select pg_advisory_lock(hashtext('slopendium:migrations'))`);
    await migrate(db, { migrationsFolder: "drizzle" });
    console.log("Migraciones aplicadas.");
  } finally {
    await close();
  }
});
