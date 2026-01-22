-- Migration: Retry creation of Teams tables (Force Apply)
-- Created: 2026-01-20

CREATE TABLE IF NOT EXISTS "Teams" (
  "id" SERIAL PRIMARY KEY NOT NULL,
  "name" VARCHAR(255) NOT NULL,
  "ownerId" VARCHAR(255) NOT NULL,
  "maxMembers" INTEGER NOT NULL DEFAULT 5,
  "createdAt" TIMESTAMP DEFAULT NOW() NOT NULL,
  "updatedAt" TIMESTAMP DEFAULT NOW() NOT NULL
);

CREATE INDEX IF NOT EXISTS "Teams_ownerId_idx" ON "Teams" ("ownerId");

CREATE TABLE IF NOT EXISTS "TeamMembers" (
  "id" SERIAL PRIMARY KEY NOT NULL,
  "teamId" INTEGER NOT NULL,
  "userId" VARCHAR(255) NOT NULL,
  "role" VARCHAR(50) NOT NULL DEFAULT 'member',
  "joinedAt" TIMESTAMP DEFAULT NOW() NOT NULL
);

CREATE INDEX IF NOT EXISTS "TeamMembers_teamId_idx" ON "TeamMembers" ("teamId");
CREATE INDEX IF NOT EXISTS "TeamMembers_userId_idx" ON "TeamMembers" ("userId");
