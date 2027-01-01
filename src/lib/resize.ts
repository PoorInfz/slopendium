import type { Sharp } from "sharp";
import type { UploadKind } from "./validation/upload";

// The sizes each image is saved at. The cover is always 16:9.
export const toWebp = (image: Sharp, kind: UploadKind, fit: "cover" | "contain" = "cover"): Promise<Buffer> => {
  const upright = image.rotate();
  const resized =
    kind === "thumbnail"
      ? upright.resize(1280, 720, { fit, position: "attention", background: "#1c1b20" })
      : upright.resize(1600, 1600, { fit: "inside", withoutEnlargement: true });
  return resized.webp({ quality: 84 }).toBuffer();
};
