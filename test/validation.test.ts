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
  title: "Salt Lighthouse",
  summary: "A platformer with a turning lighthouse.",
  descriptionMd: "Only jump on what the lighthouse lights up.",
  genre: ["platformer"],
  tags: [],
  platforms: ["web"],
  status: "BETA",
  engine: "godot",
  repoUrl: "https://codeberg.org/nora/lighthouse",
  licenseCode: "MIT",
  licenseAssets: "",
  thumbnailUrl: `/uploads/${"a".repeat(32)}.webp`,
  galleryUrls: [],
  trailerUrl: "",
  creatorX: "@nora",
  demoUrl: "",
  steamUrl: "",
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

test("links only accept http and https without credentials", () => {
  for (const url of ["javascript:alert(1)", "data:text/html,x", "https://user:pass@example.org", "https://localhost"]) {
    assert.equal(optionalUrl.safeParse(url).success, false, url);
  }
  assert.equal(optionalUrl.parse(" https://example.org/a "), "https://example.org/a");
  assert.equal(optionalUrl.parse(""), null);
});

test("the X account is saved without the @ or the address", () => {
  for (const value of ["nora", "@nora", "https://x.com/nora", "twitter.com/nora?s=20"]) {
    assert.equal(optionalXHandle.parse(value), "nora", value);
  }
  assert.equal(optionalXHandle.safeParse("not valid").success, false);
});

test("an open game needs a repository and a closed one, something to open", () => {
  assert.deepEqual(problems(game), []);
  assert.ok(problems({ ...game, repoUrl: "" }).includes("repoUrl"));
  const closed: GameInput = { ...game, licenseCode: "PROPRIETARY", repoUrl: "" };
  assert.ok(problems(closed).length > 0);
  assert.deepEqual(problems({ ...closed, demoUrl: "https://example.org/play" }), []);
});

test("a game can't use images from elsewhere", () => {
  assert.ok(problems({ ...game, thumbnailUrl: "https://example.org/a.png" }).includes("thumbnailUrl"));
  assert.ok(problems({ ...game, thumbnailUrl: "/uploads/../../etc/passwd" }).includes("thumbnailUrl"));
});

test("a Roblox game is saved with its clean address, and has to have one", () => {
  const roblox: GameInput = { ...game, engine: "roblox", platforms: ["roblox"] };
  const clean = "https://www.roblox.com/games/920587237";
  for (const address of [
    clean,
    "https://www.roblox.com/games/920587237/Adopt-Me?privateServerLinkCode=123",
    "https://roblox.com/es/games/920587237/Adopt-Me",
    "https://web.roblox.com/games/start?placeId=920587237",
  ]) {
    assert.equal(gameSchema.parse({ ...roblox, demoUrl: address }).demoUrl, clean, address);
  }
  for (const address of [
    "",
    "https://www.roblox.com/share?code=abc&type=ExperienceDetails",
    "https://notroblox.com/games/920587237",
    "https://www.roblox.com/games/abc",
  ]) {
    assert.deepEqual(problems({ ...roblox, demoUrl: address }), ["demoUrl"], address);
  }
  // Games made with other engines keep the address as it was written.
  assert.equal(
    gameSchema.parse({ ...game, demoUrl: "https://example.org/play?x=1" }).demoUrl,
    "https://example.org/play?x=1",
  );
});

test("a Steam game is saved with its clean address, and gets Steam as a platform", () => {
  const clean = "https://store.steampowered.com/app/413150";
  for (const address of [
    clean,
    "https://store.steampowered.com/app/413150/Some_Game/?utm_source=x&l=spanish",
    "https://store.steampowered.com/agecheck/app/413150/",
    "https://steamcommunity.com/app/413150/discussions/",
    "https://s.team/a/413150",
  ]) {
    const saved = gameSchema.parse({ ...game, platforms: ["windows"], steamUrl: address });
    assert.equal(saved.steamUrl, clean, address);
    assert.deepEqual(saved.platforms, ["windows", "steam"]);
  }
  for (const address of [
    "https://store.steampowered.com/developer/someone",
    "https://store.steampowered.com.example.org/app/413150",
    "https://example.org/app/413150",
    "https://store.steampowered.com/app/abc",
  ]) {
    assert.deepEqual(problems({ ...game, steamUrl: address }), ["steamUrl"], address);
  }
  // Without the link, the platform goes too.
  assert.deepEqual(gameSchema.parse({ ...game, platforms: ["linux", "steam"] }).platforms, ["linux"]);
  assert.deepEqual(problems({ ...game, platforms: ["steam"] }), ["platforms"]);
  // A Steam page is a way to play a closed-source game.
  const closed: GameInput = {
    ...game,
    licenseCode: "PROPRIETARY",
    repoUrl: "",
    demoUrl: "",
    downloadUrl: "",
    websiteUrl: "",
  };
  assert.deepEqual(problems(closed), ["demoUrl"]);
  assert.deepEqual(problems({ ...closed, steamUrl: clean }), []);
});

