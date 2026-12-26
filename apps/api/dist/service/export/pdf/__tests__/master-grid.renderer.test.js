import { describe, expect, it } from "@jest/globals";
import { createTestPdf, extractPdfText, getPdfBuffer, } from "../pdf-test-helpers.js";
import { masterTimetableFixture } from "../timetable-export.fixture.js";
import { renderMasterGrid } from "../renderers/grid/master/master-grid.renderer.js";
import { validateDayGroupHeight } from "../renderers/grid/master/master-grid.renderer.helpers.js";
describe("renderMasterGrid", () => {
    it("generates a valid PDF containing the master timetable lessons", async () => {
        const doc = createTestPdf();
        renderMasterGrid({
            doc,
            data: masterTimetableFixture,
        });
        const buffer = await getPdfBuffer(doc);
        const text = await extractPdfText(buffer);
        expect(buffer.subarray(0, 5).toString()).toBe("%PDF-");
        expect(text).toContain("JSS 1A");
        expect(text).toContain("JSS 1B");
        expect(text).toContain("Mathematics");
        expect(text).toContain("English");
        expect(text).toContain("Basic Science");
        expect(text).toContain("John Doe");
        expect(text).toContain("Jane Smith");
        expect(text).toContain("Room 1");
    });
    it("throws when the timetable has no periods", () => {
        const doc = createTestPdf();
        const data = {
            ...masterTimetableFixture,
            metadata: {
                ...masterTimetableFixture.metadata,
                periodSchedules: masterTimetableFixture.metadata.periodSchedules.map((schedule) => ({ ...schedule, periods: [] })),
            },
            classes: masterTimetableFixture.classes.map((timetableClass) => ({
                ...timetableClass,
                days: timetableClass.days.map((day) => ({
                    ...day,
                    periods: [],
                    entries: [],
                })),
            })),
        };
        expect(() => renderMasterGrid({
            doc,
            data,
        })).toThrow("Cannot render a master timetable without periods.");
    });
    it("throws when the timetable has no class rows", () => {
        const doc = createTestPdf();
        const data = {
            ...masterTimetableFixture,
            classes: [],
        };
        expect(() => renderMasterGrid({
            doc,
            data,
        })).toThrow("Cannot render a master timetable without class rows.");
    });
    it("throws when a day group exceeds the available page height", () => {
        const doc = createTestPdf();
        expect(() => validateDayGroupHeight(doc, 30)).toThrow("A master timetable day group exceeds the available page height.");
    });
});
