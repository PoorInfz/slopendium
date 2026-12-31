import { FILE_NAME, getStorage } from "@/lib/storage";

export async function GET(_request: Request, context: RouteContext<"/uploads/[file]">) {
  const { file } = await context.params;
  const data = FILE_NAME.test(file) ? await getStorage().get(file) : null;
  if (!data) return new Response(null, { status: 404 });
  return new Response(new Uint8Array(data), {
    headers: {
      "Content-Type": "image/webp",
      "Content-Length": String(data.length),
      // El nombre es aleatorio y el contenido no cambia nunca.
      "Cache-Control": "public, max-age=31536000, immutable",
      "X-Content-Type-Options": "nosniff",
      "Content-Security-Policy": "default-src 'none'; sandbox",
    },
  });
}
