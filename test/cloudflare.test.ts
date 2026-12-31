import assert from "node:assert/strict";
import { test } from "node:test";
import { isCacheable, toContainer } from "../cloudflare/src/forward";

const ask = (url: string, init?: RequestInit) => new Request(url, init);

test("la IP que cuenta es la que da Cloudflare, no la que diga el visitante", () => {
  const request = ask("https://slopendium.example.org/login", {
    headers: { "X-Forwarded-For": "1.2.3.4", "CF-Connecting-IP": "203.0.113.9" },
  });
  assert.equal(toContainer(request).headers.get("X-Forwarded-For"), "203.0.113.9");
});

test("la web recibe el dominio y el protocolo originales", () => {
  const forwarded = toContainer(ask("https://slopendium.example.org/games?q=faro"));
  assert.equal(forwarded.url, "http://container/games?q=faro");
  assert.equal(forwarded.headers.get("X-Forwarded-Host"), "slopendium.example.org");
  assert.equal(forwarded.headers.get("X-Forwarded-Proto"), "https");
});

test("solo se guardan en caché los archivos que nunca cambian", () => {
  assert.equal(isCacheable(ask("https://a.example/uploads/x.webp")), true);
  assert.equal(isCacheable(ask("https://a.example/_next/static/x.js")), true);
  assert.equal(isCacheable(ask("https://a.example/games")), false);
  assert.equal(isCacheable(ask("https://a.example/uploads/x.webp", { method: "POST" })), false);
});
