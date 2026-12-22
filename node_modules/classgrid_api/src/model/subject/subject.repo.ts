import { Prisma } from "@/generated/prisma/client.js";
import { prisma } from "@/lib/prisma.js";
import type { IPaginatedResult } from "@/types/pagination.js";
import type {
  ISubject,
  ISubjectCreate,
  ISubjectListQuery,
  ISubjectUpdate,
} from "./subject.interface.js";

export interface ISubjectRepo {
  createSubject(data: ISubjectCreate): Promise<ISubject>;
  createMany(data: ISubjectCreate[]): Promise<ISubject[]>;
  importMany(
    data: ISubjectCreate[],
  ): Promise<{ imported: ISubject[]; alreadyPresent: ISubject[] }>;
  findDuplicate(
    schoolId: string,
    fields: { name?: string; code?: string },
    excludeId?: string,
  ): Promise<ISubject | null>;
  getSubjects(query: ISubjectListQuery): Promise<IPaginatedResult<ISubject>>;
  getSubjectById(id: string, schoolId?: string): Promise<ISubject | null>;
  updateSubject(
    id: string,
    schoolId: string,
    data: ISubjectUpdate,
  ): Promise<ISubject | null>;
  deleteSubject(id: string, schoolId: string): Promise<boolean>;
  findByIds(
    ids: string[],
    schoolId: string,
  ): Promise<Pick<ISubject, "id" | "classStage">[]>;
}

const subjectTrack = {
  academicTrack: { select: { id: true, name: true, isActive: true } },
} satisfies Prisma.SubjectInclude;

const isNotFound = (error: unknown) =>
  error instanceof Prisma.PrismaClientKnownRequestError &&
  error.code === "P2025";

export class SubjectRepo implements ISubjectRepo {
  async createSubject(data: ISubjectCreate): Promise<ISubject> {
    return await prisma.subject.create({
      data,
      include: subjectTrack,
    });
  }
  async createMany(data: ISubjectCreate[]): Promise<ISubject[]> {
    if (data.length === 0) return [];

    return await prisma.subject.createManyAndReturn({
      data,
      include: subjectTrack,
    });
  }
  async importMany(
    data: ISubjectCreate[],
  ): Promise<{ imported: ISubject[]; alreadyPresent: ISubject[] }> {
    if (!data.length) return { imported: [], alreadyPresent: [] };
    return await prisma.$transaction(
      async (tx) => {
        const schoolId = data[0].schoolId;
        const existing = await tx.subject.findMany({
          where: {
            schoolId,
            OR: data.flatMap(({ name, code }) => [
              { name: { equals: name, mode: "insensitive" as const } },
              ...(code
                ? [{ code: { equals: code, mode: "insensitive" as const } }]
                : []),
            ]),
          },
          include: subjectTrack,
        });
        const present = data.filter((item) =>
          existing.some(
            (s) =>
              s.name.toLowerCase() === item.name.toLowerCase() ||
              (!!item.code &&
                s.code?.toLowerCase() === item.code.toLowerCase()),
          ),
        );
        const alreadyPresent = existing.filter((s) =>
          present.some(
            (item) =>
              s.name.toLowerCase() === item.name.toLowerCase() ||
              (!!item.code &&
                s.code?.toLowerCase() === item.code.toLowerCase()),
          ),
        );
        const pending = data.filter((item) => !present.includes(item));
        const imported = pending.length
          ? await tx.subject.createManyAndReturn({
              data: pending,
              include: subjectTrack,
              skipDuplicates: true,
            })
          : [];
        return { imported, alreadyPresent };
      },
      { isolationLevel: Prisma.TransactionIsolationLevel.Serializable },
    );
  }
  async findDuplicate(
    schoolId: string,
    fields: { name?: string; code?: string },
    excludeId?: string,
  ): Promise<ISubject | null> {
    const conditions: Prisma.SubjectWhereInput[] = [];
    if (fields.name) {
      conditions.push({
        name: { equals: fields.name, mode: "insensitive" },
      });
    }
    if (fields.code) {
      conditions.push({
        code: { equals: fields.code, mode: "insensitive" },
      });
    }
    if (conditions.length === 0) return null;
    return await prisma.subject.findFirst({
      where: {
        schoolId,
        OR: conditions,
        ...(excludeId ? { NOT: { id: excludeId } } : {}),
      },
      include: subjectTrack,
    });
  }
  async getSubjects(
    query: ISubjectListQuery,
  ): Promise<IPaginatedResult<ISubject>> {
    const search = query.query?.trim();
    const where: Prisma.SubjectWhereInput = {
      schoolId: query.schoolId,
      ...(query.isActive === undefined ? {} : { isActive: query.isActive }),
      ...(search
        ? {
            OR: [
              { name: { contains: search, mode: "insensitive" } },
              { code: { contains: search, mode: "insensitive" } },
            ],
          }
        : {}),
    };
    const [items, total] = await prisma.$transaction([
      prisma.subject.findMany({
        where,
        skip: (query.page - 1) * query.limit,
        take: query.limit,
        orderBy: { [query.sortBy as string]: query.sortOrder },
        include: subjectTrack,
      }),
      prisma.subject.count({ where }),
    ]);
    return { items, total, page: query.page, limit: query.limit };
  }

  async getSubjectById(
    id: string,
    schoolId?: string,
  ): Promise<ISubject | null> {
    return await prisma.subject.findFirst({
      where: { id, ...(schoolId ? { schoolId } : {}) },
      include: subjectTrack,
    });
  }

  async updateSubject(
    id: string,
    schoolId: string,
    data: ISubjectUpdate,
  ): Promise<ISubject | null> {
    try {
      const result = await prisma.subject.updateMany({
        where: { id, schoolId },
        data,
      });
      if (result.count === 0) return null;
      return await this.getSubjectById(id, schoolId);
    } catch (error) {
      if (isNotFound(error)) return null;
      throw error;
    }
  }

  async deleteSubject(id: string, schoolId: string): Promise<boolean> {
    try {
      const result = await prisma.subject.deleteMany({
        where: { id, schoolId },
      });
      return result.count > 0;
    } catch (error) {
      if (isNotFound(error)) return false;
      throw error;
    }
  }
  async findByIds(
    ids: string[],
    schoolId: string,
  ): Promise<Pick<ISubject, "id" | "classStage">[]> {
    return await prisma.subject.findMany({
      where: { id: { in: ids }, schoolId },
      select: { id: true, classStage: true },
    });
  }
}
