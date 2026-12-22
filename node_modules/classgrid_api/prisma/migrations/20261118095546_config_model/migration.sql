-- CreateEnum
CREATE TYPE "GenerationStatus" AS ENUM ('PENDING', 'RUNNING', 'SUCCEEDED', 'FAILED', 'CANCELLED');

-- CreateTable
CREATE TABLE "TimetableGeneration" (
    "id" UUID NOT NULL,
    "sessionId" UUID NOT NULL,
    "timetableId" UUID,
    "status" "GenerationStatus" NOT NULL DEFAULT 'PENDING',
    "startedAt" TIMESTAMP(3),
    "completedAt" TIMESTAMP(3),
    "error" TEXT,
    "seed" INTEGER,
    "nodesExplored" INTEGER,
    "executionTimeMs" INTEGER,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "TimetableGeneration_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "TimetableConfig" (
    "id" UUID NOT NULL,
    "schoolId" UUID NOT NULL,
    "defaultMaxPeriodsPerDay" INTEGER NOT NULL DEFAULT 2,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "TimetableConfig_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "TimetableGeneration_timetableId_key" ON "TimetableGeneration"("timetableId");

-- CreateIndex
CREATE INDEX "TimetableGeneration_sessionId_createdAt_idx" ON "TimetableGeneration"("sessionId", "createdAt");

-- CreateIndex
CREATE INDEX "TimetableGeneration_status_idx" ON "TimetableGeneration"("status");

-- CreateIndex
CREATE UNIQUE INDEX "TimetableConfig_schoolId_key" ON "TimetableConfig"("schoolId");

-- AddForeignKey
ALTER TABLE "TimetableGeneration" ADD CONSTRAINT "TimetableGeneration_sessionId_fkey" FOREIGN KEY ("sessionId") REFERENCES "AcademicSession"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "TimetableGeneration" ADD CONSTRAINT "TimetableGeneration_timetableId_fkey" FOREIGN KEY ("timetableId") REFERENCES "Timetable"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "TimetableConfig" ADD CONSTRAINT "TimetableConfig_schoolId_fkey" FOREIGN KEY ("schoolId") REFERENCES "School"("id") ON DELETE CASCADE ON UPDATE CASCADE;
