CREATE TABLE "whatsapp_config" (
	"id" serial PRIMARY KEY NOT NULL,
	"phone_number_id" text NOT NULL,
	"user_id" text NOT NULL,
	"access_token" text,
	"created_at" timestamp DEFAULT now(),
	CONSTRAINT "whatsapp_config_phone_number_id_unique" UNIQUE("phone_number_id")
);
--> statement-breakpoint
ALTER TABLE "whatsapp_conversations" ADD COLUMN "user_id" text;