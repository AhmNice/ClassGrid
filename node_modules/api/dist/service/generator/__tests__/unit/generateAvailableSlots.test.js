import { generateAvailableDoubleSlots, generateAvailableSlots, } from "@/service/generator/helper/generate-available-slots.js";
const periodSchedule = {
    id: "schedule-1",
    applicableDays: ["MONDAY", "TUESDAY"],
    isActive: true,
};
const makePeriod = (overrides = {}) => ({
    id: "period-1",
    name: "Period 1",
    sequence: 1,
    kind: "LESSON",
    startTime: "08:00",
    endTime: "09:00",
    isActive: true,
    periodScheduleId: "schedule-1",
    ...overrides,
});
describe("generateAvailableSlots", () => {
    it("rejects duplicate requested days", () => {
        expect(() => generateAvailableSlots({
            days: ["MONDAY", "MONDAY"],
            periods: [makePeriod()],
            periodSchedules: [periodSchedule],
        })).toThrow("Requested days must be unique.");
    });
    it("returns no slots when a requested day has no active schedule", () => {
        const slots = generateAvailableSlots({
            days: ["WEDNESDAY"],
            periods: [makePeriod()],
            periodSchedules: [periodSchedule],
        });
        expect(slots).toEqual([]);
    });
    it("rejects duplicate active period sequences within the applicable schedule", () => {
        expect(() => generateAvailableSlots({
            days: ["MONDAY"],
            periods: [
                makePeriod(),
                makePeriod({
                    id: "period-duplicate",
                    name: "Period duplicate",
                }),
            ],
            periodSchedules: [periodSchedule],
        })).toThrow("Duplicate active period sequence 1 in schedule schedule-1.");
    });
    it("excludes inactive periods from available slots", () => {
        const slots = generateAvailableSlots({
            days: ["MONDAY"],
            periods: [
                makePeriod(),
                makePeriod({
                    id: "period-inactive",
                    name: "Inactive period",
                    sequence: 2,
                    isActive: false,
                    startTime: "09:00",
                    endTime: "10:00",
                }),
            ],
            periodSchedules: [periodSchedule],
        });
        expect(slots.map((slot) => slot.period.id)).toEqual(["period-1"]);
    });
    it("excludes break periods from available slots", () => {
        const slots = generateAvailableSlots({
            days: ["MONDAY"],
            periods: [
                makePeriod(),
                makePeriod({
                    id: "break-1",
                    name: "Break",
                    kind: "BREAK",
                    sequence: 2,
                    startTime: "09:00",
                    endTime: "09:15",
                }),
                makePeriod({
                    id: "period-2",
                    name: "Period 2",
                    sequence: 3,
                    startTime: "09:15",
                    endTime: "10:15",
                }),
            ],
            periodSchedules: [periodSchedule],
        });
        expect(slots.map((slot) => slot.period.id)).toEqual([
            "period-1",
            "period-2",
        ]);
    });
});
describe("generateAvailableDoubleSlots", () => {
    it("does not form double slots across a sequence gap", () => {
        const slots = generateAvailableSlots({
            days: ["MONDAY"],
            periods: [
                makePeriod(),
                makePeriod({
                    id: "period-3",
                    name: "Period 3",
                    sequence: 3,
                    startTime: "09:00",
                    endTime: "10:00",
                }),
            ],
            periodSchedules: [periodSchedule],
        });
        expect(generateAvailableDoubleSlots(slots)).toEqual([]);
    });
    it("does not form double slots across a clock-time gap", () => {
        const slots = generateAvailableSlots({
            days: ["MONDAY"],
            periods: [
                makePeriod(),
                makePeriod({
                    id: "period-2",
                    name: "Period 2",
                    sequence: 2,
                    startTime: "09:15",
                    endTime: "10:15",
                }),
            ],
            periodSchedules: [periodSchedule],
        });
        expect(generateAvailableDoubleSlots(slots)).toEqual([]);
    });
    it("uses the Friday schedule and generates 30-minute periods", () => {
        const fridaySchedule = {
            id: "friday-schedule",
            applicableDays: ["FRIDAY"],
            isActive: true,
        };
        const slots = generateAvailableSlots({
            days: ["FRIDAY"],
            periods: [
                makePeriod({
                    id: "friday-period-1",
                    sequence: 1,
                    startTime: "08:00",
                    endTime: "08:30",
                    periodScheduleId: "friday-schedule",
                }),
                makePeriod({
                    id: "friday-period-2",
                    sequence: 2,
                    startTime: "08:30",
                    endTime: "09:00",
                    periodScheduleId: "friday-schedule",
                }),
            ],
            periodSchedules: [fridaySchedule],
        });
        expect(slots.map((slot) => slot.period.id)).toEqual([
            "friday-period-1",
            "friday-period-2",
        ]);
    });
    it("does not form double slots across a break period", () => {
        const slots = generateAvailableSlots({
            days: ["MONDAY"],
            periods: [
                makePeriod(),
                makePeriod({
                    id: "break-1",
                    name: "Break",
                    kind: "BREAK",
                    sequence: 2,
                    startTime: "09:00",
                    endTime: "09:15",
                }),
                makePeriod({
                    id: "period-3",
                    name: "Period 3",
                    sequence: 3,
                    startTime: "09:15",
                    endTime: "10:15",
                }),
            ],
            periodSchedules: [periodSchedule],
        });
        expect(generateAvailableDoubleSlots(slots)).toEqual([]);
    });
});
