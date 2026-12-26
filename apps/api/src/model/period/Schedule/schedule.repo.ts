import { Prisma } from "@/generated/prisma/client.js";
import type { PeriodKind } from "@/generated/prisma/enums.js";
import { prisma } from "@/lib/prisma.js";
import type {
  DayOfWeek,
  IPeriodSchedule,
  IPeriodScheduleCreate,
  IPeriodScheduleUpdate,
  PeriodScheduleKind,
} from "./schedule.interface.js";
import { ITimetableExportPeriodSchedule } from "@/service/export/pdf/timetable/timetable-export.types.js";

export interface IPeriodScheduleRepo {
  create(data: IPeriodScheduleCreate): Promise<IPeriodSchedule>;
  list(schoolId: string): Promise<IPeriodSchedule[]>;
  getSchedulesByTimetableIdForExport(
    schoolId: string,
    timetableId: string,
  ): Promise<ITimetableExportPeriodSchedule[]>;
  findById(
    schoolId: string,
    scheduleId: string,
  ): Promise<IPeriodSchedule | null>;
  findByName(
    schoolId: string,
    name: PeriodScheduleKind,
    excludeId?: string,
  ): Promise<IPeriodSchedule | null>;
  update(
    schoolId: string,
    scheduleId: string,
    data: IPeriodScheduleUpdate,
  ): Promise<IPeriodSchedule | null>;
  delete(schoolId: string, scheduleId: string): Promise<boolean>;
  getActiveSchedulesWithPeriods(
    schoolId: string,
  ): Promise<ITimetableExportPeriodSchedule[]>;
}

const isNotFound = (error: unknown) =>
  error instanceof Prisma.PrismaClientKnownRequestError &&
  error.code === "P2025";

export class PeriodScheduleRepo implements IPeriodScheduleRepo {
  async create(data: IPeriodScheduleCreate): Promise<IPeriodSchedule> {
    return await prisma.periodSchedule.create({
      data: {
        ...data,
        applicableDays: data.applicableDays as DayOfWeek[],
      },
    });
  }

  async list(schoolId: string): Promise<IPeriodSchedule[]> {
    return await prisma.periodSchedule.findMany({
      where: { schoolId },
      orderBy: { name: "asc" },
    });
  }
  async getSchedulesByTimetableIdForExport(
    schoolId: string,
    timetableId: string,
  ): Promise<ITimetableExportPeriodSchedule[]> {
    return await prisma.periodSchedule.findMany({
      where: {
        schoolId,
        periods: {
          some: {
            entries: {
              some: { timetableId },
            },
          },
        },
      },
      select: {
        id: true,
        name: true,
        applicableDays: true,
        periods: {
          where: {
            isActive: true,
          },
          select: {
            id: true,
            name: true,
            sequence: true,
            startTime: true,
            endTime: true,
            kind: true,
          },
          orderBy: {
            sequence: "asc",
          },
        },
      },
      orderBy: {
        name: "asc",
      },
    });
  }
  async findById(
    schoolId: string,
    scheduleId: string,
  ): Promise<IPeriodSchedule | null> {
    return await prisma.periodSchedule.findFirst({
      where: { id: scheduleId, schoolId },
    });
  }

  async findByName(
    schoolId: string,
    name: PeriodScheduleKind,
    excludeId?: string,
  ): Promise<IPeriodSchedule | null> {
    return await prisma.periodSchedule.findFirst({
      where: {
        schoolId,
        name,
        ...(excludeId ? { NOT: { id: excludeId } } : {}),
      },
    });
  }

  async update(
    schoolId: string,
    id: string,
    data: IPeriodScheduleUpdate,
  ): Promise<IPeriodSchedule | null> {
    try {
      return await prisma.periodSchedule.update({
        where: { id },
        data: {
          ...data,
          applicableDays: data.applicableDays as DayOfWeek[] | undefined,
        },
      });
    } catch (error) {
      if (isNotFound(error)) return null;
      throw error;
    }
  }

  async delete(schoolId: string, id: string): Promise<boolean> {
    const result = await prisma.periodSchedule.deleteMany({
      where: { id, schoolId },
    });
    return result.count > 0;
  }

  async getActiveSchedulesWithPeriods(schoolId: string) {
    return prisma.periodSchedule.findMany({
      where: {
        schoolId,
        isActive: true,
      },
      select: {
        id: true,
        name: true,
        applicableDays: true,
        periods: {
          where: {
            isActive: true,
          },
          select: {
            id: true,
            name: true,
            sequence: true,
            startTime: true,
            endTime: true,
            kind: true,
          },
          orderBy: {
            sequence: "asc",
          },
        },
      },
      orderBy: {
        name: "asc",
      },
    });
  }
}

export const periodScheduleRepo = new PeriodScheduleRepo();
