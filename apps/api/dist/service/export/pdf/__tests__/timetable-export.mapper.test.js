import { mapTimetableExport } from "../timetable/timetable-export.mapper.js";
const createInput = () => ({
    timetable: {
        id: "timetable-1",
        name: "First Term Timetable",
        version: 2,
        status: "PUBLISHED",
        publishedAt: new Date("2026-09-01T10:00:00.000Z"),
        term: {
            id: "term-1",
            name: "FIRST",
            session: {
                id: "session-1",
                name: "2026/2027",
                school: {
                    id: "school-1",
                    name: "Example School",
                    logoUrl: "https://example.com/logo.png",
                    address: "Kano, Nigeria",
                    phone: "08012345678",
                    workingDays: ["MONDAY", "TUESDAY"],
                },
            },
        },
    },
    periodSchedules: [
        {
            id: "schedule-1",
            name: "MORNING",
            applicableDays: ["MONDAY", "TUESDAY"],
            periods: [
                {
                    id: "period-1",
                    name: "Period 1",
                    sequence: 1,
                    startTime: "08:00",
                    endTime: "08:40",
                    kind: "LESSON",
                },
                {
                    id: "period-2",
                    name: "Break",
                    sequence: 2,
                    startTime: "08:40",
                    endTime: "09:00",
                    kind: "BREAK",
                },
                {
                    id: "period-3",
                    name: "Period 2",
                    sequence: 3,
                    startTime: "09:00",
                    endTime: "09:40",
                    kind: "LESSON",
                },
            ],
        },
    ],
    entries: [
        {
            id: "entry-1",
            timetableId: "timetable-1",
            dayOfWeek: "MONDAY",
            periodId: "period-1",
            assignmentId: "assignment-1",
            teacherId: "teacher-1",
            classArmId: "class-arm-1",
            roomId: "room-1",
            isLocked: false,
            note: "Bring textbooks",
            period: {
                id: "period-1",
                name: "Period 1",
                sequence: 1,
                startTime: "08:00",
                endTime: "08:40",
                kind: "LESSON",
            },
            assignment: {
                subject: {
                    id: "subject-1",
                    name: "Mathematics",
                    code: "MTH",
                },
                teacher: {
                    id: "teacher-1",
                    title: "Mr",
                    firstName: "John",
                    lastName: "Doe",
                },
                classArm: {
                    id: "class-arm-1",
                    name: "A",
                    classLevel: {
                        id: "level-1",
                        name: "JSS 1",
                    },
                },
            },
            room: {
                id: "room-1",
                name: "Room 101",
                type: "CLASSROOM",
            },
        },
        {
            id: "entry-2",
            timetableId: "timetable-1",
            dayOfWeek: "TUESDAY",
            periodId: "period-3",
            assignmentId: "assignment-1",
            teacherId: "teacher-1",
            classArmId: "class-arm-1",
            roomId: null,
            isLocked: false,
            note: null,
            period: {
                id: "period-3",
                name: "Period 2",
                sequence: 3,
                startTime: "09:00",
                endTime: "09:40",
                kind: "LESSON",
            },
            assignment: {
                subject: {
                    id: "subject-1",
                    name: "Mathematics",
                    code: "MTH",
                },
                teacher: {
                    id: "teacher-1",
                    title: "Mr",
                    firstName: "John",
                    lastName: "Doe",
                },
                classArm: {
                    id: "class-arm-1",
                    name: "A",
                    classLevel: {
                        id: "level-1",
                        name: "JSS 1",
                    },
                },
            },
            room: null,
        },
        {
            id: "entry-3",
            timetableId: "timetable-1",
            dayOfWeek: "MONDAY",
            periodId: "period-1",
            assignmentId: "assignment-2",
            teacherId: "teacher-2",
            classArmId: "class-arm-2",
            roomId: null,
            isLocked: false,
            note: null,
            period: {
                id: "period-1",
                name: "Period 1",
                sequence: 1,
                startTime: "08:00",
                endTime: "08:40",
                kind: "LESSON",
            },
            assignment: {
                subject: {
                    id: "subject-2",
                    name: "English",
                    code: "ENG",
                },
                teacher: {
                    id: "teacher-2",
                    title: "Mrs",
                    firstName: "Jane",
                    lastName: "Smith",
                },
                classArm: {
                    id: "class-arm-2",
                    name: "B",
                    classLevel: {
                        id: "level-1",
                        name: "JSS 1",
                    },
                },
            },
            room: null,
        },
    ],
});
describe("mapTimetableExport", () => {
    it("maps timetable metadata correctly", () => {
        const result = mapTimetableExport(createInput());
        expect(result.metadata).toEqual({
            school: {
                name: "Example School",
                logoUrl: "https://example.com/logo.png",
                address: "Kano, Nigeria",
                phone: "08012345678",
            },
            academic: {
                sessionName: "2026/2027",
                termName: "FIRST",
            },
            timetable: {
                id: "timetable-1",
                name: "First Term Timetable",
                version: 2,
                status: "PUBLISHED",
                publishedAt: new Date("2026-09-01T10:00:00.000Z"),
            },
            workingDays: ["MONDAY", "TUESDAY"],
            periodSchedules: expect.any(Array),
        });
    });
    it("groups entries by class arm", () => {
        const result = mapTimetableExport(createInput());
        expect(result.classes).toHaveLength(2);
        expect(result.classes.map((item) => item.classArmId)).toEqual([
            "class-arm-1",
            "class-arm-2",
        ]);
        expect(result.classes[0]).toMatchObject({
            classArmId: "class-arm-1",
            classArmName: "A",
            classLevel: "JSS 1",
        });
        expect(result.classes[1]).toMatchObject({
            classArmId: "class-arm-2",
            classArmName: "B",
            classLevel: "JSS 1",
        });
    });
    it("creates days in the school's working-day order", () => {
        const result = mapTimetableExport(createInput());
        expect(result.classes[0].days.map((day) => day.dayOfWeek)).toEqual([
            "MONDAY",
            "TUESDAY",
        ]);
    });
    it("groups entries by class arm and day", () => {
        const result = mapTimetableExport(createInput());
        const firstClass = result.classes.find((item) => item.classArmId === "class-arm-1");
        expect(firstClass?.days[0].entries).toHaveLength(1);
        expect(firstClass?.days[1].entries).toHaveLength(1);
        const secondClass = result.classes.find((item) => item.classArmId === "class-arm-2");
        expect(secondClass?.days[0].entries).toHaveLength(1);
        expect(secondClass?.days[1].entries).toHaveLength(0);
    });
    it("includes all applicable periods, including periods without entries", () => {
        const result = mapTimetableExport(createInput());
        const monday = result.classes[0].days[0];
        expect(monday.periods).toHaveLength(3);
        expect(monday.periods.map((period) => period.id)).toEqual([
            "period-1",
            "period-2",
            "period-3",
        ]);
    });
    it("sorts periods by sequence", () => {
        const input = createInput();
        input.periodSchedules[0].periods.reverse();
        const result = mapTimetableExport(input);
        const monday = result.classes[0].days[0];
        expect(monday.periods.map((period) => period.sequence)).toEqual([1, 2, 3]);
    });
    it("adds periods referenced by entries but missing from active schedules", () => {
        const input = createInput();
        input.periodSchedules[0].periods = input.periodSchedules[0].periods.filter((period) => period.id !== "period-1");
        const result = mapTimetableExport(input);
        const monday = result.classes[0].days[0];
        expect(monday.periods.map((period) => period.id)).toContain("period-1");
    });
    it("maps subject, teacher, room, and note correctly", () => {
        const result = mapTimetableExport(createInput());
        const entry = result.classes[0].days[0].entries[0];
        expect(entry).toEqual({
            id: "entry-1",
            periodId: "period-1",
            subject: {
                name: "Mathematics",
                code: "MTH",
            },
            teacher: {
                title: "Mr",
                firstName: "John",
                lastName: "Doe",
            },
            room: {
                id: "room-1",
                name: "Room 101",
            },
            note: "Bring textbooks",
        });
    });
    it("maps a missing room as null", () => {
        const result = mapTimetableExport(createInput());
        const entry = result.classes[0].days[1].entries[0];
        expect(entry.room).toBeNull();
    });
    it("returns an empty class list when there are no entries", () => {
        const input = createInput();
        input.entries = [];
        const result = mapTimetableExport(input);
        expect(result.classes).toEqual([]);
    });
});
