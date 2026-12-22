DO $$
BEGIN
    IF EXISTS (
        SELECT 1
        FROM "AcademicTrackSubject"
        GROUP BY "schoolId", "subjectId"
        HAVING COUNT(*) > 1
    ) THEN
        RAISE EXCEPTION
            'Cannot migrate AcademicTrackSubject: subjects assigned to multiple tracks must be resolved first';
    END IF;

    IF EXISTS (
        SELECT 1
        FROM "AcademicTrackSubject" AS assignment
        JOIN "Subject" AS subject
          ON subject."schoolId" = assignment."schoolId"
         AND subject."id" = assignment."subjectId"
        WHERE subject."classStage" @> ARRAY['JSS'::"ClassStage"]
    ) THEN
        RAISE EXCEPTION
            'Cannot migrate AcademicTrackSubject: JSS subjects assigned to tracks must be resolved first';
    END IF;
END $$;

ALTER TABLE "Subject"
    ADD COLUMN "academicTrackId" UUID;

UPDATE "Subject" AS subject
SET "academicTrackId" = assignment."academicTrackId"
FROM "AcademicTrackSubject" AS assignment
WHERE assignment."schoolId" = subject."schoolId"
  AND assignment."subjectId" = subject."id";

ALTER TABLE "Subject"
    ADD CONSTRAINT "Subject_academicTrackId_schoolId_fkey"
        FOREIGN KEY ("academicTrackId", "schoolId")
        REFERENCES "AcademicTrack"("id", "schoolId")
        ON DELETE RESTRICT ON UPDATE CASCADE,
    ADD CONSTRAINT "Subject_no_track_for_jss_check"
        CHECK (
            NOT (
                "classStage" @> ARRAY['JSS'::"ClassStage"]
                AND "academicTrackId" IS NOT NULL
            )
        );

CREATE INDEX "Subject_academicTrackId_schoolId_idx"
    ON "Subject"("academicTrackId", "schoolId");

DROP TABLE "AcademicTrackSubject";
