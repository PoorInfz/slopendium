import { sql } from "drizzle-orm";
import { users } from "../src/db/schema";
import { openDatabase, run } from "./client";

run(async () => {
  const username = process.argv[2];
  if (!username) throw new Error("Indica el usuario: npm run make-admin -- nombre");

  const { db, close } = openDatabase();
  try {
    const updated = await db
      .update(users)
      .set({ role: "ADMIN" })
      .where(sql`lower(${users.username}) = ${username.toLowerCase()}`)
      .returning({ username: users.username });
    if (!updated[0]) throw new Error(`No existe el usuario "${username}".`);
    console.log(`${updated[0].username} ya es administrador.`);
  } finally {
    await close();
  }
});
