import { prisma } from "@/lib/prisma.js";
import type {
  IGenerateTimetableInput,
  IPlacedLesson,
} from "@/service/generator/generator.types.js";
import type { ITimetable } from "@/model/timetable/timetable.interface.js";
import type {
  ITimetableEntryCreate,
  ITimetableEntryResponse,
} from "@/model/timetable/entry/timetable-entry.interface.js";
import type { IPaginatedResult } from "@/types/pagination.js";
import { TimetableEntryRepo } from "@/model/timetable/entry/timetabel-entry.repo.js";

export type TimetableGenerationStatus =
  "PENDING" | "RUNNING" | "SUCCEEDED" | "FAILED" | "CANCELLED";

export interface ITimetableGenerationJob {
  id: string;
  sessionId: string;
  schoolId: string;
  requestedTermId: string | null;
  requestedName: string | null;
  requestedById: string | null;
  status: TimetableGenerationStatus;
  startedAt: Date | null;
  createdAt: Date;
}

export interface ITimetableGenerationStatus {
  id: string;
  status: TimetableGenerationStatus;
  timetableId: string | null;
  error: string | null;
  createdAt: Date;
  startedAt: Date | null;
  completedAt: Date | null;
  executionTimeMs: number | null;
}

export interface ITimetableGenerationHistoryItem extends ITimetableGenerationStatus {
  requestedName: string | null;
  termName: string | null;
}

export interface IGenerationContext {
  sessionId: string;
  input: IGenerateTimetableInput;
}

export interface IGeneratedTimetable {
  timetable: ITimetable;
  entries: ITimetableEntryResponse[];
  generationId: string;
}

export interface IGeneratedTimetableWrite {
  job: Omit<ITimetableGenerationJob, "requestedTermId" | "requestedName"> & {
    requestedTermId: string;
    requestedName: string;
  };
  placements: IPlacedLesson[];
  completedAt: Date;
  executionTimeMs: number;
}

export interface ITimetableGenerationRepo {
  enqueue(
    termId: string,
    schoolId: string,
    name: string,
    requestedById: string,
  ): Promise<ITimetableGenerationStatus | null>;
  getStatus(
    generationId: string,
    schoolId: string,
  ): Promise<ITimetableGenerationStatus | null>;
  listHistory(
    schoolId: string,
    page: number,
    limit: number,
  ): Promise<IPaginatedResult<ITimetableGenerationHistoryItem>>;
  requeueInterrupted(): Promise<number>;
  claimNextPending(): Promise<ITimetableGenerationJob | null>;
  getContext(
    termId: string,
    sessionId: string,
  ): Promise<IGenerationContext | null>;
  saveGeneratedTimetable(
    input: IGeneratedTimetableWrite,
  ): Promise<IGeneratedTimetable>;
  failJob(
    generationId: string,
    error: string,
    completedAt: Date,
    executionTimeMs: number,
  ): Promise<void>;
}

const generationStatusSelect = {
  id: true,
  status: true,
  timetableId: true,
  error: true,
  createdAt: true,
  startedAt: true,
  completedAt: true,
  executionTimeMs: true,
} as const;

export class TimetableGenerationRepo implements ITimetableGenerationRepo {
  async enqueue(
    termId: string,
    schoolId: string,
    name: string,
    requestedById: string,
  ): Promise<ITimetableGenerationStatus | null> {
    const term = await prisma.term.findFirst({
      where: { id: termId, session: { schoolId } },
      select: { sessionId: true },
    });
    if (!term) return null;

    return prisma.timetableGeneration.create({
      data: {
        sessionId: term.sessionId,
        requestedTermId: termId,
        requestedName: name,
        requestedById,
      },
      select: generationStatusSelect,
    });
  }

  async getStatus(
    generationId: string,
    schoolId: string,
  ): Promise<ITimetableGenerationStatus | null> {
    return prisma.timetableGeneration.findFirst({
      where: {
        id: generationId,
        session: { schoolId },
      },
      select: generationStatusSelect,
    });
  }

  async listHistory(
    schoolId: string,
    page: number,
    limit: number,
  ): Promise<IPaginatedResult<ITimetableGenerationHistoryItem>> {
    const where = { session: { schoolId } };
    const [jobs, total] = await prisma.$transaction([
      prisma.timetableGeneration.findMany({
        where,
        skip: (page - 1) * limit,
        take: limit,
        orderBy: [{ createdAt: "desc" }, { id: "desc" }],
        select: {
          ...generationStatusSelect,
          requestedName: true,
          requestedTerm: { select: { name: true } },
        },
      }),
      prisma.timetableGeneration.count({ where }),
    ]);

    return {
      items: jobs.map(({ requestedTerm, ...job }) => ({
        ...job,
        termName: requestedTerm?.name ?? null,
      })),
      total,
      page,
      limit,
    };
  }

  async requeueInterrupted(): Promise<number> {
    const result = await prisma.timetableGeneration.updateMany({
      where: { status: "RUNNING" },
      data: { status: "PENDING", startedAt: null },
    });
    return result.count;
  }

  async claimNextPending(): Promise<ITimetableGenerationJob | null> {
    const candidate = await prisma.timetableGeneration.findFirst({
      where: { status: "PENDING" },
      orderBy: { createdAt: "asc" },
      select: { id: true },
    });
    if (!candidate) return null;

    const startedAt = new Date();
    const claimed = await prisma.timetableGeneration.updateMany({
      where: { id: candidate.id, status: "PENDING" },
      data: { status: "RUNNING", startedAt },
    });
    if (claimed.count !== 1) return null;

    return prisma.timetableGeneration
      .findUnique({
        where: { id: candidate.id },
        select: {
          id: true,
          sessionId: true,
          requestedTermId: true,
          requestedName: true,
          requestedById: true,
          status: true,
          startedAt: true,
          createdAt: true,
          session: { select: { schoolId: true } },
        },
      })
      .then((job) =>
        job
          ? {
              id: job.id,
              sessionId: job.sessionId,
              schoolId: job.session.schoolId,
              requestedTermId: job.requestedTermId,
              requestedName: job.requestedName,
              requestedById: job.requestedById,
              status: job.status,
              startedAt: job.startedAt,
              createdAt: job.createdAt,
            }
          : null,
      );
  }

