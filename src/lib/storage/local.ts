import "server-only";
import { mkdir, readFile, rm, writeFile } from "node:fs/promises";
import path from "node:path";
import { getEnv } from "@/lib/env";
import type { Storage } from ".";

const isMissing = (error: unknown) => error instanceof Error && "code" in error && error.code === "ENOENT";

export function localStorage(): Storage {
  const directory = path.resolve(/* turbopackIgnore: true */ getEnv().UPLOADS_DIR);
  const locate = (name: string) => path.join(directory, name);
  return {
    async put(name, data) {
      await mkdir(directory, { recursive: true });
      await writeFile(locate(name), data, { flag: "wx" });
    },
    async get(name) {
      try {
        return await readFile(locate(name));
      } catch (error) {
        if (isMissing(error)) return null;
        throw error;
      }
    },
    remove: (name) => rm(locate(name), { force: true }),
  };
}
