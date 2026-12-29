import {
  ITimetableEntryCreate,
  ITimetableEntryResponse,
  ITimetableEntryUpdate,
} from "./timetable-entry.interface.js";
import { PrismaTx } from "@/types/general.js";
import { prisma } from "@/lib/prisma.js";
import { DayOfWeek } from "@/model/school/school.interface.js";
import { Prisma } from "@/generated/prisma/client.js";

export interface ITimetableEntryRepo {
  create(data: ITimetableEntryCreate): Promise<ITimetableEntryResponse>;
  findBySlots(
    timetableId: string,
    slots: { dayOfWeek: DayOfWeek; periodId: string; classArmId: string }[],
  ): Promise<ITimetableEntryResponse[]>;
  deleteBySlots(
    timetableId: string,
    slots: { dayOfWeek: DayOfWeek; periodId: string; classArmId: string }[],
  ): Promise<number>;
  createMany(
    entries: ITimetableEntryCreate[],
  ): Promise<ITimetableEntryResponse[]>;
  update(
    entryId: string,
    data: ITimetableEntryUpdate,
  ): Promise<ITimetableEntryResponse>;
  delete(entryId: string): Promise<ITimetableEntryResponse>;
  findById(entryId: string): Promise<ITimetableEntryResponse | null>;
  getWeeklyEntries(
    timetableId: string,
    schoolId: string,
  ): Promise<ITimetableEntryResponse[]>;
  getClassWeeklyEntries(
    timetableId: string,
    classArmId: string,
    schoolId: string,
  ): Promise<ITimetableEntryResponse[]>;
  getTeacherWeeklyEntries(
    timetableId: string,
    teacherId: string,
    schoolId: string,
  ): Promise<ITimetableEntryResponse[]>;
  getRoomWeeklyEntries(
    timetableId: string,
    roomId: string,
    schoolId: string,
  ): Promise<ITimetableEntryResponse[]>;
  getEntriesByDayAndPeriod(
    timetableId: string,
    dayOfWeek: DayOfWeek,
    periodId: string,
  ): Promise<ITimetableEntryResponse[]>;
  /**
   * Entries where this teacher is already booked at the given slot.
   * Pass `excludeClassArmIds` to ignore arms that are about to be replaced.
   */
  findTeacherConflicts(
    timetableId: string,
    teacherId: string,
    dayOfWeek: DayOfWeek,
    periodId: string,
    excludeClassArmIds?: string[],
  ): Promise<ITimetableEntryResponse[]>;
  resolveAssignments(ids: string[]): Promise<
    {
      id: string;
      teacherId: string;
      classArmId: string;
      periodsPerWeek: number;
      classArm: { name: string; classLevel: { name: string } };
    }[]
  >;

  transaction<T>(fn: (repo: ITimetableEntryRepo) => Promise<T>): Promise<T>;
}

const timetableEntrySelect = {
  id: true,
  timetableId: true,
  dayOfWeek: true,
  periodId: true,
  assignmentId: true,
  teacherId: true,
  classArmId: true,
  roomId: true,
  isLocked: true,
  note: true,
  period: {
    select: {
      id: true,
      name: true,
      sequence: true,
      startTime: true,
      endTime: true,
      kind: true,
    },
  },
  assignment: {
    select: {
      id: true,
      subject: {
        select: {
          id: true,
          name: true,
          code: true,
        },
      },
      teacher: {
        select: {
          id: true,
          title: true,
          firstName: true,
          lastName: true,
        },
      },
      classArm: {
        select: {
          id: true,
          name: true,
          classLevel: {
            select: {
              id: true,
              name: true,
            },
          },
        },
      },
    },
  },
  room: {
    select: {
      id: true,
      name: true,
      type: true,
    },
  },
} satisfies Prisma.TimetableEntrySelect;

const SLOT_ORDER = [
  { dayOfWeek: "asc" },
  { period: { sequence: "asc" } },
] satisfies Prisma.TimetableEntryOrderByWithRelationInput[];

/** Maps a create DTO to Prisma's create data (shared by create and bulk insert). */
const toCreateData = (
  e: ITimetableEntryCreate,
): Prisma.TimetableEntryUncheckedCreateInput => ({
  timetableId: e.timetableId,
  dayOfWeek: e.dayOfWeek,
  periodId: e.periodId,
  assignmentId: e.assignmentId,
  teacherId: e.teacherId,
  classArmId: e.classArmId,
  roomId: e.roomId || null,
  isLocked: e.isLocked ?? false,
  note: e.note ?? null,
  ...(e.createdById !== undefined && { createdById: e.createdById }),
  ...(e.updatedById !== undefined && { updatedById: e.updatedById }),
});

export class TimetableEntryRepo implements ITimetableEntryRepo {
  constructor(private readonly db: PrismaTx = prisma) {}

  async create(data: ITimetableEntryCreate): Promise<ITimetableEntryResponse> {
    return this.db.timetableEntry.create({
      data: toCreateData(data),
      select: timetableEntrySelect,
    });
  }
  async findBySlots(
    timetableId: string,
    slots: { dayOfWeek: DayOfWeek; periodId: string; classArmId: string }[],
  ): Promise<ITimetableEntryResponse[]> {
    if (slots.length === 0) return [];
    return this.db.timetableEntry.findMany({
      where: {
        timetableId,
        OR: slots.map((s) => ({
          dayOfWeek: s.dayOfWeek,
          periodId: s.periodId,
          classArmId: s.classArmId,
        })),
      },
      select: timetableEntrySelect,
    });
  }