  async getContext(
    termId: string,
    sessionId: string,
  ): Promise<IGenerationContext | null> {
    const term = await prisma.term.findFirst({
      where: { id: termId, sessionId },
      select: {
        sessionId: true,
        session: {
          select: {
            schoolId: true,
            school: {
              select: {
                workingDays: true,
                timetableConfig: {
                  select: {
                    defaultMaxPeriodsPerDay: true,
                    defaultMaxConsecutiveBlocks: true,
                    defaultMaxTeacherPeriodsPerWeek: true,
                    morningStartTime: true,
                    afternoonStartTime: true,
                  },
                },
              },
            },
          },
        },
      },
    });
    if (!term) return null;

    const [assignments, periods, periodSchedules, teacherAvailability] =
      await Promise.all([
        prisma.teachingAssignment.findMany({
          where: { sessionId: term.sessionId },
          select: {
            id: true,
            teacherId: true,
            subjectId: true,
            subject: {
              select: {
                name: true,
                preferredTimeOfDay: true,
                restrictedTimeOfDay: true,
              },
            },
            classArmId: true,
            classArm: {
              select: {
                name: true,
                classLevel: { select: { name: true } },
              },
            },
            periodsPerWeek: true,
            isActive: true,
            requiresDoublePeriod: true,
            maxPeriodsPerDay: true,
          },
        }),
        prisma.period.findMany({
          where: { schoolId: term.session.schoolId },
          select: {
            id: true,
            name: true,
            sequence: true,
            kind: true,
            startTime: true,
            endTime: true,
            isActive: true,
            periodScheduleId: true,
          },
        }),
        prisma.periodSchedule.findMany({
          where: { schoolId: term.session.schoolId },
          select: {
            id: true,
            name: true,
            applicableDays: true,
            isActive: true,
          },
        }),
        prisma.teacherAvailability.findMany({
          where: {
            teacher: { schoolId: term.session.schoolId },
            period: { schoolId: term.session.schoolId },
          },
          select: {
            teacherId: true,
            dayOfWeek: true,
            periodId: true,
            status: true,
          },
        }),
      ]);

    const config = term.session.school.timetableConfig;
    return {
      sessionId: term.sessionId,
      input: {
        days: term.session.school.workingDays,
        timeOfDaySettings: {
          morningStartTime: config?.morningStartTime ?? "08:00",
          afternoonStartTime: config?.afternoonStartTime ?? "12:00",
        },
        periods,
        periodSchedules,
        assignments: assignments.map(
          ({ subject, classArm, ...assignment }) => ({
            ...assignment,
            subjectName: subject.name,
            classArmName: `${classArm.classLevel.name} ${classArm.name}`,
            preferredTimeOfDay: subject.preferredTimeOfDay,
            restrictedTimeOfDay: subject.restrictedTimeOfDay,
          }),
        ),
        teacherAvailability,
        defaultMaxPeriodsPerDay: config?.defaultMaxPeriodsPerDay ?? 2,
        maxConsecutivePeriods: config?.defaultMaxConsecutiveBlocks ?? 3,
        maxTeacherPeriodsPerWeek: config?.defaultMaxTeacherPeriodsPerWeek ?? 25,
      },
    };
  }

  async saveGeneratedTimetable(
    input: IGeneratedTimetableWrite,
  ): Promise<IGeneratedTimetable> {
    return prisma.$transaction(async (tx) => {
      await tx.$queryRaw`
  SELECT pg_advisory_xact_lock(hashtext(${input.job.requestedTermId}))::text AS locked
`;
      const currentVersion = await tx.timetable.aggregate({
        where: { termId: input.job.requestedTermId },
        _max: { version: true },
      });
      const timetable = await tx.timetable.create({
        data: {
          termId: input.job.requestedTermId,
          name: input.job.requestedName,
          version: (currentVersion._max.version ?? 0) + 1,
          createdById: input.job.requestedById,
        },
      });

      const entryInputs: ITimetableEntryCreate[] = input.placements.flatMap(
        (placement) =>
          placement.periods.map((period) => ({
            timetableId: timetable.id,
            dayOfWeek: placement.day,
            periodId: period.id,
            assignmentId: placement.lesson.assignmentId,
            teacherId: placement.lesson.teacherId,
            classArmId: placement.lesson.classArmId,
            roomId: null,
            isLocked: false,
            note: null,
            createdById: input.job.requestedById ?? undefined,
          })),
      );
      const entries = await new TimetableEntryRepo(tx).createMany(entryInputs);
      await tx.timetableGeneration.update({
        where: { id: input.job.id },
        data: {
          timetableId: timetable.id,
          status: "SUCCEEDED",
          completedAt: input.completedAt,
          executionTimeMs: input.executionTimeMs,
        },
      });

      return { timetable, entries, generationId: input.job.id };
    });
  }

  async failJob(
    generationId: string,
    error: string,
    completedAt: Date,
    executionTimeMs: number,
  ): Promise<void> {
    await prisma.timetableGeneration.updateMany({
      where: { id: generationId, status: "RUNNING" },
      data: {
        status: "FAILED",
        error,
        completedAt,
        executionTimeMs,
      },
    });
  }
}
