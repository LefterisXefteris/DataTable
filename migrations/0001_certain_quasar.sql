CREATE TABLE "whatsapp_conversations" (
	"id" serial PRIMARY KEY NOT NULL,
	"phone_number" text NOT NULL,
	"booking_state" text DEFAULT 'idle',
	"booking_data" jsonb DEFAULT '{}'::jsonb,
	"created_at" timestamp DEFAULT now(),
	"updated_at" timestamp DEFAULT now(),
	CONSTRAINT "whatsapp_conversations_phone_number_unique" UNIQUE("phone_number")
);
--> statement-breakpoint
CREATE TABLE "whatsapp_messages" (
	"id" serial PRIMARY KEY NOT NULL,
	"phone_number" text NOT NULL,
	"role" text NOT NULL,
	"content" text NOT NULL,
	"meta_data" jsonb,
	"created_at" timestamp DEFAULT now()
);
