ALTER TABLE "AcademicTrack" ADD COLUMN "catalogueKey" TEXT;

UPDATE "AcademicTrack"
SET "catalogueKey" = LOWER(BTRIM("name"))
WHERE LOWER(BTRIM("name")) IN ('science', 'arts', 'commercial');

CREATE UNIQUE INDEX "AcademicTrack_schoolId_catalogueKey_key"
    ON "AcademicTrack" ("schoolId", "catalogueKey");
