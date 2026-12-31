import { eq, or, sql } from "drizzle-orm";
import { passwordResets, users } from "../src/db/schema";
import { hashToken, newToken, RESET_HOURS, resetExpiry, resetUrl } from "../src/lib/auth/tokens";
import { openDatabase, run } from "./client";

// Para quien administra y ha olvidado su propia contraseña: no puede entrar en el panel.
run(async () => {
  const name = process.argv[2]?.toLowerCase();
  if (!name) throw new Error("Indica el usuario o el correo: npm run reset-link -- nombre");
  const appUrl = (process.env.APP_URL || "http://localhost:3000").replace(/\/+$/, "");

  const { db, close } = openDatabase();
  try {
    const [user] = await db
      .select({ id: users.id, username: users.username })
      .from(users)
      .where(or(sql`lower(${users.username}) = ${name}`, sql`lower(${users.email}) = ${name}`));
    if (!user) throw new Error(`No existe el usuario "${name}".`);
    const token = newToken();
    await db.delete(passwordResets).where(eq(passwordResets.userId, user.id));
    await db.insert(passwordResets).values({ tokenHash: hashToken(token), userId: user.id, expiresAt: resetExpiry() });
    console.log(`Enlace para que ${user.username} elija otra contraseña. Sirve una vez, durante ${RESET_HOURS} horas:`);
    console.log(resetUrl(appUrl, token));
  } finally {
    await close();
  }
});
