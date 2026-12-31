import "server-only";
import sharp from "sharp";
import type { ErrorKey } from "./i18n";
import { IMAGE_TYPES, type UploadKind } from "./validation/upload";

export class ImageError extends Error {
  constructor(readonly key: ErrorKey) {
    super(key);
  }
}

type Options = { kind: UploadKind; fit: "cover" | "contain" };

// El tipo se decide por el contenido del archivo. La extensión y el tipo que
// declara el navegador tienen que coincidir con él. Al volver a codificar la
// imagen se descartan los metadatos (incluida la ubicación GPS) y cualquier dato
// oculto en el archivo.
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
    const upright = image.rotate();
    const resized =
      kind === "thumbnail"
        ? upright.resize(1280, 720, { fit, position: "attention", background: "#1c1b20" })
        : upright.resize(1600, 1600, { fit: "inside", withoutEnlargement: true });
    return await resized.webp({ quality: 84 }).toBuffer();
  } catch {
    throw new ImageError("imageBroken");
  }
}
