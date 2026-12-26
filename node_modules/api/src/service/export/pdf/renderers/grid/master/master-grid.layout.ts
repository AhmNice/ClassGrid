import {
  MASTER_GRID_CLASS_COLUMN_WIDTH,
  MASTER_GRID_DAY_COLUMN_WIDTH,
} from "@/service/export/pdf/shared/timetable-pdf.constants.js";
import {
  CELL_PADDING,
  TITLE_HEIGHT,
  HEADER_HEIGHT,
  ROW_HEIGHT,
  type IMasterGridColumnWidths,
} from "./master-grid.types.js";

export const getMasterGridColumnWidths = (
  pageWidth: number,
  periodCount: number,
  margins: PDFKit.Mixins.ExpandedSides<number>,
): IMasterGridColumnWidths => {
  const period =
    (pageWidth -
      margins.left -
      margins.right -
      MASTER_GRID_DAY_COLUMN_WIDTH -
      MASTER_GRID_CLASS_COLUMN_WIDTH) /
    periodCount;
  if (period <= CELL_PADDING * 2)
    throw new Error(
      "The selected PDF page size is too small for the master timetable.",
    );
  return {
    day: MASTER_GRID_DAY_COLUMN_WIDTH,
    class: MASTER_GRID_CLASS_COLUMN_WIDTH,
    period,
  };
};

export const getRemainingPageHeight = (doc: PDFKit.PDFDocument): number =>
  doc.page.height - doc.page.margins.bottom - doc.y;
export const getUsablePageHeight = (doc: PDFKit.PDFDocument): number =>
  doc.page.height -
  doc.page.margins.top -
  doc.page.margins.bottom -
  TITLE_HEIGHT -
  HEADER_HEIGHT;
export const validateDayGroupHeight = (
  doc: PDFKit.PDFDocument,
  rowCount: number,
): void => {
  if (rowCount * ROW_HEIGHT > getUsablePageHeight(doc))
    throw new Error(
      "A master timetable day group exceeds the available page height.",
    );
};
