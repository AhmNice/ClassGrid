import { ClassStage, DayOfWeek } from "@/generated/prisma/enums.js";
import type {
  ITimetableExportClass,
  ITimetableExportDay,
  ITimetableExportDocument,
} from "@/service/export/pdf/timetable/timetable-export.types.js";

export interface IMasterGridRow {
  dayOfWeek: DayOfWeek;
  timetableClass: ITimetableExportClass;
  day: ITimetableExportDay;
}

export interface IMasterGridColumnWidths {
  day: number;
  class: number;
  period: number;
}

export interface IMasterGridRendererOptions {
  doc: PDFKit.PDFDocument;
  data: ITimetableExportDocument;
  showTeacherName?: boolean;
  showClassColumn?: boolean;
  stage?: TClassStage;
  title?: string;
}

export type TClassStage = ClassStage;

export const DAY_ORDER: DayOfWeek[] = [
  DayOfWeek.MONDAY,
  DayOfWeek.TUESDAY,
  DayOfWeek.WEDNESDAY,
  DayOfWeek.THURSDAY,
  DayOfWeek.FRIDAY,
  DayOfWeek.SATURDAY,
  DayOfWeek.SUNDAY,
];

export const TITLE_HEIGHT = 20;
export const HEADER_HEIGHT = 32;
export const ROW_HEIGHT = 54;
export const CELL_PADDING = 4;

export const HEADER_BACKGROUND = "#173b6c";
export const HEADER_TEXT = "#ffffff";
export const BORDER_COLOR = "#cbd5e1";
export const TEXT_COLOR = "#1f2937";
export const DAY_BACKGROUND = "#f1f5f9";
export const BODY_BACKGROUND = "#ffffff";
export const BREAK_BACKGROUND = "#e2e8f0";
