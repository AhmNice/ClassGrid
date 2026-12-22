-- CreateTable
CREATE TABLE "SubjectCatalogue" (
    "id" UUID NOT NULL,
    "name" TEXT NOT NULL,
    "code" TEXT,
    "stage" "ClassStage" NOT NULL,
    "suggestedTrack" TEXT,
    "description" TEXT,
    "isActive" BOOLEAN NOT NULL DEFAULT true,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "SubjectCatalogue_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "SubjectCatalogue_stage_isActive_idx" ON "SubjectCatalogue"("stage", "isActive");

-- CreateIndex
CREATE UNIQUE INDEX "SubjectCatalogue_name_stage_key" ON "SubjectCatalogue"("name", "stage");
