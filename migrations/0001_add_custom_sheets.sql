-- Migration: Add CustomSheets table for flexible AI-extracted data
-- Created: 2026-01-17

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

-- Create index on userId for faster queries
CREATE INDEX IF NOT EXISTS "idx_custom_sheets_user_id" ON "CustomSheets" ("userId");

-- Create index on sheetType for filtering
CREATE INDEX IF NOT EXISTS "idx_custom_sheets_type" ON "CustomSheets" ("sheetType");
