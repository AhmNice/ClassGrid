import {
  getScheduleRows,
  groupRowsByDay,
} from "@/service/export/pdf/renderers/grid/master/master-grid.schedule.js";
import {
  drawBreakColumns,
  drawMasterGridDayGroup,
  drawScheduleHeading,
  filterMasterGridDataByStage,
  getMasterGridColumnWidths,
  getRemainingPageHeight,
  resolveClassStage,
  validateDayGroupHeight,
} from "@/service/export/pdf/renderers/grid/master/master-grid.renderer.helpers.js";
import {
  HEADER_HEIGHT,
  ROW_HEIGHT,
  type IMasterGridRendererOptions,
} from "@/service/export/pdf/renderers/grid/master/master-grid.types.js";
import { drawGridFooter } from "@/service/export/pdf/shared/draw-grid-footer.js";
import {
  getPageSize,
  PAGE_MARGIN,
} from "@/service/export/pdf/shared/pdf-page-size.util.js";

const SECTION_GAP = 16;

const resolveTitle = (stage?: string): string => {
  const resolvedStage = resolveClassStage(stage);

  if (resolvedStage === "JSS") return "Junior - Lesson Timetable";
  if (resolvedStage === "SS") return "Senior - Lesson Timetable";

  return "Master Grid - Lesson Timetable";
};

export const renderMasterGrid = ({
  doc,
  data,
  showTeacherName = true,
  showClassColumn = true,
  stage,
  title: customTitle,
}: IMasterGridRendererOptions): void => {
  const stageData = filterMasterGridDataByStage(data, stage);

  if (
    data.metadata.periodSchedules.every(
      (schedule) => schedule.periods.length === 0,
    )
  ) {
    throw new Error("Cannot render a master timetable without periods.");
  }

  const sections = data.metadata.periodSchedules
    .map((schedule) => {
      const rows = getScheduleRows(stageData, schedule);

      return {
        periods: [...schedule.periods].sort((a, b) => a.sequence - b.sequence),
        rows,
        dayGroups: Array.from(groupRowsByDay(rows).values()),
      };
    })
    .filter((section) => section.periods.length && section.rows.length);

  if (sections.length === 0) {
    throw new Error("Cannot render a master timetable without class rows.");
  }

  const title = customTitle ?? resolveTitle(stage);

  // One size for every page in the document
  const size = getPageSize(
    Math.max(...sections.map((section) => section.periods.length)),
    Math.max(
      ...sections.flatMap((section) =>
        section.dayGroups.map((dayRows) => dayRows.length),
      ),
    ),
  );

  const addPage = (): void => {
    doc.addPage({ size, margin: PAGE_MARGIN });
  };

  sections.forEach(({ periods, rows, dayGroups }, index) => {
    // A section that shares a page has no title of its own
    const sectionHeight = HEADER_HEIGHT + rows.length * ROW_HEIGHT;
    const sharesPage =
      index > 0 && SECTION_GAP + sectionHeight <= getRemainingPageHeight(doc);

    if (sharesPage) {
      doc.y += SECTION_GAP;
    } else {
      if (index > 0) drawGridFooter(doc);
      addPage();
    }

    const widths = getMasterGridColumnWidths(
      doc.page.width,
      periods.length,
      doc.page.margins,
      showClassColumn,
    );

    for (const dayRows of dayGroups) {
      validateDayGroupHeight(doc, dayRows.length);
    }

    drawScheduleHeading(doc, periods, widths, sharesPage ? undefined : title);
    let bodyTop = doc.y;

    for (const dayRows of dayGroups) {
      if (dayRows.length * ROW_HEIGHT > getRemainingPageHeight(doc)) {
        drawBreakColumns(doc, periods, widths, bodyTop);
        drawGridFooter(doc);
        addPage();
        drawScheduleHeading(doc, periods, widths, title);
        bodyTop = doc.y;
      }

      doc.y = drawMasterGridDayGroup(
        doc,
        dayRows,
        periods,
        widths,
        doc.y,
        showTeacherName,
      );
    }

    drawBreakColumns(doc, periods, widths, bodyTop);
  });

  drawGridFooter(doc);
};
