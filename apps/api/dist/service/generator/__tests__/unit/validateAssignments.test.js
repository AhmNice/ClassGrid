import { makeTeachingAssignment } from "@/service/generator/test-utils.js";
import { validateAssignments } from "@/service/generator/helper/validate-assignments.js";
describe("validateAssignments", () => {
    it("rejects an invalid default daily limit", () => {
        expect(() => validateAssignments({ assignments: [], defaultMaxPeriodsPerDay: 0 })).toThrow("Invalid defaultMaxPeriodsPerDay");
    });
    it("rejects a non-integer default daily limit", () => {
        expect(() => validateAssignments({ assignments: [], defaultMaxPeriodsPerDay: 1.5 })).toThrow("Invalid defaultMaxPeriodsPerDay");
    });
    it("rejects a double-period assignment with fewer than two weekly periods", () => {
        const assignment = makeTeachingAssignment({
            periodsPerWeek: 1,
            requiresDoublePeriod: true,
        });
        expect(() => validateAssignments({
            assignments: [assignment],
            defaultMaxPeriodsPerDay: 4,
        })).toThrow("requires a double period but has fewer than 2 periods per week");
    });
    it("rejects a double-period assignment with a daily limit below two", () => {
        const assignment = makeTeachingAssignment({
            periodsPerWeek: 4, // ensure the weekly-period check passes first
            requiresDoublePeriod: true,
            maxPeriodsPerDay: 1,
        });
        expect(() => validateAssignments({
            assignments: [assignment],
            defaultMaxPeriodsPerDay: 4,
        })).toThrow("daily limit is less than 2");
    });
    it("rejects an assignment with invalid periodsPerWeek", () => {
        const assignment = makeTeachingAssignment({ periodsPerWeek: 0 });
        expect(() => validateAssignments({
            assignments: [assignment],
            defaultMaxPeriodsPerDay: 4,
        })).toThrow("invalid periodsPerWeek");
    });
    it("rejects an assignment with an invalid explicit maxPeriodsPerDay", () => {
        const assignment = makeTeachingAssignment({ maxPeriodsPerDay: 0 });
        expect(() => validateAssignments({
            assignments: [assignment],
            defaultMaxPeriodsPerDay: 4,
        })).toThrow("invalid maxPeriodsPerDay");
    });
    it("accepts valid assignments", () => {
        const assignment = makeTeachingAssignment({
            periodsPerWeek: 4,
            requiresDoublePeriod: true,
        });
        expect(() => validateAssignments({
            assignments: [assignment],
            defaultMaxPeriodsPerDay: 4,
        })).not.toThrow();
    });
});
