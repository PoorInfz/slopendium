// The catalogue's closed vocabularies. Only the codes live here: visible texts are in
// messages/. Shared by the database, Zod and the interface.

export const GENRES = [
  "rpg", "platformer", "strategy", "roguelike", "sandbox", "puzzle", "action",
  "adventure", "simulation", "racing", "shooter", "card", "narrative", "other",
] as const;
export type Genre = (typeof GENRES)[number];

export const OPEN_LICENSES = [
  "MIT", "GPL-3.0", "AGPL-3.0", "Apache-2.0", "MPL-2.0", "BSD", "CC-BY-4.0",
  "CC-BY-SA-4.0", "CC0-1.0", "OTHER",
] as const;
// Closed-source games also have a place in the catalogue, without a repository.
export const CLOSED_SOURCE = "PROPRIETARY";
export const LICENSES = [...OPEN_LICENSES, CLOSED_SOURCE] as const;
export type License = (typeof LICENSES)[number];

export const ENGINES = [
  "godot", "phaser", "threejs", "bevy", "unity", "unreal", "pygame", "renpy",
  "love2d", "html5", "roblox", "other",
] as const;
export type Engine = (typeof ENGINES)[number];

// "steam" isn't chosen by hand: a game has it if it has a Steam address.
export const PLATFORMS = ["web", "windows", "linux", "macos", "android", "ios", "roblox", "steam"] as const;
export type Platform = (typeof PLATFORMS)[number];

export const CONTRIBUTION_ROLES = [
  "programming", "art", "audio", "game_design", "narrative", "translation", "qa", "docs",
] as const;
export type ContributionRole = (typeof CONTRIBUTION_ROLES)[number];

export const AI_FOCUSES = [
  "llm_npcs", "procedural", "generative_media", "assisted_design", "assisted_dev",
] as const;
export type AiFocus = (typeof AI_FOCUSES)[number];

export const SOCIAL_NETWORKS = [
  "github", "gitlab", "codeberg", "discord", "x", "bluesky", "mastodon", "youtube",
  "twitch", "itch", "website",
] as const;
export type SocialNetwork = (typeof SOCIAL_NETWORKS)[number];
// A game's own networks. The X account is separate: it's the creator's.
export const GAME_NETWORKS = ["discord", "itch", "bluesky", "mastodon", "youtube", "twitch"] as const;
// A person's networks. Their X account is separate too.
export const PROFILE_NETWORKS = [
  "github", "gitlab", "codeberg", "website", "itch", "bluesky", "mastodon", "youtube",
] as const;
export type SocialLinks = Partial<Record<SocialNetwork, string>>;

// Suggestions for the Vibe Stack. Any other tool is accepted.
export const VIBE_TOOLS = [
  "Aseprite", "Blender", "Bolt", "ChatGPT", "Claude Code", "Cline", "Codex", "Cursor", "ElevenLabs", "Gemini",
  "GitHub Copilot", "llama.cpp", "Lovable", "Midjourney", "Ollama", "Replit", "Roblox Assistant", "Stable Diffusion", "Suno", "v0",
  "Windsurf", "Zed",
] as const;

// How a game uses crypto and the facts declared by whoever uploads it. The risk level comes
// from them, in crypto.ts.
export const CRYPTO_USES = ["NONE", "OPTIONAL", "REQUIRED"] as const;
export type CryptoUse = (typeof CRYPTO_USES)[number];
export const CRYPTO_NETWORKS = [
  "solana", "near", "ethereum", "base", "arbitrum", "polygon", "bnb", "avalanche", "ton", "sui", "bitcoin", "other",
] as const;
export type CryptoNetwork = (typeof CRYPTO_NETWORKS)[number];
export const CRYPTO_FLAGS = [
  "PAY_TO_START", "EARNINGS", "GAMBLING", "CUSTODY", "PAY_TO_WIN", "TRADABLE", "ADMIN_KEYS",
] as const;
export type CryptoFlag = (typeof CRYPTO_FLAGS)[number];
export type CryptoRisk = "LOW" | "MEDIUM" | "HIGH";

export const USER_ROLES = ["USER", "ADMIN"] as const;
export const OAUTH_PROVIDERS = ["github", "gitlab"] as const;
export type OAuthProvider = (typeof OAUTH_PROVIDERS)[number];

export const GAME_STATUSES = ["PROTOTYPE", "ALPHA", "BETA", "STABLE", "SEEKING_MAINTAINER"] as const;
export type GameStatus = (typeof GAME_STATUSES)[number];
export const MODERATION_STATUSES = ["PUBLISHED", "PENDING", "HIDDEN"] as const;
export const FEEDBACK_CATEGORIES = ["GENERAL", "BUG", "SUGGESTION", "BALANCE"] as const;
export const FEEDBACK_STATUSES = ["OPEN", "ACKNOWLEDGED", "IN_PROGRESS", "RESOLVED"] as const;
export const PROPOSAL_STATUSES = [
  "DRAFT", "COMMUNITY_DESIGN", "SEEKING_TEAM", "IN_DEVELOPMENT", "RELEASED",
] as const;
export type ProposalStatus = (typeof PROPOSAL_STATUSES)[number];
export const PROPOSAL_COMMENT_CATEGORIES = ["DESIGN", "TECH", "PROMPT", "DEBATE"] as const;
export const COLLABORATOR_ROLES = [
  "DEV", "PROMPT_ENGINEERING", "DESIGN", "ART", "AUDIO", "NARRATIVE", "QA",
] as const;
export const REPORT_TARGETS = ["GAME", "FEEDBACK", "REVIEW", "PROPOSAL", "COMMENT"] as const;
export type ReportTarget = (typeof REPORT_TARGETS)[number];
export const REPORT_REASONS = ["SPAM", "LICENSE", "OFFENSIVE", "UNSAFE", "SCAM", "OTHER"] as const;
export type ReportReason = (typeof REPORT_REASONS)[number];
export const REPORT_STATUSES = ["OPEN", "RESOLVED", "DISMISSED"] as const;
