// Waiting page while the container starts. It lives here, and not in messages/, because
// it's needed exactly when the site isn't there.
const TEXTS = {
  en: ["We'll be right back", "The console is powering up. Reload in a minute."],
  es: ["Volvemos enseguida", "La consola se está encendiendo. Recarga en un minuto."],
  pt: ["Já voltamos", "O console está ligando. Recarregue em um minuto."],
  fr: ["On revient tout de suite", "La console s'allume. Recharge la page dans une minute."],
  de: ["Gleich zurück", "Die Konsole fährt hoch. Lade in einer Minute neu."],
};

export function unavailable(request: Request): Response {
  const chosen = request.headers.get("Cookie")?.match(/(?:^|;\s*)sl_lang=(\w+)/)?.[1] ?? "en";
  const locale = Object.hasOwn(TEXTS, chosen) ? (chosen as keyof typeof TEXTS) : "en";
  const [title, body] = TEXTS[locale];
  return new Response(
    `<!doctype html><html lang="${locale}"><meta charset="utf-8"><meta name="viewport" content="width=device-width"><title>${title}</title>
<body style="font:1.1rem system-ui;background:#121114;color:#f5f3ee;display:grid;place-content:center;min-height:90vh;text-align:center"><h1>${title}</h1><p>${body}</p></body></html>`,
    {
      status: 503,
      headers: { "Content-Type": "text/html; charset=utf-8", "Retry-After": "30", "Cache-Control": "no-store" },
    },
  );
}
