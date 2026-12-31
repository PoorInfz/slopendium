import { z } from "zod";
import { getCurrentUser } from "@/lib/auth/session";
import { getEnv } from "@/lib/env";
import { format } from "@/lib/format";
import { type ErrorKey, getDictionary } from "@/lib/i18n";
import { ImageError, processImage } from "@/lib/images";
import { rateLimit } from "@/lib/rate-limit";
import { MAX_IMAGE_BYTES, UPLOAD_KINDS } from "@/lib/validation/upload";
import { storeUpload } from "@/server/uploads";

const fieldsSchema = z.object({
  file: z.instanceof(File),
  kind: z.enum(UPLOAD_KINDS),
  fit: z.enum(["cover", "contain"]).default("cover"),
});

const failure = async (status: number, key: ErrorKey, values: Record<string, string | number> = {}) =>
  Response.json({ error: format((await getDictionary()).errors[key], values) }, { status });

export async function POST(request: Request) {
  // Los Route Handlers no traen la protección CSRF de las Server Actions.
  if (request.headers.get("origin") !== new URL(getEnv().APP_URL).origin) return failure(403, "forbidden");

  const user = await getCurrentUser();
  if (!user) return failure(401, "sessionExpired");

  // Se comprueba antes de leer el cuerpo. El margen cubre los campos del formulario.
  const length = Number(request.headers.get("content-length"));
  if (!length || length > MAX_IMAGE_BYTES + 10_000) return failure(413, "imageSize");

  const limit = await rateLimit(`upload:${user.id}`, 60, 60);
  if (!limit.allowed) return failure(429, "rateLimited", { minutes: limit.retryAfterMinutes });

  const parsed = fieldsSchema.safeParse(Object.fromEntries(await request.formData()));
  if (!parsed.success) return failure(400, "imageBroken");
  const { file, kind, fit } = parsed.data;
  if (file.size > MAX_IMAGE_BYTES) return failure(413, "imageSize");

  try {
    return Response.json({ url: await storeUpload(user.id, await processImage(file, { kind, fit })) });
  } catch (error) {
    if (error instanceof ImageError) return failure(422, error.key);
    throw error;
  }
}
