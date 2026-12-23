CREATE TYPE "PreferredTimeOfDay" AS ENUM ('ANYTIME', 'MORNING', 'AFTERNOON');

ALTER TABLE "Subject" ADD COLUMN "preferredTimeOfDay" "PreferredTimeOfDay" NOT NULL DEFAULT 'ANYTIME';
