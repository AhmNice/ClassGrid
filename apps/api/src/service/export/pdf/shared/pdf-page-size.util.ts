import {
  MASTER_GRID_CLASS_COLUMN_WIDTH,
  MASTER_GRID_DAY_COLUMN_WIDTH,
} from "@/service/export/pdf/shared/timetable-pdf.constants.js";
import {
  HEADER_HEIGHT,
  ROW_HEIGHT,
  TITLE_HEIGHT,
} from "@/service/export/pdf/renderers/grid/master/master-grid.types.js";

export const PAGE_MARGIN = 30;
export const PERIOD_WIDTH = 90;

export const getPageSize = (
  periodCount: number,
  maxRowsPerDay: number,
): [number, number] => {
  const contentWidth =
    PAGE_MARGIN * 2 +
    MASTER_GRID_DAY_COLUMN_WIDTH +
    MASTER_GRID_CLASS_COLUMN_WIDTH +
    periodCount * PERIOD_WIDTH;

  const minHeight =
    PAGE_MARGIN * 2 + TITLE_HEIGHT + HEADER_HEIGHT + maxRowsPerDay * ROW_HEIGHT;

  const width = Math.ceil(Math.max(contentWidth, 842, minHeight * Math.SQRT2));

  return [width, Math.ceil(width / Math.SQRT2)];
};
