import assert from "node:assert/strict";
import { test } from "node:test";
import { safePath } from "@/lib/auth/safe-path";
import { type CryptoInfo, cryptoRisk } from "@/lib/crypto";
import { codeIn, excerpt } from "@/lib/excerpt";
import { catalogUrl, parseFilters } from "@/lib/validation/catalog";
import { type GameInput, gameSchema, slugify } from "@/lib/validation/game";
import { optionalUrl, optionalXHandle } from "@/lib/validation/links";
import { profileSchema } from "@/lib/validation/profile";
import { reportSchema } from "@/lib/validation/report";
import { usernameSchema } from "@/lib/validation/auth";

const game: GameInput = {
  title: "Faro de Sal",
  summary: "Un plataformas con un faro que gira.",
  descriptionMd: "Salta solo sobre lo que ilumina el faro.",
  genre: ["platformer"],
  tags: [],
  platforms: ["web"],
  status: "BETA",
  engine: "godot",
  repoUrl: "https://codeberg.org/nora/faro",
  licenseCode: "MIT",
  licenseAssets: "",
  thumbnailUrl: `/uploads/${"a".repeat(32)}.webp`,
  galleryUrls: [],
  trailerUrl: "",
  creatorX: "@nora",
  demoUrl: "",
  downloadUrl: "",
  websiteUrl: "",
  socialLinks: {},
  vibeStack: [],
  vibeLogMd: "",
  seedPrompt: "",
  remixOfProposalId: "",
  crypto: "NONE",
  cryptoNetwork: "",
  cryptoToken: "",
  cryptoPurpose: "",
  cryptoRealValue: true,
  cryptoFlags: [],
  cryptoContractUrl: "",
  cryptoAuditUrl: "",
  seekingContributors: false,
  contributionRoles: [],
  issuesUrl: "",
  contributingUrl: "",
  localSetupMd: "",
};
const problems = (input: GameInput) => gameSchema.safeParse(input).error?.issues.map(({ path }) => path[0]) ?? [];

test("los enlaces solo admiten http y https sin credenciales", () => {
  for (const url of ["javascript:alert(1)", "data:text/html,x", "https://user:pass@example.org", "https://localhost"]) {
    assert.equal(optionalUrl.safeParse(url).success, false, url);
  }
  assert.equal(optionalUrl.parse(" https://example.org/a "), "https://example.org/a");
  assert.equal(optionalUrl.parse(""), null);
});

test("la cuenta de X se guarda sin arroba ni dirección", () => {
  for (const value of ["nora", "@nora", "https://x.com/nora", "twitter.com/nora?s=20"]) {
    assert.equal(optionalXHandle.parse(value), "nora", value);
  }
  assert.equal(optionalXHandle.safeParse("no vale").success, false);
});

test("un juego abierto necesita repositorio y uno cerrado, algo que abrir", () => {
  assert.deepEqual(problems(game), []);
  assert.ok(problems({ ...game, repoUrl: "" }).includes("repoUrl"));
  const closed: GameInput = { ...game, licenseCode: "PROPRIETARY", repoUrl: "" };
  assert.ok(problems(closed).length > 0);
  assert.deepEqual(problems({ ...closed, demoUrl: "https://example.org/jugar" }), []);
});

test("un juego no puede usar imágenes de fuera", () => {
  assert.ok(problems({ ...game, thumbnailUrl: "https://example.org/a.png" }).includes("thumbnailUrl"));
  assert.ok(problems({ ...game, thumbnailUrl: "/uploads/../../etc/passwd" }).includes("thumbnailUrl"));
});

test("un juego con crypto tiene que decir en qué red y para qué", () => {
  const withCrypto: GameInput = { ...game, crypto: "OPTIONAL" };
  assert.deepEqual(problems(withCrypto).sort(), ["cryptoNetwork", "cryptoPurpose"]);
  const complete: GameInput = { ...withCrypto, cryptoNetwork: "near", cryptoPurpose: "Compra de aspectos." };
  assert.deepEqual(problems(complete), []);
  assert.equal(gameSchema.parse({ ...complete, cryptoToken: "$NRG" }).cryptoToken, "NRG");
  assert.ok(problems({ ...complete, cryptoToken: "<b>" }).includes("cryptoToken"));
  assert.ok(problems({ ...complete, cryptoContractUrl: "javascript:alert(1)" }).includes("cryptoContractUrl"));
});

