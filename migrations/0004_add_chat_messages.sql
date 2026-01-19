CREATE TABLE IF NOT EXISTS "ChatMessages" (
	"id" serial PRIMARY KEY NOT NULL,
	"sheetId" varchar(255) NOT NULL,
	"userId" varchar(255) NOT NULL,
	"role" varchar(50) NOT NULL,
	"content" text NOT NULL,
	"createdAt" timestamp DEFAULT now() NOT NULL
);
