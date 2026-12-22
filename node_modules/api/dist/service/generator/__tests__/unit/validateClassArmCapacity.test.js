import { validateClassArmCapacity } from "@/service/generator/constraints/class-arm-capacity.js";
import { makeSlots, makeTeachingAssignment } from "../../test-utils.js";
describe("Validate class arm required periods per week", () => {
    const assignment1 = makeTeachingAssignment();
    const assignment2 = makeTeachingAssignment({
        id: "assignment-2",
        subjectId: "subject-2",
        teacherId: "teacher-2",
        classArmId: "class-2",
    });
    const assignment3 = makeTeachingAssignment({
        id: "assignment-3",
        subjectId: "subject-3",
        teacherId: "teacher-3",
        classArmId: "class-2",
    });
    it("should validate multiple class arms when their required periods are within capacity", () => {
        const assignments = [assignment1, assignment2, assignment3];
        const slots = makeSlots(10);
        expect(() => validateClassArmCapacity(assignments, slots)).not.toThrow();
    });
    it("should allow a class arm whose required periods exactly equal available slots", () => {
        const assignments = [
            makeTeachingAssignment({ periodsPerWeek: 3 }),
            makeTeachingAssignment({
                id: "assignment-2",
                subjectId: "subject-2",
                periodsPerWeek: 2,
            }),
        ];
        const slots = makeSlots(5);
        expect(() => validateClassArmCapacity(assignments, slots)).not.toThrow();
    });
    it("should throw when a class arm requires more periods than available slots", () => {
        const assignments = [
            assignment1,
            { ...assignment2, classArmName: "JSS 1 Blue" },
            { ...assignment3, classArmName: "JSS 1 Blue" },
        ];
        const slots = makeSlots(5);
        expect(() => validateClassArmCapacity(assignments, slots)).toThrow("Class arm JSS 1 Blue requires 6 periods, but only 5 slots are available.");
    });
    it("should ignore inactive assignments when validating class arm capacity", () => {
        const assignments = [
            makeTeachingAssignment({
                periodsPerWeek: 3,
                isActive: true,
            }),
            makeTeachingAssignment({
                id: "assignment-2",
                periodsPerWeek: 5,
                isActive: false,
            }),
        ];
        const slots = makeSlots(3);
        expect(() => validateClassArmCapacity(assignments, slots)).not.toThrow();
    });
});
