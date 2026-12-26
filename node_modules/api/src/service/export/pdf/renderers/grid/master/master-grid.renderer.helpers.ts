import type { ClassStage } from "@/generated/prisma/enums.js";
import type {
  ITimetableExportDocument,
  ITimetableExportEntry,
  ITimetableExportPeriod,
} from "@/service/export/pdf/timetable/timetable-export.types.js";
import {
  BODY_BACKGROUND,
  BORDER_COLOR,
  BREAK_BACKGROUND,
  CELL_PADDING,
  DAY_BACKGROUND,
  HEADER_BACKGROUND,
  HEADER_HEIGHT,
  HEADER_TEXT,
  ROW_HEIGHT,
  TEXT_COLOR,
  TITLE_HEIGHT,
  type IMasterGridColumnWidths,
  type IMasterGridRow,
  type TClassStage,
} from "@/service/export/pdf/renderers/grid/master/master-grid.types.js";
import {
  MASTER_GRID_CLASS_COLUMN_WIDTH,
  MASTER_GRID_DAY_COLUMN_WIDTH,
} from "@/service/export/pdf/shared/timetable-pdf.constants.js";

// -----------------------------------------------------------------------------
// Class stage
// -----------------------------------------------------------------------------

const STAGE_PATTERNS: Record<TClassStage, RegExp> = {
  JSS: /^\s*(jss?|junior)/i,
  SS: /^\s*(sss?|senior)/i,
};

export const filterMasterGridDataByStage = (
  data: ITimetableExportDocument,
  stage?: TClassStage,
): ITimetableExportDocument =>
  stage
    ? {
        ...data,
        classes: data.classes.filter((item) =>
          STAGE_PATTERNS[stage].test(item.classLevel),
        ),
      }
    : data;

export const resolveClassStage = (
  classStage?: string,
): ClassStage | undefined => {
  const stage = classStage?.trim().toUpperCase();

  if (stage === "JS" || stage === "JSS") return "JSS";
  if (stage === "SS" || stage === "SSS") return "SS";

  return undefined;
};

// -----------------------------------------------------------------------------
// Layout
// -----------------------------------------------------------------------------

export const getMasterGridColumnWidths = (
  pageWidth: number,
  periodCount: number,
  margins: PDFKit.Mixins.ExpandedSides<number>,
  showClassColumn = true,
): IMasterGridColumnWidths => {
  const classWidth = showClassColumn ? MASTER_GRID_CLASS_COLUMN_WIDTH : 0;

  const period =
    (pageWidth -
      margins.left -
      margins.right -
      MASTER_GRID_DAY_COLUMN_WIDTH -
      classWidth) /
    periodCount;

  if (period <= CELL_PADDING * 2) {
    throw new Error(
      "The selected PDF page size is too small for the master timetable.",
    );
  }

  return { day: MASTER_GRID_DAY_COLUMN_WIDTH, class: classWidth, period };
};

export const getRemainingPageHeight = (doc: PDFKit.PDFDocument): number =>
  doc.page.height - doc.page.margins.bottom - doc.y;

export const validateDayGroupHeight = (
  doc: PDFKit.PDFDocument,
  rowCount: number,
): void => {
  const usableHeight =
    doc.page.height -
    doc.page.margins.top -
    doc.page.margins.bottom -
    TITLE_HEIGHT -
    HEADER_HEIGHT;

  if (rowCount * ROW_HEIGHT > usableHeight) {
    throw new Error(
      "A master timetable day group exceeds the available page height.",
    );
  }
};

// -----------------------------------------------------------------------------
// Cells
// -----------------------------------------------------------------------------

const formatTime = (time: ITimetableExportPeriod["startTime"]): string =>
  time.includes("T") ? time.slice(11, 16) : time.slice(0, 5);

// Draws text centred both ways, using the current font and size
const centeredText = (
  doc: PDFKit.PDFDocument,
  text: string,
  x: number,
  y: number,
  width: number,
  height: number,
): void => {
  const textWidth = width - CELL_PADDING * 2;
  const textHeight = Math.min(
    doc.heightOfString(text, { width: textWidth, align: "center" }),
    height - CELL_PADDING * 2,
  );
  const top = y + (height - textHeight) / 2;

  doc.text(text, x + CELL_PADDING, top, {
    width: textWidth,
    height: y + height - CELL_PADDING - top,
    align: "center",
    ellipsis: true,
  });
};

const bodyCell = (
  doc: PDFKit.PDFDocument,
  text: string,
  x: number,
  y: number,
  width: number,
  height: number,
  options: { bold?: boolean; background?: string } = {},
): void => {
  doc
    .rect(x, y, width, height)
    .fillAndStroke(options.background ?? BODY_BACKGROUND, BORDER_COLOR);

  if (!text) return;

  doc
    .fillColor(TEXT_COLOR)
    .font(options.bold ? "Helvetica-Bold" : "Helvetica")
    .fontSize(7);

  centeredText(doc, text, x, y, width, height);
};

