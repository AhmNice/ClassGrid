BEGIN;

CREATE INDEX "ClassLevelSubject_schoolId_idx" ON "ClassLevelSubject"("schoolId");
CREATE INDEX "TeacherSubject_schoolId_idx" ON "TeacherSubject"("schoolId");

ALTER TABLE "ClassLevelSubject"
  ADD CONSTRAINT "ClassLevelSubject_schoolId_fkey"
  FOREIGN KEY ("schoolId") REFERENCES "School"("id")
  ON DELETE CASCADE ON UPDATE CASCADE;

ALTER TABLE "TeacherSubject"
  ADD CONSTRAINT "TeacherSubject_schoolId_fkey"
  FOREIGN KEY ("schoolId") REFERENCES "School"("id")
  ON DELETE CASCADE ON UPDATE CASCADE;

ALTER TABLE "Period"
  DROP CONSTRAINT "Period_periodScheduleId_fkey";

ALTER TABLE "PeriodSchedule"
  RENAME COLUMN "scheduleId" TO "id";

ALTER TABLE "Period"
  ADD CONSTRAINT "Period_periodScheduleId_fkey"
  FOREIGN KEY ("periodScheduleId") REFERENCES "PeriodSchedule"("id")
  ON DELETE SET NULL ON UPDATE CASCADE;

ALTER TABLE "TeacherAvailability"
  DROP CONSTRAINT "TeacherAvailability_periodId_fkey";

ALTER TABLE "TeacherAvailability"
  ADD CONSTRAINT "TeacherAvailability_periodId_fkey"
  FOREIGN KEY ("periodId") REFERENCES "Period"("id")
  ON DELETE CASCADE ON UPDATE CASCADE;

ALTER TABLE "SessionToken"
  ALTER COLUMN "id" TYPE UUID USING "id"::uuid;

COMMIT;
