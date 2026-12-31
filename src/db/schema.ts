import { sql, type SQL } from "drizzle-orm";
import {
  type AnyPgColumn,
  boolean,
  check,
  customType,
  date,
  foreignKey,
  index,
  integer,
  jsonb,
  numeric,
  pgEnum,
  pgTable,
  primaryKey,
  smallint,
  text,
  timestamp,
  unique,
  uniqueIndex,
  uuid,
} from "drizzle-orm/pg-core";
import type { RepoStats } from "../lib/repo-stats";
import {
  type AiFocus,
  COLLABORATOR_ROLES,
  type ContributionRole,
  type CryptoFlag,
  type CryptoNetwork,
  type CryptoUse,
  type Engine,
  FEEDBACK_CATEGORIES,
  FEEDBACK_STATUSES,
  GAME_STATUSES,
  type Genre,
  type License,
  MODERATION_STATUSES,
  OAUTH_PROVIDERS,
  type Platform,
  PROPOSAL_COMMENT_CATEGORIES,
  PROPOSAL_STATUSES,
  REPORT_STATUSES,
  REPORT_TARGETS,
  type ReportReason,
  type SocialLinks,
  USER_ROLES,
} from "../lib/catalog";

const tsvector = customType<{ data: string }>({ dataType: () => "tsvector" });
const instant = (name: string) => timestamp(name, { withTimezone: true });
const createdAt = () => instant("created_at").notNull().defaultNow();
// Se actualiza a mano al editar contenido: votar o valorar no cuenta como edición.
const updatedAt = () => instant("updated_at").notNull().defaultNow();
const emptyArray = sql`'{}'::text[]`;
const emptyObject = sql`'{}'::jsonb`;

export const userRole = pgEnum("user_role", USER_ROLES);
export const oauthProvider = pgEnum("oauth_provider", OAUTH_PROVIDERS);
export const gameStatus = pgEnum("game_status", GAME_STATUSES);
export const moderationStatus = pgEnum("moderation_status", MODERATION_STATUSES);
export const feedbackCategory = pgEnum("feedback_category", FEEDBACK_CATEGORIES);
export const feedbackStatus = pgEnum("feedback_status", FEEDBACK_STATUSES);
export const proposalStatus = pgEnum("proposal_status", PROPOSAL_STATUSES);
export const proposalCommentCategory = pgEnum("proposal_comment_category", PROPOSAL_COMMENT_CATEGORIES);
export const collaboratorRole = pgEnum("collaborator_role", COLLABORATOR_ROLES);
export const reportTarget = pgEnum("report_target", REPORT_TARGETS);
export const reportStatus = pgEnum("report_status", REPORT_STATUSES);

// --- Usuarios y acceso -----------------------------------------------------

export const users = pgTable(
  "users",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    username: text("username").notNull(),
    email: text("email").notNull(),
    passwordHash: text("password_hash"),
    avatarUrl: text("avatar_url"),
    bio: text("bio"),
    // Sin arroba.
    xHandle: text("x_handle"),
    socialLinks: jsonb("social_links").$type<SocialLinks>().notNull().default(emptyObject),
    role: userRole("role").notNull().default("USER"),
    createdAt: createdAt(),
  },
  (t) => [
    uniqueIndex("users_username_key").on(sql`lower(${t.username})`),
    uniqueIndex("users_email_key").on(sql`lower(${t.email})`),
  ],
);

export const accounts = pgTable(
  "accounts",
  {
    provider: oauthProvider("provider").notNull(),
    providerAccountId: text("provider_account_id").notNull(),
    userId: uuid("user_id")
      .notNull()
      .references(() => users.id, { onDelete: "cascade" }),
    createdAt: createdAt(),
  },
  (t) => [
    primaryKey({ columns: [t.provider, t.providerAccountId] }),
    unique("accounts_user_provider_key").on(t.userId, t.provider),
  ],
);

