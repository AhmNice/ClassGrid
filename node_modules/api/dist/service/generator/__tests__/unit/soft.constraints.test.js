import { countPreferredPeriods } from "@/service/generator/constraints/soft.constraints.js";
describe("countPreferredPeriods", () => {
    const availability = [
        {
            teacherId: "teacher-1",
            dayOfWeek: "MONDAY",
            periodId: "period-1",
            status: "PREFERRED",
        },
        {
            teacherId: "teacher-1",
            dayOfWeek: "MONDAY",
            periodId: "period-2",
            status: "PREFERRED",
        },
        {
            teacherId: "teacher-1",
            dayOfWeek: "TUESDAY",
            periodId: "period-3",
            status: "PREFERRED",
        },
        {
            teacherId: "teacher-1",
            dayOfWeek: "MONDAY",
            periodId: "period-4",
            status: "UNAVAILABLE",
        },
    ];
    it("returns 1 when a candidate period is preferred by the teacher on that day", () => {
        expect(countPreferredPeriods({
            availability,
            teacherId: "teacher-1",
            day: "MONDAY",
            periodIds: ["period-1"],
        })).toBe(1);
    });
    it("returns one binary reward when multiple periods in a double slot are preferred", () => {
        expect(countPreferredPeriods({
            availability,
            teacherId: "teacher-1",
            day: "MONDAY",
            periodIds: ["period-1", "period-2"],
        })).toBe(1);
    });
    it("returns 1 when any period in a candidate slot is preferred", () => {
        expect(countPreferredPeriods({
            availability,
            teacherId: "teacher-1",
            day: "MONDAY",
            periodIds: ["period-2", "period-4"],
        })).toBe(1);
    });
    it("returns 0 when the matching period is unavailable rather than preferred", () => {
        expect(countPreferredPeriods({
            availability,
            teacherId: "teacher-1",
            day: "MONDAY",
            periodIds: ["period-4"],
        })).toBe(0);
    });
    it("returns 0 when the record belongs to another teacher", () => {
        expect(countPreferredPeriods({
            availability,
            teacherId: "teacher-2",
            day: "MONDAY",
            periodIds: ["period-1"],
        })).toBe(0);
    });
    it("returns 0 when the preferred period is on another day", () => {
        expect(countPreferredPeriods({
            availability,
            teacherId: "teacher-1",
            day: "TUESDAY",
            periodIds: ["period-1"],
        })).toBe(0);
    });
    it("returns 0 when none of the candidate periods is preferred", () => {
        expect(countPreferredPeriods({
            availability,
            teacherId: "teacher-1",
            day: "MONDAY",
            periodIds: ["period-5"],
        })).toBe(0);
    });
    it("returns 0 when availability is empty", () => {
        expect(countPreferredPeriods({
            availability: [],
            teacherId: "teacher-1",
            day: "MONDAY",
            periodIds: ["period-1"],
        })).toBe(0);
    });
});
