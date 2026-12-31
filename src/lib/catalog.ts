// Vocabularios cerrados del catálogo. Aquí solo viven los códigos: los textos
// visibles están en messages/. Los comparten la base de datos, Zod y la interfaz.

export const GENRES = [
  "rpg", "platformer", "strategy", "roguelike", "sandbox", "puzzle", "action",
  "adventure", "simulation", "racing", "shooter", "card", "narrative", "other",
] as const;
export type Genre = (typeof GENRES)[number];

export const OPEN_LICENSES = [
  "MIT", "GPL-3.0", "AGPL-3.0", "Apache-2.0", "MPL-2.0", "BSD", "CC-BY-4.0",
  "CC-BY-SA-4.0", "CC0-1.0", "OTHER",
] as const;
// Los juegos de código cerrado también caben en el catálogo, sin repositorio.
export const CLOSED_SOURCE = "PROPRIETARY";
export const LICENSES = [...OPEN_LICENSES, CLOSED_SOURCE] as const;
export type License = (typeof LICENSES)[number];

export const ENGINES = [
  "godot", "phaser", "threejs", "bevy", "unity", "unreal", "pygame", "renpy",
  "love2d", "html5", "other",
] as const;
export type Engine = (typeof ENGINES)[number];

export const PLATFORMS = ["web", "windows", "linux", "macos", "android", "ios"] as const;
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
// Redes propias de un juego. La cuenta de X va aparte: es la del creador.
export const GAME_NETWORKS = ["discord", "itch", "bluesky", "mastodon", "youtube", "twitch"] as const;
// Redes de una persona. Su cuenta de X también va aparte.
export const PROFILE_NETWORKS = [
  "github", "gitlab", "codeberg", "website", "itch", "bluesky", "mastodon", "youtube",
] as const;
export type SocialLinks = Partial<Record<SocialNetwork, string>>;

// Sugerencias para el Vibe Stack. Se admite cualquier otra herramienta.
export const VIBE_TOOLS = [
  "Aseprite", "Blender", "Bolt", "ChatGPT", "Claude Code", "Cline", "Codex", "Cursor", "ElevenLabs", "Gemini",
  "GitHub Copilot", "llama.cpp", "Lovable", "Midjourney", "Ollama", "Replit", "Stable Diffusion", "Suno", "v0",
  "Windsurf", "Zed",
] as const;

// Uso de crypto de un juego y hechos que declara quien lo sube. De ellos sale el
// nivel de riesgo, en crypto.ts.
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
