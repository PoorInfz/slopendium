CREATE TABLE "uploads" (
	"url" text PRIMARY KEY NOT NULL,
	"user_id" uuid NOT NULL,
	"game_id" uuid,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
ALTER TABLE "ai_proposals" ADD COLUMN "remix_of_game_id" uuid;--> statement-breakpoint
ALTER TABLE "games" ADD COLUMN "creator_x" text;--> statement-breakpoint
ALTER TABLE "games" ADD COLUMN "vibe_stack" text[] DEFAULT '{}'::text[] NOT NULL;--> statement-breakpoint
ALTER TABLE "games" ADD COLUMN "vibe_log_md" text;--> statement-breakpoint
ALTER TABLE "games" ADD COLUMN "seed_prompt" text;--> statement-breakpoint
ALTER TABLE "games" ADD COLUMN "remix_of_proposal_id" uuid;--> statement-breakpoint
ALTER TABLE "users" ADD COLUMN "x_handle" text;--> statement-breakpoint
ALTER TABLE "uploads" ADD CONSTRAINT "uploads_user_id_users_id_fk" FOREIGN KEY ("user_id") REFERENCES "public"."users"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "uploads" ADD CONSTRAINT "uploads_game_id_games_id_fk" FOREIGN KEY ("game_id") REFERENCES "public"."games"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
CREATE INDEX "uploads_game_idx" ON "uploads" USING btree ("game_id");--> statement-breakpoint
CREATE INDEX "uploads_orphans_idx" ON "uploads" USING btree ("created_at") WHERE "uploads"."game_id" is null;--> statement-breakpoint
ALTER TABLE "ai_proposals" ADD CONSTRAINT "ai_proposals_remix_of_game_id_games_id_fk" FOREIGN KEY ("remix_of_game_id") REFERENCES "public"."games"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "games" ADD CONSTRAINT "games_remix_of_proposal_id_ai_proposals_id_fk" FOREIGN KEY ("remix_of_proposal_id") REFERENCES "public"."ai_proposals"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
CREATE INDEX "ai_proposals_remix_idx" ON "ai_proposals" USING btree ("remix_of_game_id");--> statement-breakpoint
CREATE INDEX "games_vibe_stack_idx" ON "games" USING gin ("vibe_stack");--> statement-breakpoint
CREATE INDEX "games_remix_idx" ON "games" USING btree ("remix_of_proposal_id");--> statement-breakpoint
-- The generated column is recreated to include vibe_stack, and its index with it.
ALTER TABLE "games" drop column "search";--> statement-breakpoint
ALTER TABLE "games" ADD COLUMN "search" "tsvector" GENERATED ALWAYS AS (
        setweight(to_tsvector('simple', search_text(array["games"."title"])), 'A') ||
        setweight(to_tsvector('simple', search_text("games"."tags" || "games"."genre" || "games"."vibe_stack" || array["games"."engine"])), 'B') ||
        setweight(to_tsvector('simple', search_text(array["games"."summary"])), 'C')) STORED;--> statement-breakpoint
CREATE INDEX "games_search_idx" ON "games" USING gin ("search");
