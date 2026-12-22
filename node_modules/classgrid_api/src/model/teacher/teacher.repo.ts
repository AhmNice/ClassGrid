import { Prisma } from "@/generated/prisma/client.js";
import { prisma } from "@/lib/prisma.js";
import { PrismaTx } from "@/types/general.js";
import type { IListQuery, IPaginatedResult } from "@/types/pagination.js";
import type {
  ITeacher,
  ITeacherCreate,
  ITeacherUpdate,
} from "./teacher.interface.js";

type DuplicateFields = { email: string | null; staffCode: string | null };
type ExistingTeacher = { email: string | null; staffCode: string | null };

export interface ITeacherRepo {
  createTeacher(data: ITeacherCreate): Promise<ITeacher>;
  getTeachers(query: IListQuery): Promise<IPaginatedResult<ITeacher>>;
  findDuplicate(
    schoolId: string,
    fields: { email?: string; staffCode?: string },
    excludeId?: string,
  ): Promise<ITeacher | null>;
  findMultipleDuplicates(
    schoolId: string,
    fields: DuplicateFields[],
  ): Promise<ExistingTeacher[]>;
  getTeacherById(id: string): Promise<ITeacher | null>;
  updateTeacher(id: string, data: ITeacherUpdate): Promise<ITeacher | null>;
  deleteTeacher(id: string): Promise<boolean>;
  createMany(data: ITeacherCreate[]): Promise<ITeacher[]>;
  transaction<T>(fn: (repo: ITeacherRepo) => Promise<T>): Promise<T>;
}

const isNotFound = (e: unknown) =>
  e instanceof Prisma.PrismaClientKnownRequestError && e.code === "P2025";

export class TeacherRepo implements ITeacherRepo {
  constructor(private readonly db: PrismaTx = prisma) {}

  async createTeacher(data: ITeacherCreate): Promise<ITeacher> {
    return await this.db.teacher.create({ data });
  }

  async getTeachers(query: IListQuery): Promise<IPaginatedResult<ITeacher>> {
    const search = query.query?.trim();

    const where: Prisma.TeacherWhereInput = search
      ? {
          OR: (
            ["firstName", "lastName", "email", "phone", "staffCode"] as const
          ).map((field) => ({
            [field]: { contains: search, mode: "insensitive" as const },
          })),
        }
      : {};

    const page = query.page ?? 1;
    const limit = query.limit ?? 20;

    // Use Promise.all so this works seamlessly whether `this.db` is `prisma` or `tx`
    const [data, total] = await Promise.all([
      this.db.teacher.findMany({
        where,
        skip: (page - 1) * limit,
        take: limit,
        orderBy: [{ lastName: "asc" }, { firstName: "asc" }, { id: "asc" }],
      }),
      this.db.teacher.count({ where }),
    ]);

    return { items: data, total, page, limit };
  }

  async getTeacherById(id: string): Promise<ITeacher | null> {
    return await this.db.teacher.findUnique({ where: { id } });
  }

  async updateTeacher(
    id: string,
    data: ITeacherUpdate,
  ): Promise<ITeacher | null> {
    try {
      return await this.db.teacher.update({ where: { id }, data });
    } catch (e) {
      if (isNotFound(e)) return null;
      throw e;
    }
  }

  async findDuplicate(
    schoolId: string,
    fields: { email?: string; staffCode?: string },
    excludeId?: string,
  ): Promise<ITeacher | null> {
    const conditions: Prisma.TeacherWhereInput[] = [];
    if (fields.email)
      conditions.push({ email: { equals: fields.email, mode: "insensitive" } });
    if (fields.staffCode)
      conditions.push({
        staffCode: { equals: fields.staffCode, mode: "insensitive" },
      });
    if (conditions.length === 0) return null;

    return await this.db.teacher.findFirst({
      where: {
        schoolId,
        OR: conditions,
        ...(excludeId && { id: { not: excludeId } }),
      },
    });
  }

  /**
   * Finds teachers in the database that match any of the given email or staffCode fields.
   * Returns an array of objects containing the email and staffCode of each matching teacher.
   * If no matches are found, returns an empty array.
   * @param schoolId - The ID of the school to search within.
   * @param fields - An array of objects containing email and/or staffCode fields to check for duplicates.
   * @returns A promise that resolves to an array of existing teachers with matching email or staffCode.
   */
  async findMultipleDuplicates(
    schoolId: string,
    fields: DuplicateFields[],
  ): Promise<ExistingTeacher[]> {
    const emails = [
      ...new Set(
        fields
          .map((field) => field.email)
          .filter((email): email is string => Boolean(email)),
      ),
    ];
    const staffCodes = [
      ...new Set(
        fields
          .map((field) => field.staffCode)
          .filter((staffCode): staffCode is string => Boolean(staffCode)),
      ),
    ];

    const duplicates: Prisma.TeacherWhereInput[] = [
      ...emails.map((email) => ({
        email: { equals: email, mode: "insensitive" as const },
      })),
      ...staffCodes.map((staffCode) => ({
        staffCode: { equals: staffCode, mode: "insensitive" as const },
      })),
    ];

    if (duplicates.length === 0) return [];

    return this.db.teacher.findMany({
      where: {
        schoolId,
        OR: duplicates,
      },
      select: { email: true, staffCode: true },
    });
  }
  async deleteTeacher(id: string): Promise<boolean> {
    try {
      await this.db.teacher.delete({ where: { id } });
      return true;
    } catch (e) {
      if (isNotFound(e)) return false;
      throw e;
    }
  }

  async createMany(data: ITeacherCreate[]): Promise<ITeacher[]> {
    if (data.length === 0) return [];

    await this.db.teacher.createMany({
      data,
      skipDuplicates: true,
    });

    const schoolIds = Array.from(new Set(data.map((item) => item.schoolId)));
    const emails = data
      .map((item) => item.email)
      .filter((email): email is string => Boolean(email));
    const staffCodes = data
      .map((item) => item.staffCode)
      .filter((code): code is string => Boolean(code));

    const orFilters: Prisma.TeacherWhereInput[] = [];
    if (emails.length > 0) {
      orFilters.push({ email: { in: emails } });
    }
    if (staffCodes.length > 0) {
      orFilters.push({ staffCode: { in: staffCodes } });
    }

    if (orFilters.length === 0) {
      return [];
    }

    return await this.db.teacher.findMany({
      where: {
        schoolId: { in: schoolIds },
        OR: orFilters,
      },
      orderBy: [{ lastName: "asc" }, { firstName: "asc" }, { id: "asc" }],
    });
  }

  async transaction<T>(fn: (repo: ITeacherRepo) => Promise<T>): Promise<T> {
    return prisma.$transaction(async (tx) => {
      const txRepo = new TeacherRepo(tx);
      return fn(txRepo);
    });
  }
}
