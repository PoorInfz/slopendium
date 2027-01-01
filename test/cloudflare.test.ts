import assert from "node:assert/strict";
import { test } from "node:test";
import { isCacheable, toContainer } from "../cloudflare/src/forward";

const ask = (url: string, init?: RequestInit) => new Request(url, init);

test("the IP that counts is the one Cloudflare gives, not the one the visitor claims", () => {
  const request = ask("https://slopendium.example.org/login", {
    headers: { "X-Forwarded-For": "1.2.3.4", "CF-Connecting-IP": "203.0.113.9" },
  });
  assert.equal(toContainer(request).headers.get("X-Forwarded-For"), "203.0.113.9");
});

test("the site receives the original domain and protocol", () => {
  const forwarded = toContainer(ask("https://slopendium.example.org/games?q=lighthouse"));
  assert.equal(forwarded.url, "http://container/games?q=lighthouse");
  assert.equal(forwarded.headers.get("X-Forwarded-Host"), "slopendium.example.org");
  assert.equal(forwarded.headers.get("X-Forwarded-Proto"), "https");
});

test("only files that never change are cached", () => {
  assert.equal(isCacheable(ask("https://a.example/uploads/x.webp")), true);
  assert.equal(isCacheable(ask("https://a.example/_next/static/x.js")), true);
  assert.equal(isCacheable(ask("https://a.example/games")), false);
  assert.equal(isCacheable(ask("https://a.example/uploads/x.webp", { method: "POST" })), false);
});
