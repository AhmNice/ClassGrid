import { countGaps } from "./service/generator/helper/count.js";
const createLesson = (assignmentId, sequences) => ({
    lesson: {
        id: assignmentId,
        assignmentId,
        subjectId: "math",
        teacherId: "teacher-1",
        classArmId: "jss1a",
        duration: sequences.length === 2 ? 2 : 1,
        maxPeriodsPerDay: 2,
        periodsPerWeek: 4,
        preferredTimeOfDay: "MORNING",
        restrictedTimeOfDay: "NONE",
    },
    day: "MONDAY",
    periods: sequences.map((sequence) => ({
        id: `mon-p${sequence}`,
        name: `Period ${sequence}`,
        sequence,
        startTime: `${String(8 + Math.floor(((sequence - 1) * 40) / 60)).padStart(2, "0")}:${String(((sequence - 1) * 40) % 60).padStart(2, "0")}`,
        endTime: `${String(8 + Math.floor((sequence * 40) / 60)).padStart(2, "0")}:${String((sequence * 40) % 60).padStart(2, "0")}`,
    })),
});
const testCases = [
    {
        name: "No gaps: P1, P2, P3",
        lessons: [
            createLesson("math", [1]),
            createLesson("english", [2]),
            createLesson("biology", [3]),
        ],
        expected: 0,
    },
    {
        name: "Two gaps: P1, P3, P5",
        lessons: [
            createLesson("math", [1]),
            createLesson("english", [3]),
            createLesson("biology", [5]),
        ],
        expected: 2,
    },
    {
        name: "Double period followed by gaps",
        lessons: [
            createLesson("math", [1, 2]),
            createLesson("english", [4]),
            createLesson("biology", [6]),
        ],
        expected: 2,
    },
    {
        name: "Double period with one gap",
        lessons: [
            createLesson("math", [1]),
            createLesson("english", [2, 3]),
            createLesson("biology", [5]),
        ],
        expected: 1,
    },
];
const availableSlots = [
    {
        day: "MONDAY",
        period: {
            id: "mon-p1",
            name: "Period 1",
            sequence: 1,
            startTime: "08:00",
            endTime: "08:40",
        },
    },
    {
        day: "MONDAY",
        period: {
            id: "mon-p2",
            name: "Period 2",
            sequence: 2,
            startTime: "08:40",
            endTime: "09:20",
        },
    },
    {
        day: "MONDAY",
        period: {
            id: "mon-p3",
            name: "Period 3",
            sequence: 3,
            startTime: "09:20",
            endTime: "10:00",
        },
    },
    {
        day: "MONDAY",
        period: {
            id: "mon-p4",
            name: "Period 4",
            sequence: 4,
            startTime: "10:00",
            endTime: "10：40",
        },
    },
    {
        day: "MONDAY",
        period: {
            id: "mon-p5",
            name: "Period 5",
            sequence: 5,
            startTime: "10：40",
            endTime: "11：20",
        },
    },
];
for (const testCase of testCases) {
    const result = countGaps(testCase.lessons, availableSlots);
    console.log(`${result === testCase.expected ? "PASS" : "FAIL"}: ${testCase.name}`, { expected: testCase.expected, received: result });
}
