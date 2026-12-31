export const MAX_IMAGE_BYTES = 5 * 1024 * 1024;

export const IMAGE_TYPES: { format: string; mime: string; extensions: string[] }[] = [
  { format: "png", mime: "image/png", extensions: ["png"] },
  { format: "jpeg", mime: "image/jpeg", extensions: ["jpg", "jpeg"] },
  { format: "webp", mime: "image/webp", extensions: ["webp"] },
];

export const UPLOAD_KINDS = ["thumbnail", "gallery"] as const;
export type UploadKind = (typeof UPLOAD_KINDS)[number];
