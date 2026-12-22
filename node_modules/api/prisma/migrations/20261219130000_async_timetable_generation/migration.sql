ALTER TABLE "TimetableGeneration"
ADD COLUMN "requestedTermId" UUID,
ADD COLUMN "requestedName" TEXT,
ADD COLUMN "requestedById" UUID;

CREATE INDEX "TimetableGeneration_requestedTermId_idx"
ON "TimetableGeneration"("requestedTermId");

ALTER TABLE "TimetableGeneration"
ADD CONSTRAINT "TimetableGeneration_requestedTermId_fkey"
FOREIGN KEY ("requestedTermId") REFERENCES "Term"("id")
ON DELETE SET NULL ON UPDATE CASCADE;

ALTER TABLE "TimetableGeneration"
ADD CONSTRAINT "TimetableGeneration_requestedById_fkey"
FOREIGN KEY ("requestedById") REFERENCES "User"("id")
ON DELETE SET NULL ON UPDATE CASCADE;