export const sessions = pgTable(
  "sessions",
  {
    // SHA-256 del token. El token solo existe en la cookie del navegador.
    tokenHash: text("token_hash").primaryKey(),
    userId: uuid("user_id")
      .notNull()
      .references(() => users.id, { onDelete: "cascade" }),
    expiresAt: instant("expires_at").notNull(),
    createdAt: createdAt(),
  },
  (t) => [index("sessions_user_idx").on(t.userId), index("sessions_expires_idx").on(t.expiresAt)],
);

// Enlaces para elegir otra contraseña. Cada cuenta tiene uno vivo como mucho.
export const passwordResets = pgTable("password_resets", {
  userId: uuid("user_id")
    .primaryKey()
    .references(() => users.id, { onDelete: "cascade" }),
  // SHA-256 del token, igual que en las sesiones.
  tokenHash: text("token_hash").notNull().unique(),
  expiresAt: instant("expires_at").notNull(),
});

export const rateLimits = pgTable(
  "rate_limits",
  {
    key: text("key").primaryKey(),
    hits: integer("hits").notNull(),
    resetAt: instant("reset_at").notNull(),
  },
  (t) => [index("rate_limits_reset_idx").on(t.resetAt)],
);

// --- Catálogo --------------------------------------------------------------

export const games = pgTable(
  "games",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    slug: text("slug").notNull().unique(),
    authorId: uuid("author_id")
      .notNull()
      .references(() => users.id, { onDelete: "cascade" }),
    title: text("title").notNull(),
    summary: text("summary").notNull(),
    descriptionMd: text("description_md").notNull(),
    genre: text("genre").array().$type<Genre[]>().notNull(),
    tags: text("tags").array().notNull().default(emptyArray),
    licenseCode: text("license_code").$type<License>().notNull(),
    licenseAssets: text("license_assets").$type<License>(),
    engine: text("engine").$type<Engine>().notNull(),
    platforms: text("platforms").array().$type<Platform[]>().notNull(),
    status: gameStatus("status").notNull(),
    // Vacío solo en juegos de código cerrado.
    repoUrl: text("repo_url"),
    demoUrl: text("demo_url"),
    downloadUrl: text("download_url"),
    websiteUrl: text("website_url"),
    // Cuenta de X de quien ha creado el juego, sin arroba.
    creatorX: text("creator_x"),
    socialLinks: jsonb("social_links").$type<SocialLinks>().notNull().default(emptyObject),
    thumbnailUrl: text("thumbnail_url").notNull(),
    galleryUrls: text("gallery_urls").array().notNull().default(emptyArray),
    trailerUrl: text("trailer_url"),
    seekingContributors: boolean("seeking_contributors").notNull().default(false),
    contributionRoles: text("contribution_roles").array().$type<ContributionRole[]>().notNull().default(emptyArray),
    issuesUrl: text("issues_url"),
    contributingUrl: text("contributing_url"),
    localSetupMd: text("local_setup_md"),
    vibeStack: text("vibe_stack").array().notNull().default(emptyArray),
    vibeLogMd: text("vibe_log_md"),
    seedPrompt: text("seed_prompt"),
    // Lo declara quien sube el juego. Con "NONE", el resto queda vacío.
    crypto: text("crypto").$type<CryptoUse>().notNull().default("NONE"),
    cryptoNetwork: text("crypto_network").$type<CryptoNetwork>(),
    // Símbolo, sin $.
    cryptoToken: text("crypto_token"),
    cryptoPurpose: text("crypto_purpose"),
    // Falso si solo funciona en una red de pruebas.
    cryptoRealValue: boolean("crypto_real_value").notNull().default(true),
    cryptoFlags: text("crypto_flags").array().$type<CryptoFlag[]>().notNull().default(emptyArray),
    cryptoContractUrl: text("crypto_contract_url"),
    cryptoAuditUrl: text("crypto_audit_url"),
    avgRating: numeric("avg_rating", { precision: 3, scale: 2, mode: "number" }).notNull().default(0),
    ratingsCount: integer("ratings_count").notNull().default(0),
    upvotesCount: integer("upvotes_count").notNull().default(0),
    // Partidas abiertas desde el botón "Jugar ahora" de este sitio.
    playsCount: integer("plays_count").notNull().default(0),
    moderationStatus: moderationStatus("moderation_status").notNull().default("PUBLISHED"),
    isFeatured: boolean("is_featured").notNull().default(false),
    sourceProposalId: uuid("source_proposal_id")
      .unique()
      .references((): AnyPgColumn => aiProposals.id, { onDelete: "set null" }),
    // Un remix es una versión libre: de una idea pueden salir muchos.
    // sourceProposalId, en cambio, marca el juego oficial de la propuesta.
    remixOfProposalId: uuid("remix_of_proposal_id").references((): AnyPgColumn => aiProposals.id, {
      onDelete: "set null",
    }),
    createdAt: createdAt(),
    updatedAt: updatedAt(),
    // search_text() se define en la migración 0000.
    search: tsvector("search").generatedAlwaysAs(
      (): SQL => sql`
        setweight(to_tsvector('simple', search_text(array[${games.title}])), 'A') ||
        setweight(to_tsvector('simple', search_text(${games.tags} || ${games.genre} || ${games.vibeStack} || array[${games.engine}])), 'B') ||
        setweight(to_tsvector('simple', search_text(array[${games.summary}])), 'C')`,
    ),
  },
  (t) => [
    index("games_recent_idx").on(t.moderationStatus, t.createdAt.desc()),
    index("games_rating_idx").on(t.moderationStatus, t.avgRating.desc(), t.ratingsCount.desc()),
    index("games_upvotes_idx").on(t.moderationStatus, t.upvotesCount.desc()),
    index("games_plays_idx").on(t.moderationStatus, t.playsCount.desc()),
    index("games_author_idx").on(t.authorId),
    index("games_genre_idx").using("gin", t.genre),
    index("games_vibe_stack_idx").using("gin", t.vibeStack),
    index("games_remix_idx").on(t.remixOfProposalId),
    index("games_platforms_idx").using("gin", t.platforms),
    index("games_search_idx").using("gin", t.search),
    check("games_summary_length", sql`char_length(${t.summary}) <= 160`),
    check("games_gallery_size", sql`cardinality(${t.galleryUrls}) <= 6`),
    check("games_genre_present", sql`cardinality(${t.genre}) >= 1`),
    check("games_platforms_present", sql`cardinality(${t.platforms}) >= 1`),
    check("games_open_source_repo", sql`${t.licenseCode} = 'PROPRIETARY' or ${t.repoUrl} is not null`),
    check("games_counters", sql`${t.ratingsCount} >= 0 and ${t.upvotesCount} >= 0 and ${t.playsCount} >= 0`),
  ],
);