test("a game with crypto has to say which network and what for", () => {
  const withCrypto: GameInput = { ...game, crypto: "OPTIONAL" };
  assert.deepEqual(problems(withCrypto).sort(), ["cryptoNetwork", "cryptoPurpose"]);
  const complete: GameInput = { ...withCrypto, cryptoNetwork: "near", cryptoPurpose: "Buying skins." };
  assert.deepEqual(problems(complete), []);
  assert.equal(gameSchema.parse({ ...complete, cryptoToken: "$NRG" }).cryptoToken, "NRG");
  assert.ok(problems({ ...complete, cryptoToken: "<b>" }).includes("cryptoToken"));
  assert.ok(problems({ ...complete, cryptoContractUrl: "javascript:alert(1)" }).includes("cryptoContractUrl"));
});

test("saying it doesn't use crypto clears whatever had been written", () => {
  const saved = gameSchema.parse({ ...game, cryptoNetwork: "near", cryptoToken: "NRG", cryptoFlags: ["GAMBLING"] });
  assert.equal(saved.cryptoNetwork, null);
  assert.equal(saved.cryptoToken, null);
  assert.deepEqual(saved.cryptoFlags, []);
});

test("the crypto risk comes from the declared facts", () => {
  const url = "https://example.org/contract";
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
  // A single serious fact is enough, and so are several minor ones together.
  assert.equal(cryptoRisk({ ...safest, cryptoFlags: ["GAMBLING"] })?.level, "HIGH");
  const vague = cryptoRisk({ ...safest, cryptoFlags: ["TRADABLE"], cryptoContractUrl: null, cryptoAuditUrl: null });
  assert.equal(vague?.level, "HIGH");
  assert.deepEqual(vague?.reasons, ["TRADABLE", "NO_CONTRACT", "NO_AUDIT"]);
  // Without real money there's nothing to lose.
  assert.equal(cryptoRisk({ ...safest, crypto: "REQUIRED", cryptoRealValue: false })?.level, "LOW");
});

test("the title becomes a valid address", () => {
  assert.equal(slugify("¡Último Vagón: Ñandú!"), "ultimo-vagon-nandu");
  assert.equal(slugify("★★★"), "game");
});

test("reserved names can't be registered", () => {
  assert.equal(usernameSchema.safeParse("Admin").success, false);
  assert.equal(usernameSchema.safeParse("nora_vidal").success, true);
});

test("after signing in you only return to pages on this site", () => {
  assert.equal(safePath("/games/lighthouse?tab=reviews"), "/games/lighthouse?tab=reviews");
  for (const path of ["https://bad.example", "//bad.example", "/\\bad.example", "javascript:alert(1)", null]) {
    assert.equal(safePath(path), "/", String(path));
  }
});

test("catalogue filters survive a badly written address", () => {
  const filters = parseFilters({ genre: "puzzle", engine: "does-not-exist", page: "-3", sort: "x" });
  assert.equal(filters.genre, "puzzle");
  assert.equal(filters.engine, undefined);
  assert.equal(filters.page, 1);
  assert.equal(catalogUrl(filters), "/games?genre=puzzle");
});

test("a report for another reason needs an explanation", () => {
  assert.equal(reportSchema.safeParse({ reason: "OTHER", details: "  " }).success, false);
  assert.equal(reportSchema.safeParse({ reason: "OTHER", details: "Broken link" }).success, true);
  assert.equal(reportSchema.safeParse({ reason: "SPAM", details: "" }).success, true);
});

test("the profile rejects dangerous links", () => {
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

test("excerpts remove formatting and prompts are copied clean", () => {
  assert.equal(excerpt("## Hello\n\n- **One** and [two](https://example.org)"), "Hello One and two");
  assert.equal(
    excerpt("**WASD** to steer, **E** to load, *Q* and `R` to turn"),
    "WASD to steer, E to load, Q and R to turn",
  );
  assert.equal(codeIn("Use this:\n```text\nMake a game\n```\nThat's all."), "Make a game");
});
