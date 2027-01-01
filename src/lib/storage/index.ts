import "server-only";
import { getEnv } from "@/lib/env";
import { localStorage } from "./local";
import { s3Storage } from "./s3";

export type Storage = {
  put: (name: string, data: Buffer) => Promise<void>;
  get: (name: string) => Promise<Buffer | null>;
  remove: (name: string) => Promise<void>;
};

let storage: Storage | undefined;

export function getStorage(): Storage {
  storage ??= getEnv().STORAGE_DRIVER === "s3" ? s3Storage() : localStorage();
  return storage;
}

// The server generates the names. Checking them on read too prevents leaving the folder
// with paths such as ../../etc/passwd.
export const FILE_NAME = /^[a-f0-9]{32}\.webp$/;
export const fileUrl = (name: string) => `/uploads/${name}`;
export const fileName = (url: string) => url.replace(/^\/uploads\//, "");
