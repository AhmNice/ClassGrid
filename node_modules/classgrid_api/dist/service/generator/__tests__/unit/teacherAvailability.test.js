import { hasTeacherUnavailablePeriod } from "@/service/generator/constraints/hard.constraints.js";
describe("hasTeacherUnavailablePeriod", () => {
    const availability = [
        {
            teacherId: "teacher-1",
            dayOfWeek: "MONDAY",
            periodId: "period-1",
            status: "UNAVAILABLE",
        },
        {
            teacherId: "teacher-1",
            dayOfWeek: "TUESDAY",
            periodId: "period-2",
            status: "PREFERRED",
        },
    ];
    it("returns true when the teacher is unavailable for a candidate period", () => {
        expect(hasTeacherUnavailablePeriod({
            availability,
            teacherId: "teacher-1",
            day: "MONDAY",
            periodIds: ["period-1"],
        })).toBe(true);
    });
    it("returns true when any period in a multi-period candidate is unavailable", () => {
        expect(hasTeacherUnavailablePeriod({
            availability,
            teacherId: "teacher-1",
            day: "MONDAY",
            periodIds: ["period-2", "period-1"],
        })).toBe(true);
    });
    it("returns false when the unavailable period belongs to another teacher", () => {
        expect(hasTeacherUnavailablePeriod({
            availability,
            teacherId: "teacher-2",
            day: "MONDAY",
            periodIds: ["period-1"],
        })).toBe(false);
    });
    it("returns false when the unavailable period is on another day", () => {
        expect(hasTeacherUnavailablePeriod({
            availability,
            teacherId: "teacher-1",
            day: "TUESDAY",
            periodIds: ["period-1"],
        })).toBe(false);
    });
    it("does not treat a preferred period as unavailable", () => {
        expect(hasTeacherUnavailablePeriod({
            availability,
            teacherId: "teacher-1",
            day: "TUESDAY",
            periodIds: ["period-2"],
        })).toBe(false);
    });
    it("returns false when availability has no matching unavailable entry", () => {
        expect(hasTeacherUnavailablePeriod({
            availability: [],
            teacherId: "teacher-1",
            day: "MONDAY",
            periodIds: ["period-1"],
        })).toBe(false);
    });
});
