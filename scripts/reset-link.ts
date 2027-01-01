import { eq, or, sql } from "drizzle-orm";
import { passwordResets, users } from "../src/db/schema";
import { hashToken, newToken, RESET_HOURS, resetExpiry, resetUrl } from "../src/lib/auth/tokens";
import { openDatabase, run } from "./client";

// For administrators who have forgotten their own password: they can't get into the panel.
run(async () => {
  const name = process.argv[2]?.toLowerCase();
  if (!name) throw new Error("Give the username or email: npm run reset-link -- username");
  const appUrl = (process.env.APP_URL || "http://localhost:3000").replace(/\/+$/, "");

  const { db, close } = openDatabase();
  try {
    const [user] = await db
      .select({ id: users.id, username: users.username })
      .from(users)
      .where(or(sql`lower(${users.username}) = ${name}`, sql`lower(${users.email}) = ${name}`));
    if (!user) throw new Error(`The user "${name}" doesn't exist.`);
    const token = newToken();
    await db.delete(passwordResets).where(eq(passwordResets.userId, user.id));
    await db.insert(passwordResets).values({ tokenHash: hashToken(token), userId: user.id, expiresAt: resetExpiry() });
    console.log(`Link for ${user.username} to choose a new password. It works once, for ${RESET_HOURS} hours:`);
    console.log(resetUrl(appUrl, token));
  } finally {
    await close();
  }
});
