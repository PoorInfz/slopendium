CREATE TABLE "repo_stats" (
	"repo_url" text PRIMARY KEY NOT NULL,
	"data" jsonb,
	"checked_at" timestamp with time zone NOT NULL
);
--> statement-breakpoint
ALTER TABLE "games" DROP CONSTRAINT "games_counters";--> statement-breakpoint
ALTER TABLE "games" ADD COLUMN "plays_count" integer DEFAULT 0 NOT NULL;--> statement-breakpoint
CREATE INDEX "games_plays_idx" ON "games" USING btree ("moderation_status","plays_count" DESC NULLS LAST);--> statement-breakpoint
ALTER TABLE "games" ADD CONSTRAINT "games_counters" CHECK ("games"."ratings_count" >= 0 and "games"."upvotes_count" >= 0 and "games"."plays_count" >= 0);