const drawLesson = (
  doc: PDFKit.PDFDocument,
  entry: ITimetableExportEntry | undefined,
  x: number,
  y: number,
  width: number,
  height: number,
  showTeacherName: boolean,
): void => {
  bodyCell(doc, "", x, y, width, height);

  if (!entry) return;

  const { title, firstName, lastName } = entry.teacher;
  const teacher = showTeacherName
    ? [title, firstName, lastName].filter(Boolean).join(" ")
    : "";
  const details = [teacher, entry.room?.name].filter(Boolean).join("\n");

  const textWidth = width - CELL_PADDING * 2;
  const maxHeight = height - CELL_PADDING * 2;
  const measure = { width: textWidth, align: "center" as const };

  // Shrink the text until the subject and details fit
  let size = 8;
  let subjectHeight = 0;
  let detailsHeight = 0;
  let detailsLine = 0;

  while (true) {
    doc.font("Helvetica-Bold").fontSize(size);
    subjectHeight = doc.heightOfString(entry.subject.name, measure);

    doc.font("Helvetica").fontSize(size - 1);
    detailsHeight = details ? doc.heightOfString(details, measure) : 0;
    detailsLine = details ? doc.currentLineHeight(true) : 0;

    if (subjectHeight + detailsHeight <= maxHeight || size <= 6) break;

    size -= 0.5;
  }

  // Keep at least one line for the teacher name
  subjectHeight = Math.min(subjectHeight, maxHeight - detailsLine);
  detailsHeight = Math.min(detailsHeight, maxHeight - subjectHeight);

  const top = y + (height - subjectHeight - detailsHeight) / 2;
  const textOptions = { ...measure, ellipsis: true };

  doc
    .fillColor(TEXT_COLOR)
    .font("Helvetica-Bold")
    .fontSize(size)
    .text(entry.subject.name, x + CELL_PADDING, top, {
      ...textOptions,
      height: subjectHeight + 1,
    });

  if (details) {
    doc
      .font("Helvetica")
      .fontSize(size - 1)
      .text(details, x + CELL_PADDING, top + subjectHeight, {
        ...textOptions,
        height: detailsHeight + 1,
      });
  }
};

// -----------------------------------------------------------------------------
// Heading
// -----------------------------------------------------------------------------

const drawHeader = (
  doc: PDFKit.PDFDocument,
  periods: ITimetableExportPeriod[],
  widths: IMasterGridColumnWidths,
): void => {
  const startX = doc.page.margins.left;
  const y = doc.y;
  let x = startX;

  const cell = (label: string, width: number): void => {
    doc
      .rect(x, y, width, HEADER_HEIGHT)
      .fillAndStroke(HEADER_BACKGROUND, BORDER_COLOR);
    doc.fillColor(HEADER_TEXT).font("Helvetica-Bold").fontSize(8);
    centeredText(doc, label, x, y, width, HEADER_HEIGHT);
    x += width;
  };

  cell("Day", widths.day);

  if (widths.class > 0) cell("Class", widths.class);

  periods.forEach((period) =>
    cell(
      `${period.name}\n${formatTime(period.startTime)} - ${formatTime(period.endTime)}`,
      widths.period,
    ),
  );

  doc.y = y + HEADER_HEIGHT;
  doc.x = startX;
};

export const drawScheduleHeading = (
  doc: PDFKit.PDFDocument,
  periods: ITimetableExportPeriod[],
  widths: IMasterGridColumnWidths,
  title?: string,
): void => {
  if (title) {
    const y = doc.y;
    doc
      .fillColor(TEXT_COLOR)
      .font("Helvetica-Bold")
      .fontSize(10)
      .text(title, doc.page.margins.left, y);
    doc.y = y + TITLE_HEIGHT;
  }

  drawHeader(doc, periods, widths);
};

// -----------------------------------------------------------------------------
// Grid body
// -----------------------------------------------------------------------------

export const drawMasterGridDayGroup = (
  doc: PDFKit.PDFDocument,
  rows: IMasterGridRow[],
  periods: ITimetableExportPeriod[],
  widths: IMasterGridColumnWidths,
  y: number,
  showTeacherName: boolean,
): number => {
  if (!rows.length) return y;

  const dayHeight = rows.length * ROW_HEIGHT;

  bodyCell(
    doc,
    rows[0].dayOfWeek,
    doc.page.margins.left,
    y,
    widths.day,
    dayHeight,
    { bold: true, background: DAY_BACKGROUND },
  );

  rows.forEach((row, index) => {
    const rowY = y + index * ROW_HEIGHT;
    let x = doc.page.margins.left + widths.day;

    if (widths.class > 0) {
      bodyCell(
        doc,
        `${row.timetableClass.classLevel}${row.timetableClass.classArmName}`,
        x,
        rowY,
        widths.class,
        ROW_HEIGHT,
        { bold: true },
      );
    }

    x += widths.class;

    periods.forEach((period) => {
      if (period.kind !== "BREAK") {
        drawLesson(
          doc,
          row.day.entries.find((entry) => entry.periodId === period.id),
          x,
          rowY,
          widths.period,
          ROW_HEIGHT,
          showTeacherName,
        );
      }

      x += widths.period;
    });
  });

  return y + dayHeight;
};

export const drawBreakColumns = (
  doc: PDFKit.PDFDocument,
  periods: ITimetableExportPeriod[],
  widths: IMasterGridColumnWidths,
  y: number,
): void => {
  const height = doc.y - y;

  if (height <= 0) return;

  const endY = doc.y;
  let x = doc.page.margins.left + widths.day + widths.class;

  periods.forEach((period) => {
    if (period.kind === "BREAK") {
      doc
        .rect(x, y, widths.period, height)
        .fillAndStroke(BREAK_BACKGROUND, BORDER_COLOR);
      doc.font("Helvetica-Bold").fontSize(9).fillColor(TEXT_COLOR);
      centeredText(doc, period.name, x, y, widths.period, height);
    }

    x += widths.period;
  });

  doc.y = endY;
};
