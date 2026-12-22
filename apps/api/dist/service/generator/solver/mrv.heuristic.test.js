import { orderValues } from "./mrv.heuristic.js";
describe("orderValues", () => {
    const period = (id) => ({
        id,
        name: id,
        sequence: Number(id.replace("period-", "")),
        startTime: "08:00",
        endTime: "09:00",
    });
    const slot = (day, periodId) => ({
        day,
        period: period(periodId),
    });
    const lesson = (id, teacherId) => ({
        id,
        assignmentId: `assignment-${id}`,
        subjectId: `subject-${id}`,
        teacherId,
        classArmId: `class-${id}`,
        duration: 1,
        maxPeriodsPerDay: 2,
        periodsPerWeek: 5,
    });
    it("orders the slot that removes fewer remaining options first", () => {
        const targetDomain = {
            lesson: lesson("target", "teacher-1"),
            slots: [slot("MONDAY", "period-1"), slot("TUESDAY", "period-1")],
        };
        const remainingDomains = [
            {
                lesson: lesson("remaining", "teacher-1"),
                slots: [slot("MONDAY", "period-1")],
            },
        ];
        const timetable = [];
        const orderedSlots = orderValues({
            domain: targetDomain,
            remainingDomains,
            timetable,
            availableSlots: targetDomain.slots,
            maxConsecutivePeriods: 3,
            maxTeacherPeriodsPerWeek: 25,
            teacherAvailability: [],
        });
        expect(orderedSlots.map((candidate) => candidate.day)).toEqual([
            "TUESDAY",
            "MONDAY",
        ]);
    });
});
