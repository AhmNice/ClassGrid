-- AlterTable
ALTER TABLE "TimetableConfig" ADD COLUMN     "afternoonStartTime" TEXT NOT NULL DEFAULT '12:00',
ADD COLUMN     "morningStartTime" TEXT NOT NULL DEFAULT '08:00';
