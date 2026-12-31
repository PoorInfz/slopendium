import { randomBytes } from "node:crypto";
import { mkdir, readFile, rm, writeFile } from "node:fs/promises";
import path from "node:path";
import { eq, or, sql } from "drizzle-orm";
import sharp from "sharp";
import { games, uploads, users } from "../src/db/schema";
import { toWebp } from "../src/lib/resize";
import { gameSchema, slugify } from "../src/lib/validation/game";
import { openDatabase, run } from "./client";

// Publica un juego preparado en una carpeta: game.json, con los mismos campos que
// el formulario, y las imágenes que nombra en thumbnail y gallery.
run(async () => {
  const [folder, name] = process.argv.slice(2);
  if (!folder) throw new Error("Indica la carpeta: npm run import-game -- carpeta [usuario]");
  if (process.env.STORAGE_DRIVER === "s3") throw new Error("Solo funciona con STORAGE_DRIVER=local.");
  const directory = path.resolve(process.env.UPLOADS_DIR || "./uploads");

  const { db, close } = openDatabase();
  const written: string[] = [];
  try {
    // Sin usuario, a nombre de quien administra, si solo hay una persona.
    const lower = name?.toLowerCase();
    const authors = await db
      .select({ id: users.id, username: users.username, xHandle: users.xHandle })
      .from(users)
      .where(
        lower
          ? or(sql`lower(${users.username}) = ${lower}`, sql`lower(${users.email}) = ${lower}`)
          : eq(users.role, "ADMIN"),
      );
    const [author] = authors;
    if (!author)
      throw new Error(name ? `No existe el usuario "${name}".` : "Nadie administra la web. Di a nombre de quién.");
    if (authors.length > 1) throw new Error("Administra más de una persona. Di a nombre de quién.");

    const { thumbnail, gallery = [], ...fields } = JSON.parse(await readFile(path.join(folder, "game.json"), "utf8"));
    const save = async (file: string, kind: "thumbnail" | "gallery") => {
      const data = await toWebp(sharp(path.join(folder, path.basename(file))), kind);
      const target = `${randomBytes(16).toString("hex")}.webp`;
      await mkdir(directory, { recursive: true });
      await writeFile(path.join(directory, target), data, { flag: "wx" });
      written.push(target);
      return `/uploads/${target}`;
    };
    const slug = slugify(String(fields.title));
    const [taken] = await db.select({ id: games.id }).from(games).where(eq(games.slug, slug));
    if (taken) throw new Error(`Ya hay un juego en /games/${slug}. No he cambiado nada.`);

    const thumbnailUrl = await save(thumbnail, "thumbnail");
    const galleryUrls: string[] = [];
    for (const file of gallery) galleryUrls.push(await save(file, "gallery"));
    const data = gameSchema.parse({ creatorX: author.xHandle ?? "", ...fields, thumbnailUrl, galleryUrls });

    await db.transaction(async (tx) => {
      const moderationStatus = process.env.MODERATION_MODE === "manual" ? "PENDING" : "PUBLISHED";
      const [game] = await tx
        .insert(games)
        .values({ ...data, slug, authorId: author.id, moderationStatus })
        .returning({ id: games.id });
      if (!game) throw new Error("La inserción no devolvió ningún juego");
      await tx
        .insert(uploads)
        .values([thumbnailUrl, ...galleryUrls].map((url) => ({ url, userId: author.id, gameId: game.id })));
    });
    const appUrl = (process.env.APP_URL || "http://localhost:3000").replace(/\/+$/, "");
    console.log(`Publicado a nombre de ${author.username}: ${appUrl}/games/${slug}`);
  } catch (error) {
    await Promise.all(written.map((file) => rm(path.join(directory, file), { force: true })));
    throw error;
  } finally {
    await close();
  }
});