export const gameUpvotes = pgTable(
  "game_upvotes",
  {
    userId: uuid("user_id")
      .notNull()
      .references(() => users.id, { onDelete: "cascade" }),
    gameId: uuid("game_id")
      .notNull()
      .references(() => games.id, { onDelete: "cascade" }),
    createdAt: createdAt(),
  },
  (t) => [primaryKey({ columns: [t.userId, t.gameId] }), index("game_upvotes_game_idx").on(t.gameId)],
);

export const gameFavorites = pgTable(
  "game_favorites",
  {
    userId: uuid("user_id")
      .notNull()
      .references(() => users.id, { onDelete: "cascade" }),
    gameId: uuid("game_id")
      .notNull()
      .references(() => games.id, { onDelete: "cascade" }),
    createdAt: createdAt(),
  },
  (t) => [primaryKey({ columns: [t.userId, t.gameId] }), index("game_favorites_game_idx").on(t.gameId)],
);

export const gameReviews = pgTable(
  "game_reviews",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    gameId: uuid("game_id")
      .notNull()
      .references(() => games.id, { onDelete: "cascade" }),
    userId: uuid("user_id")
      .notNull()
      .references(() => users.id, { onDelete: "cascade" }),
    scoreOverall: smallint("score_overall").notNull(),
    scoreGameplay: smallint("score_gameplay"),
    scoreOriginality: smallint("score_originality"),
    scoreArtAudio: smallint("score_art_audio"),
    scoreDocs: smallint("score_docs"),
    bodyMd: text("body_md"),
    isHidden: boolean("is_hidden").notNull().default(false),
    createdAt: createdAt(),
    updatedAt: updatedAt(),
  },
  (t) => [
    unique("game_reviews_game_user_key").on(t.gameId, t.userId),
    index("game_reviews_user_idx").on(t.userId),
    // Un NULL en el desglose opcional no incumple la restricción.
    check(
      "game_reviews_scores",
      sql`${t.scoreOverall} between 1 and 5
        and ${t.scoreGameplay} between 1 and 5
        and ${t.scoreOriginality} between 1 and 5
        and ${t.scoreArtAudio} between 1 and 5
        and ${t.scoreDocs} between 1 and 5`,
    ),
  ],
);

