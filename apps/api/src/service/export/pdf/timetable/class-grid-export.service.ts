import { TimeTableRepo } from "@/model/timetable/timetable.repo.js";
import { PeriodScheduleRepo } from "@/model/period/Schedule/schedule.repo.js";
import { timetableEntryService } from "@/model/timetable/entry/timetable-entry.container.js";
import { ApiError } from "@/utils/errorHandler.js";
import { mapTimetableExport } from "@/service/export/pdf/timetable/timetable-export.mapper.js";
import { createTimetablePdf } from "@/service/export/pdf/timetable/timetable-export.factory.js";
import { resolveTimetablePdfLayout } from "@/service/export/pdf/timetable/timetable-pdf.layout.js";
import { renderMasterGrid } from "@/service/export/pdf/renderers/grid/master/master-grid.renderer.js";

const timetableRepo = new TimeTableRepo();
const periodScheduleRepo = new PeriodScheduleRepo();

export interface IExportClassGridPdfInput {
  timetableId: string;
  schoolId: string;
  classArmId: string;
}

export const generateClassGridPdf = async (
  input: IExportClassGridPdfInput,
): Promise<Buffer> => {
  const timetable = await timetableRepo.getExportDetails(
    input.timetableId,
    input.schoolId,
  );
  if (!timetable) throw new ApiError(404, "Timetable not found");
  const [entries, periodSchedules] = await Promise.all([
    timetableEntryService.getClassWeeklyEntries(
      input.timetableId,
      input.classArmId,
      input.schoolId,
    ),
    periodScheduleRepo.getSchedulesByTimetableIdForExport(
      input.schoolId,
      input.timetableId,
    ),
  ]);
  if (entries.length === 0)
    throw new ApiError(404, "No Timetable entries found");

  const data = mapTimetableExport({ timetable, entries, periodSchedules });
  const doc = createTimetablePdf(data, resolveTimetablePdfLayout(data, "AUTO"));
  const [timetableClass] = data.classes;
  renderMasterGrid({
    doc,
    data,
    showTeacherName: false,
    showClassColumn: false,
    title: `${timetableClass.classLevel} ${timetableClass.classArmName} - Lesson Timetable`,
  });
  return new Promise((resolve, reject) => {
    const chunks: Buffer[] = [];
    doc.on("data", (chunk: Buffer) => chunks.push(chunk));
    doc.on("end", () => resolve(Buffer.concat(chunks)));
    doc.on("error", reject);
    doc.end();
  });
};
