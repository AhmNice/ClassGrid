ALTER TABLE "TimetableEntry"
DROP CONSTRAINT "TimetableEntry_assignmentId_teacherId_classArmId_fkey";

ALTER TABLE "TimetableEntry"
ADD CONSTRAINT "TimetableEntry_assignmentId_teacherId_classArmId_fkey"
FOREIGN KEY ("assignmentId", "teacherId", "classArmId")
REFERENCES "TeachingAssignment"("id", "teacherId", "classArmId")
ON DELETE RESTRICT
ON UPDATE NO ACTION
DEFERRABLE INITIALLY IMMEDIATE;