test("al decir que no usa crypto se borra lo que se hubiera escrito", () => {
  const saved = gameSchema.parse({ ...game, cryptoNetwork: "near", cryptoToken: "NRG", cryptoFlags: ["GAMBLING"] });
  assert.equal(saved.cryptoNetwork, null);
  assert.equal(saved.cryptoToken, null);
  assert.deepEqual(saved.cryptoFlags, []);
});

test("el riesgo crypto sale de los hechos declarados", () => {
  const url = "https://example.org/contrato";
  const safest: CryptoInfo = {
    crypto: "OPTIONAL",
    cryptoNetwork: "near",
    cryptoRealValue: true,
    cryptoFlags: [],
    cryptoContractUrl: url,
    cryptoAuditUrl: url,
  };
  assert.equal(cryptoRisk({ ...safest, crypto: "NONE" }), null);
  assert.equal(cryptoRisk(safest)?.level, "LOW");
  assert.equal(cryptoRisk({ ...safest, cryptoFlags: ["TRADABLE"] })?.level, "MEDIUM");
  assert.equal(cryptoRisk({ ...safest, crypto: "REQUIRED" })?.level, "MEDIUM");
  // Un solo hecho grave basta, y también que se junten varios menores.
  assert.equal(cryptoRisk({ ...safest, cryptoFlags: ["GAMBLING"] })?.level, "HIGH");
  const vague = cryptoRisk({ ...safest, cryptoFlags: ["TRADABLE"], cryptoContractUrl: null, cryptoAuditUrl: null });
  assert.equal(vague?.level, "HIGH");
  assert.deepEqual(vague?.reasons, ["TRADABLE", "NO_CONTRACT", "NO_AUDIT"]);
  // Sin dinero real no hay nada que perder.
  assert.equal(cryptoRisk({ ...safest, crypto: "REQUIRED", cryptoRealValue: false })?.level, "LOW");
});

test("el título se convierte en una dirección válida", () => {
  assert.equal(slugify("¡Último Vagón: Ñandú!"), "ultimo-vagon-nandu");
  assert.equal(slugify("★★★"), "game");
});

test("los nombres reservados no se pueden registrar", () => {
  assert.equal(usernameSchema.safeParse("Admin").success, false);
  assert.equal(usernameSchema.safeParse("nora_vidal").success, true);
});

test("después de entrar solo se vuelve a páginas de este sitio", () => {
  assert.equal(safePath("/games/faro?tab=reviews"), "/games/faro?tab=reviews");
  for (const path of ["https://malo.example", "//malo.example", "/\\malo.example", "javascript:alert(1)", null]) {
    assert.equal(safePath(path), "/", String(path));
  }
});

test("los filtros del catálogo sobreviven a una dirección mal escrita", () => {
  const filters = parseFilters({ genre: "puzzle", engine: "no-existe", page: "-3", sort: "x" });
  assert.equal(filters.genre, "puzzle");
  assert.equal(filters.engine, undefined);
  assert.equal(filters.page, 1);
  assert.equal(catalogUrl(filters), "/games?genre=puzzle");
});

test("un reporte por otro motivo necesita explicación", () => {
  assert.equal(reportSchema.safeParse({ reason: "OTHER", details: "  " }).success, false);
  assert.equal(reportSchema.safeParse({ reason: "OTHER", details: "Enlace roto" }).success, true);
  assert.equal(reportSchema.safeParse({ reason: "SPAM", details: "" }).success, true);
});

test("el perfil rechaza enlaces peligrosos", () => {
  const empty = {
    bio: "",
    xHandle: "",
    github: "",
    gitlab: "",
    codeberg: "",
    website: "",
    itch: "",
    bluesky: "",
    mastodon: "",
    youtube: "",
  };
  assert.equal(profileSchema.safeParse(empty).success, true);
  assert.equal(profileSchema.safeParse({ ...empty, website: "javascript:alert(1)" }).success, false);
});

test("los resúmenes quitan el formato y los prompts se copian limpios", () => {
  assert.equal(excerpt("## Hola\n\n- **Uno** y [dos](https://example.org)"), "Hola Uno y dos");
  assert.equal(codeIn("Usa esto:\n```text\nHaz un juego\n```\nY ya."), "Haz un juego");
});
