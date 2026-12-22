import { makeDoubleSlots, makeTeachingAssignment, } from "@/service/generator/test-utils.js";
import { validateDoublePeriodCapacity } from "@/service/generator/helper/validate-double-period-capacity.js";
describe("Validate double period capacity", () => {
    const assignment1 = makeTeachingAssignment({
        id: "assignment-1",
        periodsPerWeek: 4,
        classArmId: "class-1",
        requiresDoublePeriod: true,
    });
    const assignment2 = makeTeachingAssignment({
        id: "assignment-2",
        periodsPerWeek: 2,
        classArmId: "class-2",
        requiresDoublePeriod: true,
    });
    const assignment3 = makeTeachingAssignment({
        id: "assignment-3",
        periodsPerWeek: 3,
        classArmId: "class-1",
        requiresDoublePeriod: true,
        isActive: true,
    });
    const assignment4 = makeTeachingAssignment({
        id: "assignment-4",
        periodsPerWeek: 2,
        classArmId: "class-1",
        requiresDoublePeriod: true,
    });
    const availableDoubleSlots = makeDoubleSlots(2);
    it("should validate when the total required double periods are within available double slots", () => {
        const assignments = [assignment1, assignment2];
        expect(() => validateDoublePeriodCapacity(assignments, availableDoubleSlots)).not.toThrow();
    });
    it("should throw an error when the total required double periods exceed available double slots", () => {
        const assignments = [
            { ...assignment1, classArmName: "JSS 1 Blue" },
            { ...assignment3, classArmName: "JSS 1 Blue" },
            assignment2,
            { ...assignment4, classArmName: "JSS 1 Blue" },
        ];
        expect(() => validateDoublePeriodCapacity(assignments, availableDoubleSlots)).toThrow("Class arm JSS 1 Blue requires 3 double periods, but only 2 double slots are available.");
    });
    it("should ignore inactive assignments and validate only active ones", () => {
        const inactiveAssignment = makeTeachingAssignment({
            id: "assignment-5",
            periodsPerWeek: 2,
            classArmId: "class-1",
            requiresDoublePeriod: true,
            isActive: false,
        });
        const assignments = [assignment1, assignment3, inactiveAssignment];
        expect(() => validateDoublePeriodCapacity(assignments, availableDoubleSlots)).not.toThrow();
    });
    it("should validate classArm requiring 2 double periods against 2 available double slots", () => {
        const assignments = [assignment3, assignment4];
        expect(() => validateDoublePeriodCapacity(assignments, availableDoubleSlots)).not.toThrow();
    });
    it("should not throw an error when there are no assignments requiring double periods", () => {
        const assignments = [];
        expect(() => validateDoublePeriodCapacity(assignments, availableDoubleSlots)).not.toThrow();
    });
});