export const gameFeedback = pgTable(
  "game_feedback",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    gameId: uuid("game_id")
      .notNull()
      .references(() => games.id, { onDelete: "cascade" }),
    // Vacío si se borró la cuenta y el mensaje sostiene respuestas de otras personas.
    authorId: uuid("author_id").references(() => users.id, { onDelete: "set null" }),
    parentId: uuid("parent_id"),
    category: feedbackCategory("category").notNull().default("GENERAL"),
    status: feedbackStatus("status").notNull().default("OPEN"),
    bodyMd: text("body_md").notNull(),
    helpfulCount: integer("helpful_count").notNull().default(0),
    isHidden: boolean("is_hidden").notNull().default(false),
    // Borrado lógico: conserva las respuestas de otras personas.
    deletedAt: instant("deleted_at"),
    createdAt: createdAt(),
    updatedAt: updatedAt(),
  },
  (t) => [
    unique("game_feedback_id_game_key").on(t.id, t.gameId),
    // Una respuesta siempre pertenece al mismo juego que su hilo.
    foreignKey({
      name: "game_feedback_parent_fk",
      columns: [t.parentId, t.gameId],
      foreignColumns: [t.id, t.gameId],
    }).onDelete("cascade"),
    index("game_feedback_game_idx").on(t.gameId, t.category, t.createdAt),
    index("game_feedback_parent_idx").on(t.parentId),
    index("game_feedback_author_idx").on(t.authorId),
  ],
);

export const gameFeedbackVotes = pgTable(
  "game_feedback_votes",
  {
    userId: uuid("user_id")
      .notNull()
      .references(() => users.id, { onDelete: "cascade" }),
    feedbackId: uuid("feedback_id")
      .notNull()
      .references(() => gameFeedback.id, { onDelete: "cascade" }),
    createdAt: createdAt(),
  },
  (t) => [
    primaryKey({ columns: [t.userId, t.feedbackId] }),
    index("game_feedback_votes_feedback_idx").on(t.feedbackId),
  ],
);

// Última respuesta de GitHub o GitLab para cada repositorio.
export const repoStats = pgTable("repo_stats", {
  repoUrl: text("repo_url").primaryKey(),
  // Vacío si todavía no se ha podido leer.
  data: jsonb("data").$type<RepoStats>(),
  // Copia de data.lastActivityAt para poder ordenar por ella.
  lastActivityAt: instant("last_activity_at"),
  checkedAt: instant("checked_at").notNull(),
});

