-- CreateEnum
CREATE TYPE "RestrictedTimeOfDay" AS ENUM ('NONE', 'MORNING', 'AFTERNOON');

-- AlterTable
ALTER TABLE "Subject" ADD COLUMN     "restrictedTimeOfDay" "RestrictedTimeOfDay" NOT NULL DEFAULT 'NONE';
