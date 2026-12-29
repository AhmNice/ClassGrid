import { TimeTableRepo } from "@/model/timetable/timetable.repo.js";
import { timetableEntryService } from "@/model/timetable/entry/timetable-entry.container.js";
import { PeriodScheduleRepo } from "@/model/period/Schedule/schedule.repo.js";
import { ApiError } from "@/utils/errorHandler.js";
import { renderMasterGrid } from "../renderers/grid/master/master-grid.renderer.js";
import { createTimetablePdf } from "./timetable-export.factory.js";
import { mapTimetableExport } from "./timetable-export.mapper.js";
import { resolveTimetablePdfLayout } from "./timetable-pdf.layout.js";

const timetableRepo = new TimeTableRepo();
const periodScheduleRepo = new PeriodScheduleRepo();

export interface IExportTeacherGridPdfInput {
  timetableId: string;
  teacherId: string;
  schoolId: string;
}

export const generateTeacherGridPdf = async (
  input: IExportTeacherGridPdfInput,
): Promise<Buffer> => {
  const timetable = await timetableRepo.getExportDetails(
    input.timetableId,
    input.schoolId,
  );
  if (!timetable) throw new ApiError(404, "Timetable not found");

  const [entries, periodSchedules] = await Promise.all([
    timetableEntryService.getTeacherWeeklyEntries(
      input.timetableId,
      input.teacherId,
      input.schoolId,
    ),
    periodScheduleRepo.getSchedulesByTimetableIdForExport(
      input.schoolId,
      input.timetableId,
    ),
  ]);
  if (entries.length === 0) {
    throw new ApiError(404, "No timetable entries found for this teacher");
  }

  const data = mapTimetableExport({ timetable, entries, periodSchedules });
  console.log(entries);
  const doc = createTimetablePdf(data, resolveTimetablePdfLayout(data, "AUTO"));
  renderMasterGrid({
    doc,
    data,
    showTeacherName: false,
    title: "Teacher - Lesson Timetable",
  });

  return new Promise((resolve, reject) => {
    const chunks: Buffer[] = [];
    doc.on("data", (chunk: Buffer) => chunks.push(chunk));
    doc.on("end", () => resolve(Buffer.concat(chunks)));
    doc.on("error", reject);
    doc.end();
  });
};