// Partidas por día, para saber qué se juega ahora y no solo en total.
export const gamePlayDays = pgTable(
  "game_play_days",
  {
    gameId: uuid("game_id")
      .notNull()
      .references(() => games.id, { onDelete: "cascade" }),
    day: date("day").notNull(),
    plays: integer("plays").notNull(),
  },
  (t) => [primaryKey({ columns: [t.gameId, t.day] })],
);

// Quién ha jugado y cuántos días distintos, para medir si se vuelve. Solo con la
// sesión iniciada: a quien no ha entrado no se le sigue la pista.
export const gamePlayers = pgTable(
  "game_players",
  {
    gameId: uuid("game_id")
      .notNull()
      .references(() => games.id, { onDelete: "cascade" }),
    userId: uuid("user_id")
      .notNull()
      .references(() => users.id, { onDelete: "cascade" }),
    firstDay: date("first_day").notNull(),
    lastDay: date("last_day").notNull(),
    daysPlayed: integer("days_played").notNull().default(1),
  },
  (t) => [primaryKey({ columns: [t.gameId, t.userId] }), index("game_players_user_idx").on(t.userId)],
);

// --- Laboratorio de IA -----------------------------------------------------

export const aiProposals = pgTable(
  "ai_proposals",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    slug: text("slug").notNull().unique(),
    authorId: uuid("author_id")
      .notNull()
      .references(() => users.id, { onDelete: "cascade" }),
    title: text("title").notNull(),
    pitch: text("pitch").notNull(),
    targetAudience: text("target_audience"),
    genre: text("genre").array().$type<Genre[]>().notNull(),
    aiFocus: text("ai_focus").array().$type<AiFocus[]>().notNull(),
    status: proposalStatus("status").notNull().default("DRAFT"),
    gddCoreLoopMd: text("gdd_core_loop_md").notNull(),
    gddMechanicsMd: text("gdd_mechanics_md").notNull(),
    gddVisualStyleMd: text("gdd_visual_style_md"),
    gddArchitectureMd: text("gdd_architecture_md"),
    seedPromptsMd: text("seed_prompts_md"),
    repoUrl: text("repo_url"),
    prototypeUrl: text("prototype_url"),
    boardUrl: text("board_url"),
    socialLinks: jsonb("social_links").$type<SocialLinks>().notNull().default(emptyObject),
    upvotesCount: integer("upvotes_count").notNull().default(0),
    moderationStatus: moderationStatus("moderation_status").notNull().default("PUBLISHED"),
    linkedGameId: uuid("linked_game_id")
      .unique()
      .references((): AnyPgColumn => games.id, { onDelete: "set null" }),
    remixOfGameId: uuid("remix_of_game_id").references((): AnyPgColumn => games.id, { onDelete: "set null" }),
    createdAt: createdAt(),
    updatedAt: updatedAt(),
  },
  (t) => [
    index("ai_proposals_recent_idx").on(t.moderationStatus, t.createdAt.desc()),
    index("ai_proposals_upvotes_idx").on(t.moderationStatus, t.upvotesCount.desc()),
    index("ai_proposals_remix_idx").on(t.remixOfGameId),
    index("ai_proposals_status_idx").on(t.status),
    index("ai_proposals_author_idx").on(t.authorId),
    check("ai_proposals_genre_present", sql`cardinality(${t.genre}) >= 1`),
    check("ai_proposals_focus_present", sql`cardinality(${t.aiFocus}) >= 1`),
    check("ai_proposals_upvotes", sql`${t.upvotesCount} >= 0`),
  ],
);

export const aiProposalVotes = pgTable(
  "ai_proposal_votes",
  {
    userId: uuid("user_id")
      .notNull()
      .references(() => users.id, { onDelete: "cascade" }),
    proposalId: uuid("proposal_id")
      .notNull()
      .references(() => aiProposals.id, { onDelete: "cascade" }),
    createdAt: createdAt(),
  },
  (t) => [
    primaryKey({ columns: [t.userId, t.proposalId] }),
    // Sirve al ranking de tendencia, que cuenta votos recientes.
    index("ai_proposal_votes_recent_idx").on(t.proposalId, t.createdAt),
  ],
);

