import { generateLessonUnits } from "@/service/generator/helper/generate-lesson-units.js";
import { makeTeachingAssignment } from "../../test-utils.js";
const expectLessonMetadata = (lessons, assignment, maxPeriodsPerDay) => {
    for (const lesson of lessons) {
        expect(lesson).toEqual(expect.objectContaining({
            assignmentId: assignment.id,
            subjectId: assignment.subjectId,
            teacherId: assignment.teacherId,
            classArmId: assignment.classArmId,
            maxPeriodsPerDay,
            periodsPerWeek: assignment.periodsPerWeek,
        }));
    }
};
describe("generateLessonUnits", () => {
    it("creates one single-period lesson unit per weekly period", () => {
        const assignment = makeTeachingAssignment({ periodsPerWeek: 5 });
        const lessonUnits = generateLessonUnits([assignment], 4);
        expect(lessonUnits).toHaveLength(5);
        expect(lessonUnits.map((unit) => unit.id)).toEqual([
            "assignment-1-single-0",
            "assignment-1-single-1",
            "assignment-1-single-2",
            "assignment-1-single-3",
            "assignment-1-single-4",
        ]);
        expect(lessonUnits.every((unit) => unit.duration === 1)).toBe(true);
        expectLessonMetadata(lessonUnits, assignment, 4);
    });
    it("creates a double-period unit and units for the remaining weekly periods", () => {
        const assignment = makeTeachingAssignment({
            periodsPerWeek: 5,
            requiresDoublePeriod: true,
            maxPeriodsPerDay: 3,
        });
        const lessonUnits = generateLessonUnits([assignment], 4);
        expect(lessonUnits).toHaveLength(4);
        expect(lessonUnits.map((unit) => unit.duration)).toEqual([2, 1, 1, 1]);
        expect(lessonUnits.map((unit) => unit.id)).toEqual([
            "assignment-1-double",
            "assignment-1-single-0",
            "assignment-1-single-1",
            "assignment-1-single-2",
        ]);
        expectLessonMetadata(lessonUnits, assignment, 3);
        expect(lessonUnits.reduce((periods, unit) => periods + unit.duration, 0)).toBe(assignment.periodsPerWeek);
    });
    it("uses the default daily limit when the assignment has no override", () => {
        const assignment = makeTeachingAssignment({
            periodsPerWeek: 4,
            maxPeriodsPerDay: null,
        });
        const lessonUnits = generateLessonUnits([assignment], 6);
        expect(lessonUnits).toHaveLength(4);
        expect(lessonUnits.every((unit) => unit.duration === 1)).toBe(true);
        expectLessonMetadata(lessonUnits, assignment, 6);
    });
    it("returns no lesson units for an empty assignment list", () => {
        expect(generateLessonUnits([], 4)).toEqual([]);
    });
    it("skips inactive teaching assignments", () => {
        const assignment = makeTeachingAssignment({
            isActive: false,
        });
        const lessonUnits = generateLessonUnits([assignment], 2);
        expect(lessonUnits).toHaveLength(0);
    });
    it("skips inactive teaching assignments", () => {
        const assignment = makeTeachingAssignment({
            isActive: false,
        });
        const lessonUnits = generateLessonUnits([assignment], 2);
        expect(lessonUnits).toHaveLength(0);
    });
});
