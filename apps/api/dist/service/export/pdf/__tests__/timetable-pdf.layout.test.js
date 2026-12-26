import { describe, expect, it } from "@jest/globals";
import { resolveTimetablePdfLayout } from "../timetable/timetable-pdf.layout.js";
const createDocument = (periodCount = 5) => ({
    metadata: {
        school: {
            name: "Example School",
            logoUrl: null,
            address: null,
            phone: null,
        },
        academic: {
            sessionName: "2026/2027",
            termName: "FIRST",
        },
        timetable: {
            id: "timetable-1",
            name: "First Term Timetable",
            version: 1,
            status: "DRAFT",
            publishedAt: null,
        },
        workingDays: ["MONDAY", "TUESDAY"],
        periodSchedules: [],
    },
    classes: [
        {
            classArmId: "class-arm-1",
            classArmName: "A",
            classLevel: "JSS 1",
            days: [
                {
                    dayOfWeek: "MONDAY",
                    periods: Array.from({ length: periodCount }, (_, index) => ({
                        id: `period-${index + 1}`,
                        name: `Period ${index + 1}`,
                        sequence: index + 1,
                        startTime: "08:00",
                        endTime: "08:40",
                        kind: "LESSON",
                    })),
                    entries: [],
                },
            ],
        },
    ],
});
describe("resolveTimetablePdfLayout", () => {
    describe("fixed page sizes", () => {
        it.each([
            ["A4", 841.89, 595.28],
            ["A3", 1190.55, 841.89],
            ["A2", 1683.78, 1190.55],
            ["A1", 2383.94, 1683.78],
        ])("resolves %s landscape dimensions correctly", (pageSize, width, height) => {
            const result = resolveTimetablePdfLayout(createDocument(), pageSize, "LANDSCAPE");
            expect(result.pageSize).toBe(pageSize);
            expect(result.orientation).toBe("LANDSCAPE");
            expect(result.dimensions).toEqual({ width, height });
        });
        it.each([
            ["A4", 595.28, 841.89],
            ["A3", 841.89, 1190.55],
            ["A2", 1190.55, 1683.78],
            ["A1", 1683.78, 2383.94],
        ])("resolves %s portrait dimensions correctly", (pageSize, width, height) => {
            const result = resolveTimetablePdfLayout(createDocument(), pageSize, "PORTRAIT");
            expect(result.pageSize).toBe(pageSize);
            expect(result.orientation).toBe("PORTRAIT");
            expect(result.dimensions).toEqual({ width, height });
        });
    });
    describe("automatic page size", () => {
        it("selects A4 for a timetable with few periods", () => {
            const result = resolveTimetablePdfLayout(createDocument(5), "AUTO");
            expect(result.pageSize).toBe("A4");
        });
        it("selects a larger page when more horizontal space is required", () => {
            const result = resolveTimetablePdfLayout(createDocument(10), "AUTO");
            expect(result.pageSize).toBe("A3");
        });
        it("selects A2 when A3 does not provide enough width", () => {
            const result = resolveTimetablePdfLayout(createDocument(15), "AUTO");
            expect(result.pageSize).toBe("A2");
        });
        it("selects A1 when smaller page sizes are insufficient", () => {
            const result = resolveTimetablePdfLayout(createDocument(20), "AUTO");
            expect(result.pageSize).toBe("A1");
        });
        it("uses the requested orientation when resolving AUTO", () => {
            const result = resolveTimetablePdfLayout(createDocument(8), "AUTO", "PORTRAIT");
            expect(result.orientation).toBe("PORTRAIT");
            expect(result.pageSize).toBe("A3");
        });
        it("defaults to landscape orientation", () => {
            const result = resolveTimetablePdfLayout(createDocument(), "AUTO");
            expect(result.orientation).toBe("LANDSCAPE");
        });
        it("selects A4 for an empty timetable", () => {
            const document = createDocument();
            document.classes = [];
            const result = resolveTimetablePdfLayout(document, "AUTO");
            expect(result.pageSize).toBe("A4");
        });
    });
    describe("margins", () => {
        it("applies the default margins", () => {
            const result = resolveTimetablePdfLayout(createDocument(), "A4");
            expect(result.margins).toEqual({
                top: 40,
                right: 40,
                bottom: 40,
                left: 40,
            });
        });
    });
});
