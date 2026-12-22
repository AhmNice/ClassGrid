-- DropIndex
DROP INDEX "TimetableGeneration_status_idx";

-- CreateIndex
CREATE INDEX "TimetableGeneration_status_createdAt_idx" ON "TimetableGeneration"("status", "createdAt");
