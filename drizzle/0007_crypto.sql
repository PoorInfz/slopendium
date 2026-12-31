ALTER TABLE "games" ADD COLUMN "crypto" text DEFAULT 'NONE' NOT NULL;--> statement-breakpoint
ALTER TABLE "games" ADD COLUMN "crypto_network" text;--> statement-breakpoint
ALTER TABLE "games" ADD COLUMN "crypto_token" text;--> statement-breakpoint
ALTER TABLE "games" ADD COLUMN "crypto_purpose" text;--> statement-breakpoint
ALTER TABLE "games" ADD COLUMN "crypto_real_value" boolean DEFAULT true NOT NULL;--> statement-breakpoint
ALTER TABLE "games" ADD COLUMN "crypto_flags" text[] DEFAULT '{}'::text[] NOT NULL;--> statement-breakpoint
ALTER TABLE "games" ADD COLUMN "crypto_contract_url" text;--> statement-breakpoint
ALTER TABLE "games" ADD COLUMN "crypto_audit_url" text;