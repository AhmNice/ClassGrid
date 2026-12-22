-- AlterTable
ALTER TABLE "TimetableConfig" ADD COLUMN     "defaultMaxConsecutiveBlocks" INTEGER NOT NULL DEFAULT 3,
ADD COLUMN     "defaultMaxTeacherPeriodsPerWeek" INTEGER NOT NULL DEFAULT 25;
