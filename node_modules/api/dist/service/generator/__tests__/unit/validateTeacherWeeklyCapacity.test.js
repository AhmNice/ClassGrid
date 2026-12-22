import { validateTeacherWeeklyCapacity } from "@/service/generator/helper/validate-teacher-weeklyCapacity.js";
import { makeTeachingAssignment } from "../../test-utils.js";
describe("Validate teacher weekly capacity", () => {
    const assignment1 = makeTeachingAssignment({
        periodsPerWeek: 5,
        teacherId: "teacher-1",
    });
    const assignment2 = makeTeachingAssignment({
        id: "assignment-2",
        teacherId: "teacher-2",
        periodsPerWeek: 3,
    });
    const assignment3 = makeTeachingAssignment({
        id: "assignment-3",
        teacherId: "teacher-2",
        periodsPerWeek: 4,
    });
    const assignment4 = makeTeachingAssignment({
        id: "assignment-4",
        teacherId: "teacher-1",
        periodsPerWeek: 3,
    });
    const assignments = [assignment1, assignment2, assignment3, assignment4];
    it("should validate teacher weekly capacity when within limits", () => {
        expect(() => validateTeacherWeeklyCapacity(assignments, 10)).not.toThrow();
    });
    it("should allow a teacher whose required periods exactly equal the maximum", () => {
        const equalityAssignments = [
            makeTeachingAssignment({
                teacherId: "teacher-1",
                periodsPerWeek: 5,
            }),
            makeTeachingAssignment({
                id: "assignment-2",
                teacherId: "teacher-1",
                periodsPerWeek: 5,
            }),
        ];
        expect(() => validateTeacherWeeklyCapacity(equalityAssignments, 10)).not.toThrow();
    });
    it("should not reject separate assignments just because their combined load exceeds the maximum", () => {
        expect(() => validateTeacherWeeklyCapacity(assignments, 7)).not.toThrow();
    });
    it("should throw when an individual assignment exceeds the teacher maximum", () => {
        const oversizedAssignment = makeTeachingAssignment({
            id: "assignment-oversized",
            teacherId: "teacher-1",
            periodsPerWeek: 8,
        });
        expect(() => validateTeacherWeeklyCapacity([oversizedAssignment], 7)).toThrow("Assignment assignment-oversized requires 8 periods per week, but the teacher maximum is 7.");
    });
    it("should ignore inactive assignments when validating teacher weekly capacity", () => {
        const inactiveAssignment = makeTeachingAssignment({
            id: "assignment-5",
            teacherId: "teacher-1",
            periodsPerWeek: 10,
            isActive: false,
        });
        const assignmentsWithInactive = [...assignments, inactiveAssignment];
        expect(() => validateTeacherWeeklyCapacity(assignmentsWithInactive, 10)).not.toThrow();
    });
});
