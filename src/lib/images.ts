import "server-only";
import sharp from "sharp";
import type { ErrorKey } from "./i18n";
import { toWebp } from "./resize";
import { IMAGE_TYPES, type UploadKind } from "./validation/upload";

export class ImageError extends Error {
  constructor(readonly key: ErrorKey) {
    super(key);
  }
}

type Options = { kind: UploadKind; fit: "cover" | "contain" };

// The type is decided by the file's content. The extension and the type declared by the
// browser have to match it. Re-encoding the image drops its metadata (including GPS
// location) and any data hidden in the file.
export async function processImage(file: File, { kind, fit }: Options): Promise<Buffer> {
  const input = Buffer.from(await file.arrayBuffer());
  const image = sharp(input, { limitInputPixels: 40_000_000, failOn: "error" });

  let format: string | undefined;
  try {
    format = (await image.metadata()).format;
  } catch {
    throw new ImageError("imageType");
  }
  const type = IMAGE_TYPES.find((candidate) => candidate.format === format);
  const extension = file.name.split(".").at(-1)?.toLowerCase() ?? "";
  if (!type || type.mime !== file.type || !type.extensions.includes(extension)) throw new ImageError("imageType");

  try {
    return await toWebp(image, kind, fit);
  } catch {
    throw new ImageError("imageBroken");
  }
}
