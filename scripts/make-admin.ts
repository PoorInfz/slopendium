import { sql } from "drizzle-orm";
import { users } from "../src/db/schema";
import { openDatabase, run } from "./client";

run(async () => {
  const username = process.argv[2];
  if (!username) throw new Error("Name the user: npm run make-admin -- username");

  const { db, close } = openDatabase();
  try {
    const updated = await db
      .update(users)
      .set({ role: "ADMIN" })
      .where(sql`lower(${users.username}) = ${username.toLowerCase()}`)
      .returning({ username: users.username });
    if (!updated[0]) throw new Error(`The user "${username}" doesn't exist.`);
    console.log(`${updated[0].username} is now an administrator.`);
  } finally {
    await close();
  }
});
