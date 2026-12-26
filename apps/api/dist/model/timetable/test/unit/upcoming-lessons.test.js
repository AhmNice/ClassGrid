import { getSchoolClock } from "../../../../utils/dateHelper.js";
import { groupUpcomingLessons, } from "../../upcoming-lessons.js";
const classArms = [
    { id: "arm-a", name: "A", classLevelName: "JSS 1" },
    { id: "arm-b", name: "B", classLevelName: "JSS 2" },
];
const lesson = (id, classArmId = "arm-a", startTime = "08:00", endTime = "08:40", kind = "LESSON") => ({
    id,
    classArmId,
    startTime,
    endTime,
    kind,
    subjectName: id,
    teacherName: "A. Teacher",
    roomName: null,
});
describe("groupUpcomingLessons", () => {
    it("groups lessons by class arm and sorts them chronologically", () => {
        const result = groupUpcomingLessons(classArms, [
            lesson("late", "arm-a", "10:00", "10:40"),
            lesson("other-class", "arm-b", "09:00", "09:40"),
            lesson("early", "arm-a", "08:00", "08:40"),
        ], "07:30");
        expect(result.map((group) => group.name)).toEqual(["JSS 1 A", "JSS 2 B"]);
        expect(result[0].lessons.map((item) => item.id)).toEqual(["early", "late"]);
        expect(result[1].lessons.map((item) => item.id)).toEqual(["other-class"]);
    });
    it("excludes ended lessons and includes the lesson in progress", () => {
        const result = groupUpcomingLessons([classArms[0]], [
            lesson("ended", "arm-a", "08:00", "08:40"),
            lesson("ongoing", "arm-a", "09:20", "10:00"),
            lesson("upcoming", "arm-a", "10:00", "10:40"),
        ], "09:35");
        expect(result[0].lessons.map((item) => item.id)).toEqual([
            "ongoing",
            "upcoming",
        ]);
        expect(result[0].lessons[0].status).toBe("IN_PROGRESS");
        expect(result[0].lessons[1].status).toBe("UPCOMING");
    });
    it("limits each class arm to four lessons and keeps fewer than four", () => {
        const result = groupUpcomingLessons(classArms, [
            ...Array.from({ length: 5 }, (_, index) => {
                const hour = String(8 + index).padStart(2, "0");
                return lesson(`a-${index}`, "arm-a", `${hour}:00`, `${hour}:40`);
            }),
            lesson("b-1", "arm-b", "11:00", "11:40"),
            lesson("b-2", "arm-b", "12:00", "12:40"),
        ], "07:00");
        expect(result[0].lessons).toHaveLength(4);
        expect(result[1].lessons.map((item) => item.id)).toEqual(["b-1", "b-2"]);
    });
    it("excludes break periods and identifies arms without remaining lessons", () => {
        const result = groupUpcomingLessons(classArms, [
            lesson("break", "arm-a", "10:00", "10:20", "BREAK"),
            lesson("ended", "arm-a", "08:00", "08:40"),
        ], "09:00");
        expect(result[0].lessons).toEqual([]);
        expect(result[0].status).toBe("NO_REMAINING_LESSONS");
        expect(result[1].lessons).toEqual([]);
        expect(result[1].status).toBe("NO_LESSONS_TODAY");
    });
    it("returns empty lesson groups for an empty schedule", () => {
        expect(groupUpcomingLessons(classArms, [], "09:00")).toEqual([
            {
                id: "arm-a",
                name: "JSS 1 A",
                status: "NO_LESSONS_TODAY",
                lessons: [],
            },
            {
                id: "arm-b",
                name: "JSS 2 B",
                status: "NO_LESSONS_TODAY",
                lessons: [],
            },
        ]);
    });
});
describe("getSchoolClock", () => {
    it("resolves the current school date and time in the configured timezone", () => {
        const clock = getSchoolClock(new Date("2026-12-26T02:00:00.000Z"), "America/Los_Angeles");
        expect(clock.date).toBe("2026-12-25");
        expect(clock.dayOfWeek).toBe("FRIDAY");
        expect(clock.time).toBe("18:00");
        expect(clock.timeZone).toBe("America/Los_Angeles");
    });
});
