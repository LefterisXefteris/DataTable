CREATE TABLE IF NOT EXISTS "Categories" (
	"CategoryName" varchar(255) PRIMARY KEY NOT NULL
);
--> statement-breakpoint
CREATE TABLE IF NOT EXISTS "ChatMessages" (
	"id" serial PRIMARY KEY NOT NULL,
	"sheetId" varchar(255) NOT NULL,
	"userId" varchar(255) NOT NULL,
	"role" varchar(50) NOT NULL,
	"content" text NOT NULL,
	"createdAt" timestamp DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE IF NOT EXISTS "CustomSheets" (
	"id" serial PRIMARY KEY NOT NULL,
	"userId" varchar(255) NOT NULL,
	"sheetName" varchar(255) NOT NULL,
	"sheetType" varchar(100) DEFAULT 'custom',
	"columns" jsonb NOT NULL,
	"rows" jsonb NOT NULL,
	"metadata" jsonb,
	"createdAt" timestamp DEFAULT now() NOT NULL,
	"updatedAt" timestamp DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE IF NOT EXISTS "__drizzle_migrations" (
	"id" serial PRIMARY KEY NOT NULL,
	"hash" text NOT NULL,
	"created_at" bigint
);
--> statement-breakpoint
CREATE TABLE IF NOT EXISTS "Subscriptions" (
	"id" serial PRIMARY KEY NOT NULL,
	"userId" varchar(255) NOT NULL,
	"stripeCustomerId" varchar(255),
	"stripeSubscriptionId" varchar(255),
	"stripePriceId" varchar(255),
	"stripeCurrentPeriodEnd" timestamp,
	"plan" varchar(50) DEFAULT 'free' NOT NULL,
	"status" varchar(50) DEFAULT 'inactive' NOT NULL,
	"createdAt" timestamp DEFAULT now() NOT NULL,
	"updatedAt" timestamp DEFAULT now() NOT NULL,
	CONSTRAINT "Subscriptions_userId_unique" UNIQUE("userId"),
	CONSTRAINT "Subscriptions_stripeCustomerId_unique" UNIQUE("stripeCustomerId"),
	CONSTRAINT "Subscriptions_stripeSubscriptionId_unique" UNIQUE("stripeSubscriptionId")
);
--> statement-breakpoint
CREATE TABLE IF NOT EXISTS "TableData" (
	"id" serial PRIMARY KEY NOT NULL,
	"itemName" varchar(255) NOT NULL,
	"quantity" double precision NOT NULL,
	"unit" varchar(50) NOT NULL,
	"status" varchar(50) NOT NULL,
	"date" date,
	"categoryName" varchar(255),
	"userId" varchar(255) NOT NULL
);
--> statement-breakpoint
CREATE TABLE IF NOT EXISTS "TeamMembers" (
	"id" serial PRIMARY KEY NOT NULL,
	"teamId" serial NOT NULL,
	"userId" varchar(255) NOT NULL,
	"role" varchar(50) DEFAULT 'member' NOT NULL,
	"joinedAt" timestamp DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE IF NOT EXISTS "Teams" (
	"id" serial PRIMARY KEY NOT NULL,
	"name" varchar(255) NOT NULL,
	"ownerId" varchar(255) NOT NULL,
	"maxMembers" serial NOT NULL,
	"createdAt" timestamp DEFAULT now() NOT NULL,
	"updatedAt" timestamp DEFAULT now() NOT NULL
);
--> statement-breakpoint
DO $$ BEGIN
  ALTER TABLE "TableData" ADD CONSTRAINT "TableData_categoryName_fkey" FOREIGN KEY ("categoryName") REFERENCES "public"."Categories"("CategoryName") ON DELETE no action ON UPDATE no action;
EXCEPTION
  WHEN duplicate_object THEN null;
END $$;
--> statement-breakpoint
CREATE INDEX IF NOT EXISTS "ChatMessages_sheetId_idx" ON "ChatMessages" USING btree ("sheetId");--> statement-breakpoint
CREATE INDEX IF NOT EXISTS "ChatMessages_userId_idx" ON "ChatMessages" USING btree ("userId");--> statement-breakpoint
CREATE INDEX IF NOT EXISTS "ChatMessages_createdAt_idx" ON "ChatMessages" USING btree ("createdAt");--> statement-breakpoint
CREATE INDEX IF NOT EXISTS "CustomSheets_userId_idx" ON "CustomSheets" USING btree ("userId");--> statement-breakpoint
CREATE INDEX IF NOT EXISTS "CustomSheets_updatedAt_idx" ON "CustomSheets" USING btree ("updatedAt");--> statement-breakpoint
CREATE INDEX IF NOT EXISTS "Subscriptions_status_idx" ON "Subscriptions" USING btree ("status");--> statement-breakpoint
CREATE INDEX IF NOT EXISTS "TableData_userId_idx" ON "TableData" USING btree ("userId");--> statement-breakpoint
CREATE INDEX IF NOT EXISTS "TableData_status_idx" ON "TableData" USING btree ("status");--> statement-breakpoint
CREATE INDEX IF NOT EXISTS "TableData_categoryName_idx" ON "TableData" USING btree ("categoryName");--> statement-breakpoint
CREATE INDEX IF NOT EXISTS "TeamMembers_teamId_idx" ON "TeamMembers" USING btree ("teamId");--> statement-breakpoint
CREATE INDEX IF NOT EXISTS "TeamMembers_userId_idx" ON "TeamMembers" USING btree ("userId");--> statement-breakpoint
CREATE INDEX IF NOT EXISTS "Teams_ownerId_idx" ON "Teams" USING btree ("ownerId");