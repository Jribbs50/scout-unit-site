-- Creates the site_settings table only. Does not insert a row.
-- This repository's full schema is applied with `npx prisma db push`.
-- Use that for a new database. Use this file only to add the table
-- on a database that already has the rest of the schema.

-- CreateEnum
CREATE TYPE "UnitType" AS ENUM ('TROOP', 'PACK');

-- CreateTable
CREATE TABLE "site_settings" (
    "id" TEXT NOT NULL DEFAULT 'default',
    "unit_type" "UnitType" NOT NULL DEFAULT 'TROOP',
    "unit_number" TEXT NOT NULL,
    "city" TEXT NOT NULL DEFAULT '',
    "state" TEXT NOT NULL DEFAULT '',
    "tagline" TEXT NOT NULL DEFAULT 'Adventure. Leadership. Service.',
    "accent_color" TEXT NOT NULL DEFAULT '#16a34a',
    "meeting_schedule" TEXT NOT NULL DEFAULT '',
    "meeting_time" TEXT NOT NULL DEFAULT '',
    "meeting_time_note" TEXT NOT NULL DEFAULT '',
    "meeting_location" TEXT NOT NULL DEFAULT '',
    "meeting_address" TEXT NOT NULL DEFAULT '',
    "leader_title" TEXT NOT NULL DEFAULT 'Scoutmaster',
    "leader_name" TEXT NOT NULL DEFAULT '',
    "council_name" TEXT NOT NULL DEFAULT '',
    "council_url" TEXT NOT NULL DEFAULT '',
    "charter_organization" TEXT NOT NULL DEFAULT '',
    "facebook_group_url" TEXT NOT NULL DEFAULT '',
    "setup_complete" BOOLEAN NOT NULL DEFAULT false,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "site_settings_pkey" PRIMARY KEY ("id")
);
