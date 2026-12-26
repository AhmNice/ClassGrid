import { TimeTableRepo } from "../../../../model/timetable/timetable.repo.js";
import { timetableEntryService } from "../../../../model/timetable/entry/timetable-entry.container.js";
import { ApiError } from "../../../../utils/errorHandler.js";
import { renderMasterGrid } from "../renderers/grid/master/master-grid.renderer.js";
import { createTimetablePdf } from "./timetable-export.factory.js";
import { mapTimetableExport } from "./timetable-export.mapper.js";
import { resolveTimetablePdfLayout } from "./timetable-pdf.layout.js";
import { PeriodScheduleRepo } from "../../../../model/period/Schedule/schedule.repo.js";
import { resolveClassStage } from "../renderers/grid/master/master-grid.renderer.helpers.js";
const timetableRepo = new TimeTableRepo();
const periodScheduleRepo = new PeriodScheduleRepo();
export const generateMasterGridPdf = async (input) => {
    const timetable = await timetableRepo.getExportDetails(input.timetableId, input.schoolId);
    if (!timetable)
        throw new ApiError(404, "Timetable not found");
    const entries = await timetableEntryService.getWeeklyEntries(input.timetableId, input.schoolId);
    const periodSchedules = await periodScheduleRepo.getSchedulesByTimetableIdForExport(input.schoolId, input.timetableId);
    const data = mapTimetableExport({ timetable, entries, periodSchedules });
    const doc = createTimetablePdf(data, resolveTimetablePdfLayout(data, "AUTO"));
    const stage = resolveClassStage(input.classStage);
    renderMasterGrid({ doc, data, showTeacherName: true, stage: stage });
    return new Promise((resolve, reject) => {
        const chunks = [];
        doc.on("data", (chunk) => chunks.push(chunk));
        doc.on("end", () => resolve(Buffer.concat(chunks)));
        doc.on("error", reject);
        doc.end();
    });
};
