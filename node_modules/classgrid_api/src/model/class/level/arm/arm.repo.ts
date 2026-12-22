import { prisma } from "@/lib/prisma.js";
import {
  IClassArm,
  IClassArmCreate,
  IClassArmItem,
  IClassArmListQuery,
  IClassArmUpdate,
} from "./arm.interface.js";
import { IPaginatedResult } from "@/types/pagination.js";

export interface IClassArmRepo {
  createClassArm(data: IClassArmCreate, schoolId: string): Promise<IClassArm>;
  getClassArms(
    classLevelId: string,
    query: IClassArmListQuery,
  ): Promise<IPaginatedResult<IClassArm>>;
  getClassArmById(
    classLevelId: string,
    id: string,
    schoolId: string,
  ): Promise<IClassArm | null>;
  updateClassArm(
    classLevelId: string,
    id: string,
    data: IClassArmUpdate,
    schoolId: string,
  ): Promise<IClassArm | null>;
  getAllClassArms: (
    query: IClassArmListQuery,
  ) => Promise<IPaginatedResult<IClassArmItem>>;
  deleteClassArm(
    classLevelId: string,
    id: string,
    schoolId: string,
  ): Promise<boolean>;
}
export class ClassArmRepo implements IClassArmRepo {
  async createClassArm(
    data: IClassArmCreate,
    schoolId: string,
  ): Promise<IClassArm> {
    return await prisma.classArm.create({ data: { ...data, schoolId } });
  }

  async getClassArms(
    classLevelId: string,
    query: IClassArmListQuery,
  ): Promise<IPaginatedResult<IClassArm>> {
    const where = {
      schoolId: query.schoolId,
      classLevelId,
      ...(query.query
        ? { name: { contains: query.query, mode: "insensitive" as const } }
        : {}),
      ...(query.isActive === undefined ? {} : { isActive: query.isActive }),
    };
    const [items, total] = await prisma.$transaction([
      prisma.classArm.findMany({
        where,
        skip: (query.page - 1) * query.limit,
        take: query.limit,
        orderBy: { [query.sortBy]: query.sortOrder },
      }),
      prisma.classArm.count({ where }),
    ]);
    return { items, total };
  }
  async getAllClassArms(
    query: IClassArmListQuery,
  ): Promise<IPaginatedResult<IClassArmItem>> {
    const where = {
      classLevel: { schoolId: query.schoolId },
      ...(query.query
        ? { name: { contains: query.query, mode: "insensitive" as const } }
        : {}),
      ...(query.isActive === undefined ? {} : { isActive: query.isActive }),
    };
    const [items, total] = await prisma.$transaction([
      prisma.classArm.findMany({
        where,
        select: {
          id: true,
          schoolId: true,
          name: true,
          classLevelId: true,
          academicTrackId: true,
          academicTrack: { select: { name: true } },
          isActive: true,
          createdAt: true,
          updatedAt: true,
          classLevel: {
            select: {
              id: true,
              stage: true,
              name: true,
              // track: true,
            },
          },
        },
        skip: (query.page - 1) * query.limit,
        take: query.limit,
        orderBy: { [query.sortBy]: query.sortOrder },
      }),
      prisma.classArm.count({ where }),
    ]);
    return { items, total };
  }

  async getClassArmById(
    classLevelId: string,
    id: string,
    schoolId: string,
  ): Promise<IClassArm | null> {
    return await prisma.classArm.findFirst({
      where: { id, classLevelId, schoolId },
    });
  }

  async updateClassArm(
    classLevelId: string,
    id: string,
    data: IClassArmUpdate,
    schoolId: string,
  ): Promise<IClassArm | null> {
    const result = await prisma.classArm.updateMany({
      where: { id, classLevelId, schoolId },
      data,
    });
    if (result.count === 0) return null;
    return await prisma.classArm.findFirst({
      where: { id, classLevelId, schoolId },
    });
  }

  async deleteClassArm(
    classLevelId: string,
    id: string,
    schoolId: string,
  ): Promise<boolean> {
    const result = await prisma.classArm.deleteMany({
      where: { id, classLevelId, schoolId },
    });
    return result.count > 0;
  }
}

export const classArmRepo = new ClassArmRepo();
