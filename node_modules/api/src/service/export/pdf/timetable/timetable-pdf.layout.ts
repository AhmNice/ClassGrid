import type {
  IPdfPageDimensions,
  ITimetableExportDocument,
  ITimetablePdfLayout,
  PdfOrientation,
  ResolvedPdfPageSize,
  TimetablePageSize,
} from "./timetable-export.types.js";
import {
  MASTER_GRID_CLASS_COLUMN_WIDTH,
  MASTER_GRID_DAY_COLUMN_WIDTH,
  MASTER_GRID_MIN_PERIOD_COLUMN_WIDTH,
} from "@/service/export/pdf/shared/timetable-pdf.constants.js";

const PAGE_DIMENSIONS: Record<ResolvedPdfPageSize, IPdfPageDimensions> = {
  A4: { width: 595.28, height: 841.89 },
  A3: { width: 841.89, height: 1190.55 },
  A2: { width: 1190.55, height: 1683.78 },
  A1: { width: 1683.78, height: 2383.94 },
};

const AUTO_PAGE_SIZES: ResolvedPdfPageSize[] = ["A4", "A3", "A2", "A1"];

const DEFAULT_MARGINS = {
  top: 40,
  right: 40,
  bottom: 40,
  left: 40,
};

const getPageDimensions = (
  pageSize: ResolvedPdfPageSize,
  orientation: PdfOrientation,
): IPdfPageDimensions => {
  const dimensions = PAGE_DIMENSIONS[pageSize];

  return orientation === "LANDSCAPE"
    ? {
        width: dimensions.height,
        height: dimensions.width,
      }
    : dimensions;
};

const resolveAutoPageSize = (
  data: ITimetableExportDocument,
  orientation: PdfOrientation,
): ResolvedPdfPageSize => {
  const maxPeriods = data.classes.reduce(
    (max, timetableClass) =>
      Math.max(max, ...timetableClass.days.map((day) => day.periods.length)),
    0,
  );

  // Approximate minimum readable widths in PDF points.
  const requiredWidth =
    MASTER_GRID_DAY_COLUMN_WIDTH +
    MASTER_GRID_CLASS_COLUMN_WIDTH +
    maxPeriods * MASTER_GRID_MIN_PERIOD_COLUMN_WIDTH;
  return (
    AUTO_PAGE_SIZES.find((size) => {
      const dimensions = getPageDimensions(size, orientation);

      const availableWidth =
        dimensions.width - DEFAULT_MARGINS.left - DEFAULT_MARGINS.right;

      return availableWidth >= requiredWidth;
    }) ?? "A1"
  );
};

export const resolveTimetablePdfLayout = (
  data: ITimetableExportDocument,
  pageSize: TimetablePageSize,
  orientation: PdfOrientation = "LANDSCAPE",
): ITimetablePdfLayout => {
  const resolvedPageSize =
    pageSize === "AUTO" ? resolveAutoPageSize(data, orientation) : pageSize;

  return {
    pageSize: resolvedPageSize,
    orientation,
    margins: DEFAULT_MARGINS,
    dimensions: getPageDimensions(resolvedPageSize, orientation),
  };
};
