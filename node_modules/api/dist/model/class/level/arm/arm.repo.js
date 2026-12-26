import { prisma } from "../../../../lib/prisma.js";
export class ClassArmRepo {
    async createClassArm(data, schoolId) {
        return await prisma.classArm.create({ data: { ...data, schoolId } });
    }
    async getClassArms(classLevelId, query) {
        const where = {
            schoolId: query.schoolId,
            classLevelId,
            ...(query.query
                ? { name: { contains: query.query, mode: "insensitive" } }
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
    async getAllClassArms(query) {
        const where = {
            classLevel: { schoolId: query.schoolId },
            ...(query.query
                ? { name: { contains: query.query, mode: "insensitive" } }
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
    async getClassArmById(classLevelId, id, schoolId) {
        return await prisma.classArm.findFirst({
            where: { id, classLevelId, schoolId },
        });
    }
    async updateClassArm(classLevelId, id, data, schoolId) {
        const result = await prisma.classArm.updateMany({
            where: { id, classLevelId, schoolId },
            data,
        });
        if (result.count === 0)
            return null;
        return await prisma.classArm.findFirst({
            where: { id, classLevelId, schoolId },
        });
    }
    async deleteClassArm(classLevelId, id, schoolId) {
        const result = await prisma.classArm.deleteMany({
            where: { id, classLevelId, schoolId },
        });
        return result.count > 0;
    }
}
export const classArmRepo = new ClassArmRepo();