export const aiProposalComments = pgTable(
  "ai_proposal_comments",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    proposalId: uuid("proposal_id")
      .notNull()
      .references(() => aiProposals.id, { onDelete: "cascade" }),
    // Vacío si se borró la cuenta y el mensaje sostiene respuestas de otras personas.
    authorId: uuid("author_id").references(() => users.id, { onDelete: "set null" }),
    parentId: uuid("parent_id"),
    category: proposalCommentCategory("category").notNull(),
    bodyMd: text("body_md").notNull(),
    isHidden: boolean("is_hidden").notNull().default(false),
    deletedAt: instant("deleted_at"),
    createdAt: createdAt(),
    updatedAt: updatedAt(),
  },
  (t) => [
    unique("ai_proposal_comments_id_proposal_key").on(t.id, t.proposalId),
    foreignKey({
      name: "ai_proposal_comments_parent_fk",
      columns: [t.parentId, t.proposalId],
      foreignColumns: [t.id, t.proposalId],
    }).onDelete("cascade"),
    index("ai_proposal_comments_proposal_idx").on(t.proposalId, t.category, t.createdAt),
    index("ai_proposal_comments_parent_idx").on(t.parentId),
    index("ai_proposal_comments_author_idx").on(t.authorId),
  ],
);

export const aiProposalCollaborators = pgTable(
  "ai_proposal_collaborators",
  {
    proposalId: uuid("proposal_id")
      .notNull()
      .references(() => aiProposals.id, { onDelete: "cascade" }),
    userId: uuid("user_id")
      .notNull()
      .references(() => users.id, { onDelete: "cascade" }),
    role: collaboratorRole("role").notNull(),
    note: text("note"),
    createdAt: createdAt(),
  },
  (t) => [primaryKey({ columns: [t.proposalId, t.userId] }), index("ai_proposal_collaborators_user_idx").on(t.userId)],
);

// --- Imágenes --------------------------------------------------------------

export const uploads = pgTable(
  "uploads",
  {
    // Ruta pública, igual que la guarda el juego: /uploads/xxxx.webp
    url: text("url").primaryKey(),
    userId: uuid("user_id")
      .notNull()
      .references(() => users.id, { onDelete: "cascade" }),
    // Vacío hasta que se guarda el juego. Lo que quede sin usar se limpia.
    gameId: uuid("game_id").references(() => games.id, { onDelete: "set null" }),
    createdAt: createdAt(),
  },
  (t) => [
    index("uploads_game_idx").on(t.gameId),
    index("uploads_orphans_idx")
      .on(t.createdAt)
      .where(sql`${t.gameId} is null`),
  ],
);

// --- Moderación ------------------------------------------------------------

export const reports = pgTable(
  "reports",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    reporterId: uuid("reporter_id")
      .notNull()
      .references(() => users.id, { onDelete: "cascade" }),
    targetType: reportTarget("target_type").notNull(),
    targetId: uuid("target_id").notNull(),
    reason: text("reason").$type<ReportReason>().notNull(),
    details: text("details"),
    status: reportStatus("status").notNull().default("OPEN"),
    // Quién lo atendió y cuándo. Vacío mientras está abierto.
    resolvedById: uuid("resolved_by_id").references(() => users.id, { onDelete: "set null" }),
    resolvedAt: instant("resolved_at"),
    createdAt: createdAt(),
  },
  (t) => [
    index("reports_status_idx").on(t.status, t.createdAt),
    index("reports_target_idx").on(t.targetType, t.targetId),
    uniqueIndex("reports_open_key")
      .on(t.reporterId, t.targetType, t.targetId)
      .where(sql`${t.status} = 'OPEN'`),
  ],
);
