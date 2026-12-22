CREATE TABLE "AcademicTrack" (
    "id" UUID NOT NULL,
    "schoolId" UUID NOT NULL,
    "name" TEXT NOT NULL,
    "description" TEXT,
    "isActive" BOOLEAN NOT NULL DEFAULT true,
    "isDefault" BOOLEAN NOT NULL DEFAULT false,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "AcademicTrack_pkey" PRIMARY KEY ("id")
);

CREATE UNIQUE INDEX "AcademicTrack_schoolId_name_key"
    ON "AcademicTrack"("schoolId", "name");
CREATE UNIQUE INDEX "AcademicTrack_id_schoolId_key"
    ON "AcademicTrack"("id", "schoolId");
CREATE INDEX "AcademicTrack_schoolId_isActive_idx"
    ON "AcademicTrack"("schoolId", "isActive");

ALTER TABLE "AcademicTrack"
    ADD CONSTRAINT "AcademicTrack_schoolId_fkey"
    FOREIGN KEY ("schoolId") REFERENCES "School"("id")
    ON DELETE RESTRICT ON UPDATE CASCADE;

ALTER TABLE "ClassLevel"
    ADD CONSTRAINT "ClassLevel_id_schoolId_key" UNIQUE ("id", "schoolId");

ALTER TABLE "Subject"
    ADD CONSTRAINT "Subject_schoolId_id_key" UNIQUE ("schoolId", "id");

ALTER TABLE "ClassArm"
    ADD COLUMN "schoolId" UUID,
    ADD COLUMN "academicTrackId" UUID;

UPDATE "ClassArm" AS arm
SET "schoolId" = level."schoolId"
FROM "ClassLevel" AS level
WHERE arm."classLevelId" = level."id";

ALTER TABLE "ClassArm"
    DROP CONSTRAINT IF EXISTS "ClassArm_classLevelId_fkey",
    ALTER COLUMN "schoolId" SET NOT NULL,
    ADD CONSTRAINT "ClassArm_id_schoolId_key" UNIQUE ("id", "schoolId");

ALTER TABLE "ClassArm"
    DROP CONSTRAINT IF EXISTS "ClassArm_classLevelId_fkey",
    ADD CONSTRAINT "ClassArm_schoolId_fkey"
        FOREIGN KEY ("schoolId") REFERENCES "School"("id")
        ON DELETE RESTRICT ON UPDATE CASCADE,
    ADD CONSTRAINT "ClassArm_classLevelId_schoolId_fkey"
        FOREIGN KEY ("classLevelId", "schoolId")
        REFERENCES "ClassLevel"("id", "schoolId")
        ON DELETE RESTRICT ON UPDATE CASCADE,
    ADD CONSTRAINT "ClassArm_academicTrackId_schoolId_fkey"
        FOREIGN KEY ("academicTrackId", "schoolId")
        REFERENCES "AcademicTrack"("id", "schoolId")
        ON DELETE RESTRICT ON UPDATE CASCADE;

CREATE INDEX "ClassArm_schoolId_idx" ON "ClassArm"("schoolId");
CREATE INDEX "ClassArm_academicTrackId_idx" ON "ClassArm"("academicTrackId");

CREATE TABLE "AcademicTrackSubject" (
    "schoolId" UUID NOT NULL,
    "academicTrackId" UUID NOT NULL,
    "subjectId" UUID NOT NULL,

    CONSTRAINT "AcademicTrackSubject_pkey"
        PRIMARY KEY ("schoolId", "academicTrackId", "subjectId")
);

CREATE INDEX "AcademicTrackSubject_schoolId_subjectId_idx"
    ON "AcademicTrackSubject"("schoolId", "subjectId");

ALTER TABLE "AcademicTrackSubject"
    ADD CONSTRAINT "AcademicTrackSubject_schoolId_fkey"
        FOREIGN KEY ("schoolId") REFERENCES "School"("id")
        ON DELETE RESTRICT ON UPDATE CASCADE,
    ADD CONSTRAINT "AcademicTrackSubject_academicTrackId_schoolId_fkey"
        FOREIGN KEY ("academicTrackId", "schoolId")
        REFERENCES "AcademicTrack"("id", "schoolId")
        ON DELETE RESTRICT ON UPDATE CASCADE,
    ADD CONSTRAINT "AcademicTrackSubject_schoolId_subjectId_fkey"
        FOREIGN KEY ("schoolId", "subjectId")
        REFERENCES "Subject"("schoolId", "id")
        ON DELETE CASCADE ON UPDATE CASCADE;

INSERT INTO "AcademicTrack" (
    "id", "schoolId", "name", "description", "isActive", "isDefault", "createdAt", "updatedAt"
)
SELECT
    gen_random_uuid(), school."id", defaults."name", NULL, true, true, CURRENT_TIMESTAMP, CURRENT_TIMESTAMP
FROM "School" AS school
CROSS JOIN (VALUES ('Science'), ('Arts'), ('Commercial')) AS defaults("name")
ON CONFLICT ("schoolId", "name") DO NOTHING;
