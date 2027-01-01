import { randomBytes } from "node:crypto";
import { mkdir, readFile, rm, writeFile } from "node:fs/promises";
import path from "node:path";
import { eq, or, sql } from "drizzle-orm";
import sharp from "sharp";
import { games, uploads, users } from "../src/db/schema";
import { toWebp } from "../src/lib/resize";
import { gameSchema, slugify } from "../src/lib/validation/game";
import { openDatabase, run } from "./client";

// Publishes a game prepared in a folder: game.json, with the same fields as the form, and
// the images it names in thumbnail and gallery.
run(async () => {
  const [folder, name] = process.argv.slice(2);
  if (!folder) throw new Error("Name the folder: npm run import-game -- folder [username]");
  if (process.env.STORAGE_DRIVER === "s3") throw new Error("It only works with STORAGE_DRIVER=local.");
  const directory = path.resolve(process.env.UPLOADS_DIR || "./uploads");

  const { db, close } = openDatabase();
  const written: string[] = [];
  try {
    // Without a username, it goes under the administrator's name, if there's only one.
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
      throw new Error(
        name ? `The user "${name}" doesn't exist.` : "The site has no administrator. Say whose name it goes under.",
      );
    if (authors.length > 1) throw new Error("There's more than one administrator. Say whose name it goes under.");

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
    if (taken) throw new Error(`There's already a game at /games/${slug}. Nothing was changed.`);

    const thumbnailUrl = await save(thumbnail, "thumbnail");
    const galleryUrls: string[] = [];
    for (const file of gallery) galleryUrls.push(await save(file, "gallery"));
    const data = gameSchema.parse({
      creatorX: author.xHandle ?? "",
      steamUrl: "",
      ...fields,
      thumbnailUrl,
      galleryUrls,
    });

    await db.transaction(async (tx) => {
      const moderationStatus = process.env.MODERATION_MODE === "manual" ? "PENDING" : "PUBLISHED";
      const [game] = await tx
        .insert(games)
        .values({ ...data, slug, authorId: author.id, moderationStatus })
        .returning({ id: games.id });
      if (!game) throw new Error("The insert didn't return a game");
      await tx
        .insert(uploads)
        .values([thumbnailUrl, ...galleryUrls].map((url) => ({ url, userId: author.id, gameId: game.id })));
    });
    const appUrl = (process.env.APP_URL || "http://localhost:3000").replace(/\/+$/, "");
    console.log(`Published under ${author.username}: ${appUrl}/games/${slug}`);
  } catch (error) {
    await Promise.all(written.map((file) => rm(path.join(directory, file), { force: true })));
    throw error;
  } finally {
    await close();
  }
});
