import { DayOfWeek, PeriodKind, PeriodScheduleKind, TermName, TimetableStatus, } from "../../../generated/prisma/enums.js";
export const testPeriods = [
    {
        id: "period-1",
        name: "Period 1",
        sequence: 1,
        startTime: "08:00",
        endTime: "08:40",
        kind: PeriodKind.LESSON,
    },
    {
        id: "period-2",
        name: "Period 2",
        sequence: 2,
        startTime: "08:40",
        endTime: "09:20",
        kind: PeriodKind.LESSON,
    },
    {
        id: "period-3",
        name: "Break",
        sequence: 3,
        startTime: "09:20",
        endTime: "09:40",
        kind: PeriodKind.BREAK,
    },
    {
        id: "period-4",
        name: "Period 4",
        sequence: 4,
        startTime: "09:40",
        endTime: "10:20",
        kind: PeriodKind.LESSON,
    },
];
export const masterTimetableFixture = {
    metadata: {
        school: {
            name: "ClassGrid Test School",
            logoUrl: null,
            address: "Kano, Nigeria",
            phone: "08012345678",
        },
        academic: {
            sessionName: "2026/2027",
            termName: TermName.FIRST,
        },
        timetable: {
            id: "timetable-1",
            name: "First Term Timetable",
            version: 1,
            status: TimetableStatus.PUBLISHED,
            publishedAt: new Date("2026-09-01T08:00:00.000Z"),
        },
        workingDays: [DayOfWeek.MONDAY, DayOfWeek.TUESDAY],
        periodSchedules: [
            {
                id: "schedule-1",
                name: PeriodScheduleKind.WEEKDAY_SCHEDULE,
                applicableDays: [DayOfWeek.MONDAY, DayOfWeek.TUESDAY],
                periods: testPeriods,
            },
        ],
    },
    classes: [
        {
            classArmId: "class-arm-1",
            classArmName: "JSS 1A",
            classLevel: "JSS 1",
            days: [
                {
                    dayOfWeek: DayOfWeek.MONDAY,
                    periods: testPeriods,
                    entries: [
                        {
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
                                name: "Room 1",
                            },
                            note: null,
                        },
                        {
                            id: "entry-2",
                            periodId: "period-2",
                            subject: {
                                name: "English",
                                code: "ENG",
                            },
                            teacher: {
                                title: "Mrs",
                                firstName: "Jane",
                                lastName: "Smith",
                            },
                            room: null,
                            note: null,
                        },
                    ],
                },
            ],
        },
        {
            classArmId: "class-arm-2",
            classArmName: "JSS 1B",
            classLevel: "JSS 1",
            days: [
                {
                    dayOfWeek: DayOfWeek.MONDAY,
                    periods: testPeriods,
                    entries: [
                        {
                            id: "entry-3",
                            periodId: "period-1",
                            subject: {
                                name: "Basic Science",
                                code: "BSC",
                            },
                            teacher: {
                                title: null,
                                firstName: "David",
                                lastName: "Brown",
                            },
                            room: null,
                            note: null,
                        },
                    ],
                },
            ],
        },
    ],
};
