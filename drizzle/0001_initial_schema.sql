CREATE TYPE "public"."collaborator_role" AS ENUM('DEV', 'PROMPT_ENGINEERING', 'DESIGN', 'ART', 'AUDIO', 'NARRATIVE', 'QA');--> statement-breakpoint
CREATE TYPE "public"."feedback_category" AS ENUM('GENERAL', 'BUG', 'SUGGESTION', 'BALANCE');--> statement-breakpoint
CREATE TYPE "public"."feedback_status" AS ENUM('OPEN', 'ACKNOWLEDGED', 'IN_PROGRESS', 'RESOLVED');--> statement-breakpoint
CREATE TYPE "public"."game_status" AS ENUM('PROTOTYPE', 'ALPHA', 'BETA', 'STABLE', 'SEEKING_MAINTAINER');--> statement-breakpoint
CREATE TYPE "public"."moderation_status" AS ENUM('PUBLISHED', 'PENDING', 'HIDDEN');--> statement-breakpoint
CREATE TYPE "public"."oauth_provider" AS ENUM('github', 'gitlab');--> statement-breakpoint
CREATE TYPE "public"."proposal_comment_category" AS ENUM('DESIGN', 'TECH', 'PROMPT', 'DEBATE');--> statement-breakpoint
CREATE TYPE "public"."proposal_status" AS ENUM('DRAFT', 'COMMUNITY_DESIGN', 'SEEKING_TEAM', 'IN_DEVELOPMENT', 'RELEASED');--> statement-breakpoint
CREATE TYPE "public"."report_status" AS ENUM('OPEN', 'RESOLVED', 'DISMISSED');--> statement-breakpoint
CREATE TYPE "public"."report_target" AS ENUM('GAME', 'FEEDBACK', 'REVIEW', 'PROPOSAL', 'COMMENT');--> statement-breakpoint
CREATE TYPE "public"."user_role" AS ENUM('USER', 'ADMIN');--> statement-breakpoint
CREATE TABLE "accounts" (
	"provider" "oauth_provider" NOT NULL,
	"provider_account_id" text NOT NULL,
	"user_id" uuid NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "accounts_provider_provider_account_id_pk" PRIMARY KEY("provider","provider_account_id"),
	CONSTRAINT "accounts_user_provider_key" UNIQUE("user_id","provider")
);
--> statement-breakpoint
CREATE TABLE "ai_proposal_collaborators" (
	"proposal_id" uuid NOT NULL,
	"user_id" uuid NOT NULL,
	"role" "collaborator_role" NOT NULL,
	"note" text,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "ai_proposal_collaborators_proposal_id_user_id_pk" PRIMARY KEY("proposal_id","user_id")
);
--> statement-breakpoint
CREATE TABLE "ai_proposal_comments" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"proposal_id" uuid NOT NULL,
	"author_id" uuid NOT NULL,
	"parent_id" uuid,
	"category" "proposal_comment_category" NOT NULL,
	"body_md" text NOT NULL,
	"is_hidden" boolean DEFAULT false NOT NULL,
	"deleted_at" timestamp with time zone,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "ai_proposal_comments_id_proposal_key" UNIQUE("id","proposal_id")
);
--> statement-breakpoint
CREATE TABLE "ai_proposal_votes" (
	"user_id" uuid NOT NULL,
	"proposal_id" uuid NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "ai_proposal_votes_user_id_proposal_id_pk" PRIMARY KEY("user_id","proposal_id")
);
--> statement-breakpoint
CREATE TABLE "ai_proposals" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"slug" text NOT NULL,
	"author_id" uuid NOT NULL,
	"title" text NOT NULL,
	"pitch" text NOT NULL,
	"target_audience" text,
	"genre" text[] NOT NULL,
	"ai_focus" text[] NOT NULL,
	"status" "proposal_status" DEFAULT 'DRAFT' NOT NULL,
	"gdd_core_loop_md" text NOT NULL,
	"gdd_mechanics_md" text NOT NULL,
	"gdd_visual_style_md" text,
	"gdd_architecture_md" text,
	"seed_prompts_md" text,
	"repo_url" text,
	"prototype_url" text,
	"board_url" text,
	"social_links" jsonb DEFAULT '{}'::jsonb NOT NULL,
	"upvotes_count" integer DEFAULT 0 NOT NULL,
	"moderation_status" "moderation_status" DEFAULT 'PUBLISHED' NOT NULL,
	"linked_game_id" uuid,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "ai_proposals_slug_unique" UNIQUE("slug"),
	CONSTRAINT "ai_proposals_linked_game_id_unique" UNIQUE("linked_game_id"),
	CONSTRAINT "ai_proposals_genre_present" CHECK (cardinality("ai_proposals"."genre") >= 1),
	CONSTRAINT "ai_proposals_focus_present" CHECK (cardinality("ai_proposals"."ai_focus") >= 1),
	CONSTRAINT "ai_proposals_upvotes" CHECK ("ai_proposals"."upvotes_count" >= 0)
);
--> statement-breakpoint
CREATE TABLE "game_favorites" (
	"user_id" uuid NOT NULL,
	"game_id" uuid NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "game_favorites_user_id_game_id_pk" PRIMARY KEY("user_id","game_id")
);
--> statement-breakpoint
CREATE TABLE "game_feedback" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"game_id" uuid NOT NULL,
	"author_id" uuid NOT NULL,
	"parent_id" uuid,
	"category" "feedback_category" DEFAULT 'GENERAL' NOT NULL,
	"status" "feedback_status" DEFAULT 'OPEN' NOT NULL,
	"body_md" text NOT NULL,
	"helpful_count" integer DEFAULT 0 NOT NULL,
	"is_hidden" boolean DEFAULT false NOT NULL,
	"deleted_at" timestamp with time zone,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "game_feedback_id_game_key" UNIQUE("id","game_id")
);
--> statement-breakpoint
CREATE TABLE "game_feedback_votes" (
	"user_id" uuid NOT NULL,
	"feedback_id" uuid NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "game_feedback_votes_user_id_feedback_id_pk" PRIMARY KEY("user_id","feedback_id")
);
--> statement-breakpoint
CREATE TABLE "game_reviews" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"game_id" uuid NOT NULL,
	"user_id" uuid NOT NULL,
	"score_overall" smallint NOT NULL,
	"score_gameplay" smallint,
	"score_originality" smallint,
	"score_art_audio" smallint,
	"score_docs" smallint,
	"body_md" text,
	"is_hidden" boolean DEFAULT false NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "game_reviews_game_user_key" UNIQUE("game_id","user_id"),
	CONSTRAINT "game_reviews_scores" CHECK ("game_reviews"."score_overall" between 1 and 5
        and "game_reviews"."score_gameplay" between 1 and 5
        and "game_reviews"."score_originality" between 1 and 5
        and "game_reviews"."score_art_audio" between 1 and 5
        and "game_reviews"."score_docs" between 1 and 5)
);
--> statement-breakpoint
CREATE TABLE "game_upvotes" (
	"user_id" uuid NOT NULL,
	"game_id" uuid NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "game_upvotes_user_id_game_id_pk" PRIMARY KEY("user_id","game_id")
);
--> statement-breakpoint
CREATE TABLE "games" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"slug" text NOT NULL,
	"author_id" uuid NOT NULL,
	"title" text NOT NULL,
	"summary" text NOT NULL,
	"description_md" text NOT NULL,
	"genre" text[] NOT NULL,
	"tags" text[] DEFAULT '{}'::text[] NOT NULL,
	"license_code" text NOT NULL,
	"license_assets" text,
	"engine" text NOT NULL,
	"platforms" text[] NOT NULL,
	"status" "game_status" NOT NULL,
	"repo_url" text NOT NULL,
	"demo_url" text,
	"download_url" text,
	"website_url" text,
	"social_links" jsonb DEFAULT '{}'::jsonb NOT NULL,
	"thumbnail_url" text NOT NULL,
	"gallery_urls" text[] DEFAULT '{}'::text[] NOT NULL,
	"trailer_url" text,
	"seeking_contributors" boolean DEFAULT false NOT NULL,
	"contribution_roles" text[] DEFAULT '{}'::text[] NOT NULL,
	"issues_url" text,
	"contributing_url" text,
	"local_setup_md" text,
	"avg_rating" numeric(3, 2) DEFAULT 0 NOT NULL,
	"ratings_count" integer DEFAULT 0 NOT NULL,
	"upvotes_count" integer DEFAULT 0 NOT NULL,
	"moderation_status" "moderation_status" DEFAULT 'PUBLISHED' NOT NULL,
	"is_featured" boolean DEFAULT false NOT NULL,
	"source_proposal_id" uuid,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL,
	"search" "tsvector" GENERATED ALWAYS AS (
        setweight(to_tsvector('simple', search_text(array["games"."title"])), 'A') ||
        setweight(to_tsvector('simple', search_text("games"."tags" || "games"."genre" || array["games"."engine"])), 'B') ||
        setweight(to_tsvector('simple', search_text(array["games"."summary"])), 'C')) STORED,
	CONSTRAINT "games_slug_unique" UNIQUE("slug"),
	CONSTRAINT "games_source_proposal_id_unique" UNIQUE("source_proposal_id"),
	CONSTRAINT "games_summary_length" CHECK (char_length("games"."summary") <= 160),
	CONSTRAINT "games_gallery_size" CHECK (cardinality("games"."gallery_urls") <= 6),
	CONSTRAINT "games_genre_present" CHECK (cardinality("games"."genre") >= 1),
	CONSTRAINT "games_platforms_present" CHECK (cardinality("games"."platforms") >= 1),
	CONSTRAINT "games_counters" CHECK ("games"."ratings_count" >= 0 and "games"."upvotes_count" >= 0)
);
--> statement-breakpoint
CREATE TABLE "rate_limits" (
	"key" text PRIMARY KEY NOT NULL,
	"hits" integer NOT NULL,
	"reset_at" timestamp with time zone NOT NULL
);
--> statement-breakpoint
CREATE TABLE "reports" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"reporter_id" uuid NOT NULL,
	"target_type" "report_target" NOT NULL,
	"target_id" uuid NOT NULL,
	"reason" text NOT NULL,
	"status" "report_status" DEFAULT 'OPEN' NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "sessions" (
	"token_hash" text PRIMARY KEY NOT NULL,
	"user_id" uuid NOT NULL,
	"expires_at" timestamp with time zone NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "users" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"username" text NOT NULL,
	"email" text NOT NULL,
	"password_hash" text,
	"avatar_url" text,
	"bio" text,
	"social_links" jsonb DEFAULT '{}'::jsonb NOT NULL,
	"role" "user_role" DEFAULT 'USER' NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
ALTER TABLE "accounts" ADD CONSTRAINT "accounts_user_id_users_id_fk" FOREIGN KEY ("user_id") REFERENCES "public"."users"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "ai_proposal_collaborators" ADD CONSTRAINT "ai_proposal_collaborators_proposal_id_ai_proposals_id_fk" FOREIGN KEY ("proposal_id") REFERENCES "public"."ai_proposals"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "ai_proposal_collaborators" ADD CONSTRAINT "ai_proposal_collaborators_user_id_users_id_fk" FOREIGN KEY ("user_id") REFERENCES "public"."users"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "ai_proposal_comments" ADD CONSTRAINT "ai_proposal_comments_proposal_id_ai_proposals_id_fk" FOREIGN KEY ("proposal_id") REFERENCES "public"."ai_proposals"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "ai_proposal_comments" ADD CONSTRAINT "ai_proposal_comments_author_id_users_id_fk" FOREIGN KEY ("author_id") REFERENCES "public"."users"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "ai_proposal_comments" ADD CONSTRAINT "ai_proposal_comments_parent_fk" FOREIGN KEY ("parent_id","proposal_id") REFERENCES "public"."ai_proposal_comments"("id","proposal_id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "ai_proposal_votes" ADD CONSTRAINT "ai_proposal_votes_user_id_users_id_fk" FOREIGN KEY ("user_id") REFERENCES "public"."users"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "ai_proposal_votes" ADD CONSTRAINT "ai_proposal_votes_proposal_id_ai_proposals_id_fk" FOREIGN KEY ("proposal_id") REFERENCES "public"."ai_proposals"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "ai_proposals" ADD CONSTRAINT "ai_proposals_author_id_users_id_fk" FOREIGN KEY ("author_id") REFERENCES "public"."users"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "ai_proposals" ADD CONSTRAINT "ai_proposals_linked_game_id_games_id_fk" FOREIGN KEY ("linked_game_id") REFERENCES "public"."games"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "game_favorites" ADD CONSTRAINT "game_favorites_user_id_users_id_fk" FOREIGN KEY ("user_id") REFERENCES "public"."users"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "game_favorites" ADD CONSTRAINT "game_favorites_game_id_games_id_fk" FOREIGN KEY ("game_id") REFERENCES "public"."games"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "game_feedback" ADD CONSTRAINT "game_feedback_game_id_games_id_fk" FOREIGN KEY ("game_id") REFERENCES "public"."games"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "game_feedback" ADD CONSTRAINT "game_feedback_author_id_users_id_fk" FOREIGN KEY ("author_id") REFERENCES "public"."users"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "game_feedback" ADD CONSTRAINT "game_feedback_parent_fk" FOREIGN KEY ("parent_id","game_id") REFERENCES "public"."game_feedback"("id","game_id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "game_feedback_votes" ADD CONSTRAINT "game_feedback_votes_user_id_users_id_fk" FOREIGN KEY ("user_id") REFERENCES "public"."users"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "game_feedback_votes" ADD CONSTRAINT "game_feedback_votes_feedback_id_game_feedback_id_fk" FOREIGN KEY ("feedback_id") REFERENCES "public"."game_feedback"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "game_reviews" ADD CONSTRAINT "game_reviews_game_id_games_id_fk" FOREIGN KEY ("game_id") REFERENCES "public"."games"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "game_reviews" ADD CONSTRAINT "game_reviews_user_id_users_id_fk" FOREIGN KEY ("user_id") REFERENCES "public"."users"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "game_upvotes" ADD CONSTRAINT "game_upvotes_user_id_users_id_fk" FOREIGN KEY ("user_id") REFERENCES "public"."users"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "game_upvotes" ADD CONSTRAINT "game_upvotes_game_id_games_id_fk" FOREIGN KEY ("game_id") REFERENCES "public"."games"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "games" ADD CONSTRAINT "games_author_id_users_id_fk" FOREIGN KEY ("author_id") REFERENCES "public"."users"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "games" ADD CONSTRAINT "games_source_proposal_id_ai_proposals_id_fk" FOREIGN KEY ("source_proposal_id") REFERENCES "public"."ai_proposals"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "reports" ADD CONSTRAINT "reports_reporter_id_users_id_fk" FOREIGN KEY ("reporter_id") REFERENCES "public"."users"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "sessions" ADD CONSTRAINT "sessions_user_id_users_id_fk" FOREIGN KEY ("user_id") REFERENCES "public"."users"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
CREATE INDEX "ai_proposal_collaborators_user_idx" ON "ai_proposal_collaborators" USING btree ("user_id");--> statement-breakpoint
CREATE INDEX "ai_proposal_comments_proposal_idx" ON "ai_proposal_comments" USING btree ("proposal_id","category","created_at");--> statement-breakpoint
CREATE INDEX "ai_proposal_comments_parent_idx" ON "ai_proposal_comments" USING btree ("parent_id");--> statement-breakpoint
CREATE INDEX "ai_proposal_comments_author_idx" ON "ai_proposal_comments" USING btree ("author_id");--> statement-breakpoint
CREATE INDEX "ai_proposal_votes_recent_idx" ON "ai_proposal_votes" USING btree ("proposal_id","created_at");--> statement-breakpoint
CREATE INDEX "ai_proposals_recent_idx" ON "ai_proposals" USING btree ("moderation_status","created_at" DESC NULLS LAST);--> statement-breakpoint
CREATE INDEX "ai_proposals_upvotes_idx" ON "ai_proposals" USING btree ("moderation_status","upvotes_count" DESC NULLS LAST);--> statement-breakpoint
CREATE INDEX "ai_proposals_status_idx" ON "ai_proposals" USING btree ("status");--> statement-breakpoint
CREATE INDEX "ai_proposals_author_idx" ON "ai_proposals" USING btree ("author_id");--> statement-breakpoint
CREATE INDEX "game_favorites_game_idx" ON "game_favorites" USING btree ("game_id");--> statement-breakpoint
CREATE INDEX "game_feedback_game_idx" ON "game_feedback" USING btree ("game_id","category","created_at");--> statement-breakpoint
CREATE INDEX "game_feedback_parent_idx" ON "game_feedback" USING btree ("parent_id");--> statement-breakpoint
CREATE INDEX "game_feedback_author_idx" ON "game_feedback" USING btree ("author_id");--> statement-breakpoint
CREATE INDEX "game_feedback_votes_feedback_idx" ON "game_feedback_votes" USING btree ("feedback_id");--> statement-breakpoint
CREATE INDEX "game_reviews_user_idx" ON "game_reviews" USING btree ("user_id");--> statement-breakpoint
CREATE INDEX "game_upvotes_game_idx" ON "game_upvotes" USING btree ("game_id");--> statement-breakpoint
CREATE INDEX "games_recent_idx" ON "games" USING btree ("moderation_status","created_at" DESC NULLS LAST);--> statement-breakpoint
CREATE INDEX "games_rating_idx" ON "games" USING btree ("moderation_status","avg_rating" DESC NULLS LAST,"ratings_count" DESC NULLS LAST);--> statement-breakpoint
CREATE INDEX "games_upvotes_idx" ON "games" USING btree ("moderation_status","upvotes_count" DESC NULLS LAST);--> statement-breakpoint
CREATE INDEX "games_author_idx" ON "games" USING btree ("author_id");--> statement-breakpoint
CREATE INDEX "games_genre_idx" ON "games" USING gin ("genre");--> statement-breakpoint
CREATE INDEX "games_platforms_idx" ON "games" USING gin ("platforms");--> statement-breakpoint
CREATE INDEX "games_search_idx" ON "games" USING gin ("search");--> statement-breakpoint
CREATE INDEX "rate_limits_reset_idx" ON "rate_limits" USING btree ("reset_at");--> statement-breakpoint
CREATE INDEX "reports_status_idx" ON "reports" USING btree ("status","created_at");--> statement-breakpoint
CREATE INDEX "reports_target_idx" ON "reports" USING btree ("target_type","target_id");--> statement-breakpoint
CREATE UNIQUE INDEX "reports_open_key" ON "reports" USING btree ("reporter_id","target_type","target_id") WHERE "reports"."status" = 'OPEN';--> statement-breakpoint
CREATE INDEX "sessions_user_idx" ON "sessions" USING btree ("user_id");--> statement-breakpoint
CREATE INDEX "sessions_expires_idx" ON "sessions" USING btree ("expires_at");--> statement-breakpoint
CREATE UNIQUE INDEX "users_username_key" ON "users" USING btree (lower("username"));--> statement-breakpoint
CREATE UNIQUE INDEX "users_email_key" ON "users" USING btree (lower("email"));