  async deleteBySlots(
    timetableId: string,
    slots: { dayOfWeek: DayOfWeek; periodId: string; classArmId: string }[],
  ): Promise<number> {
    if (slots.length === 0) return 0;
    const { count } = await this.db.timetableEntry.deleteMany({
      where: {
        timetableId,
        OR: slots.map((s) => ({
          dayOfWeek: s.dayOfWeek,
          periodId: s.periodId,
          classArmId: s.classArmId,
        })),
      },
    });
    return count;
  }

  async createMany(
    entries: ITimetableEntryCreate[],
  ): Promise<ITimetableEntryResponse[]> {
    if (entries.length === 0) return [];
    const created = await this.db.timetableEntry.createManyAndReturn({
      data: entries.map(toCreateData),
    });

    return this.db.timetableEntry.findMany({
      where: { id: { in: created.map((entry) => entry.id) } },
      select: timetableEntrySelect,
    });
  }

  async update(
    entryId: string,
    data: ITimetableEntryUpdate,
  ): Promise<ITimetableEntryResponse> {
    // teacherId and classArmId are copies of the assignment's values, so
    // refresh them whenever the assignment changes.
    const derived =
      data.assignmentId !== undefined
        ? await this.db.teachingAssignment.findUniqueOrThrow({
            where: { id: data.assignmentId },
            select: { teacherId: true, classArmId: true },
          })
        : null;

    return this.db.timetableEntry.update({
      where: { id: entryId },
      data: {
        ...(data.dayOfWeek !== undefined && { dayOfWeek: data.dayOfWeek }),
        ...(data.periodId !== undefined && { periodId: data.periodId }),
        ...(data.assignmentId !== undefined && {
          assignmentId: data.assignmentId,
        }),
        ...(derived && {
          teacherId: derived.teacherId,
          classArmId: derived.classArmId,
        }),
        ...(data.roomId !== undefined && { roomId: data.roomId || null }),
        ...(data.note !== undefined && { note: data.note ?? null }),
      },
      select: timetableEntrySelect,
    });
  }

  async delete(entryId: string): Promise<ITimetableEntryResponse> {
    return this.db.timetableEntry.delete({
      where: { id: entryId },
      select: timetableEntrySelect,
    });
  }

  async findById(entryId: string): Promise<ITimetableEntryResponse | null> {
    return this.db.timetableEntry.findUnique({
      where: { id: entryId },
      select: timetableEntrySelect,
    });
  }

  async getWeeklyEntries(
    timetableId: string,
    schoolId: string,
  ): Promise<ITimetableEntryResponse[]> {
    return this.db.timetableEntry.findMany({
      where: {
        timetableId,
        timetable: {
          term: {
            session: {
              schoolId,
            },
          },
        },
      },
      select: timetableEntrySelect,
      orderBy: SLOT_ORDER,
    });
  }

  async getClassWeeklyEntries(
    timetableId: string,
    classArmId: string,
    schoolId: string,
  ): Promise<ITimetableEntryResponse[]> {
    return this.db.timetableEntry.findMany({
      where: {
        timetableId,
        classArmId,
        timetable: { term: { session: { schoolId } } },
      },
      select: timetableEntrySelect,
      orderBy: SLOT_ORDER,
    });
  }

  async getTeacherWeeklyEntries(
    timetableId: string,
    teacherId: string,
    schoolId: string,
  ): Promise<ITimetableEntryResponse[]> {
    return this.db.timetableEntry.findMany({
      where: {
        timetableId,
        // Resolve ownership through the assignment. TimetableEntry.teacherId
        // is a denormalized copy and can be stale after assignment changes.
        assignment: { teacherId },
        timetable: { term: { session: { schoolId } } },
      },
      select: timetableEntrySelect,
      orderBy: SLOT_ORDER,
    });
  }

  async getRoomWeeklyEntries(
    timetableId: string,
    roomId: string,
  ): Promise<ITimetableEntryResponse[]> {
    return this.db.timetableEntry.findMany({
      where: { timetableId, roomId },
      select: timetableEntrySelect,
      orderBy: SLOT_ORDER,
    });
  }

  async getEntriesByDayAndPeriod(
    timetableId: string,
    dayOfWeek: DayOfWeek,
    periodId: string,
  ): Promise<ITimetableEntryResponse[]> {
    return this.db.timetableEntry.findMany({
      where: { timetableId, dayOfWeek, periodId },
      select: timetableEntrySelect,
    });
  }

  async findTeacherConflicts(
    timetableId: string,
    teacherId: string,
    dayOfWeek: DayOfWeek,
    periodId: string,
    excludeClassArmIds: string[] = [],
  ): Promise<ITimetableEntryResponse[]> {
    return this.db.timetableEntry.findMany({
      where: {
        timetableId,
        teacherId,
        dayOfWeek,
        periodId,
        ...(excludeClassArmIds.length > 0 && {
          classArmId: { notIn: excludeClassArmIds },
        }),
      },
      select: timetableEntrySelect,
    });
  }
  async resolveAssignments(ids: string[]) {
    return this.db.teachingAssignment.findMany({
      where: { id: { in: ids } },
      select: {
        id: true,
        teacherId: true,
        classArmId: true,
        periodsPerWeek: true,
        classArm: {
          select: {
            name: true,
            classLevel: { select: { name: true } },
          },
        },
      },
    });
  }
  async transaction<T>(
    fn: (repo: ITimetableEntryRepo) => Promise<T>,
  ): Promise<T> {
    const run = (tx: PrismaTx) => fn(new TimetableEntryRepo(tx));

    // Already inside a transaction: reuse it instead of opening a second one.
    if (!("$transaction" in this.db)) return run(this.db);

    return this.db.$transaction((tx) => run(tx));
  }
}
