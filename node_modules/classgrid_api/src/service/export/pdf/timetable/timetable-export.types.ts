import type {
  DayOfWeek,
  PeriodKind,
  PeriodScheduleKind,
  Prisma,
  TermName,
  TimetableStatus,
} from "@/generated/prisma/client.js";

// -----------------------------------------------------------------------------
// Export options
// -----------------------------------------------------------------------------

export type TimetableExportType = "CLASS" | "MASTER";

export type TimetablePageSize = "AUTO" | "A4" | "A3" | "A2" | "A1";

export type MasterTimetableLayout = "COMBINED" | "INDIVIDUAL";

export type TimetableExportFormat = "GRID" | "DETAILED";

export type PdfOrientation = "PORTRAIT" | "LANDSCAPE";
export type ResolvedPdfPageSize = Exclude<TimetablePageSize, "AUTO">;

export interface IBaseTimetableExportOptions {
  format: TimetableExportFormat;
  pageSize: TimetablePageSize;
}

export interface IMasterTimetableExportOptions extends IBaseTimetableExportOptions {
  type: "MASTER";
  masterLayout: MasterTimetableLayout;
}

export interface IClassTimetableExportOptions extends IBaseTimetableExportOptions {
  type: "CLASS";
  classArmId: string;
}

export type TimetableExportRequest =
  IMasterTimetableExportOptions | IClassTimetableExportOptions;

// -----------------------------------------------------------------------------
// School and academic metadata
// -----------------------------------------------------------------------------

export interface ITimetableExportSchool {
  name: string;
  logoUrl: string | null;
  address: string | null;
  phone: string | null;
}

export interface ITimetableExportAcademic {
  sessionName: string;
  termName: TermName;
}

export interface ITimetableExportMetadata {
  school: ITimetableExportSchool;
  academic: ITimetableExportAcademic;

  timetable: {
    id: string;
    name: string;
    version: number;
    status: TimetableStatus;
    publishedAt: Date | null;
  };

  workingDays: DayOfWeek[];
  periodSchedules: ITimetableExportPeriodSchedule[];
}

// -----------------------------------------------------------------------------
// Period schedules
// -----------------------------------------------------------------------------

export interface ITimetableExportPeriod {
  id: string;
  name: string;
  sequence: number;
  startTime: string;
  endTime: string;
  kind: PeriodKind;
}

export interface ITimetableExportPeriodSchedule {
  id: string;
  name: PeriodScheduleKind;
  applicableDays: DayOfWeek[];
  periods: ITimetableExportPeriod[];
}

// -----------------------------------------------------------------------------
// Timetable entries
// -----------------------------------------------------------------------------

export interface ITimetableExportEntry {
  id: string;

  periodId: string;

  subject: {
    name: string;
    code: string | null;
  };

  teacher: {
    title: string | null;
    firstName: string;
    lastName: string;
  };

  // classArm: {
  //   id: string;
  //   name: string;
  //   classLevel: string;
  // };

  room: {
    id: string;
    name: string;
  } | null;

  note: string | null;
}

// -----------------------------------------------------------------------------
// Prepared timetable structures
// -----------------------------------------------------------------------------

export interface ITimetableExportDay {
  dayOfWeek: DayOfWeek;
  periods: ITimetableExportPeriod[];
  entries: ITimetableExportEntry[];
}

export interface ITimetableExportClass {
  classArmId: string;
  classArmName: string;
  classLevel: string;
  days: ITimetableExportDay[];
}

export interface ITimetableExportDocument {
  metadata: ITimetableExportMetadata;
  classes: ITimetableExportClass[];
}

// -----------------------------------------------------------------------------
// PDF layout
// -----------------------------------------------------------------------------

export interface IPdfPageDimensions {
  width: number;
  height: number;
}

export interface ITimetablePdfLayout {
  pageSize: ResolvedPdfPageSize;
  orientation: PdfOrientation;

  margins: {
    top: number;
    right: number;
    bottom: number;
    left: number;
  };

  dimensions?: IPdfPageDimensions;
}

export const timetableExportDetailsSelect = {
  id: true,
  name: true,
  version: true,
  status: true,
  publishedAt: true,
  term: {
    select: {
      id: true,
      name: true,
      session: {
        select: {
          id: true,
          name: true,
          school: {
            select: {
              id: true,
              name: true,
              logoUrl: true,
              address: true,
              phone: true,
              workingDays: true,
            },
          },
        },
      },
    },
  },
} satisfies Prisma.TimetableSelect;

export type ITimetableExportDetails = Prisma.TimetableGetPayload<{
  select: typeof timetableExportDetailsSelect;
}>;
