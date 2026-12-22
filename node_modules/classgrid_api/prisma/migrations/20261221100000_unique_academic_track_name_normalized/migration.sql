DO $$
BEGIN
    IF EXISTS (
        SELECT 1
        FROM "AcademicTrack"
        GROUP BY "schoolId", LOWER(BTRIM("name"))
        HAVING COUNT(*) > 1
    ) THEN
        RAISE EXCEPTION
            'Cannot add normalized AcademicTrack name uniqueness: resolve case/spacing duplicates within each school first';
    END IF;
END $$;

CREATE UNIQUE INDEX "AcademicTrack_schoolId_normalized_name_key"
    ON "AcademicTrack" ("schoolId", LOWER(BTRIM("name")));