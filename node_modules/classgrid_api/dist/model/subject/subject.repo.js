import { Prisma } from "../../generated/prisma/client.js";
import { prisma } from "../../lib/prisma.js";
const subjectTrack = {
    academicTrack: { select: { id: true, name: true, isActive: true } },
};
const isNotFound = (error) => error instanceof Prisma.PrismaClientKnownRequestError &&
    error.code === "P2025";
export class SubjectRepo {
    async createSubject(data) {
        return await prisma.subject.create({
            data,
            include: subjectTrack,
        });
    }
    async createMany(data) {
        if (data.length === 0)
            return [];
        return await prisma.subject.createManyAndReturn({
            data,
            include: subjectTrack,
        });
    }
    async importMany(data) {
        if (!data.length)
            return { imported: [], alreadyPresent: [] };
        return await prisma.$transaction(async (tx) => {
            const schoolId = data[0].schoolId;
            const existing = await tx.subject.findMany({
                where: {
                    schoolId,
                    OR: data.flatMap(({ name, code }) => [
                        { name: { equals: name, mode: "insensitive" } },
                        ...(code
                            ? [{ code: { equals: code, mode: "insensitive" } }]
                            : []),
                    ]),
                },
                include: subjectTrack,
            });
            const present = data.filter((item) => existing.some((s) => s.name.toLowerCase() === item.name.toLowerCase() ||
                (!!item.code &&
                    s.code?.toLowerCase() === item.code.toLowerCase())));
            const alreadyPresent = existing.filter((s) => present.some((item) => s.name.toLowerCase() === item.name.toLowerCase() ||
                (!!item.code &&
                    s.code?.toLowerCase() === item.code.toLowerCase())));
            const pending = data.filter((item) => !present.includes(item));
            const imported = pending.length
                ? await tx.subject.createManyAndReturn({
                    data: pending,
                    include: subjectTrack,
                    skipDuplicates: true,
                })
                : [];
            return { imported, alreadyPresent };
        }, { isolationLevel: Prisma.TransactionIsolationLevel.Serializable });
    }
    async findDuplicate(schoolId, fields, excludeId) {
        const conditions = [];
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
        if (conditions.length === 0)
            return null;
        return await prisma.subject.findFirst({
            where: {
                schoolId,
                OR: conditions,
                ...(excludeId ? { NOT: { id: excludeId } } : {}),
            },
            include: subjectTrack,
        });
    }
    async getSubjects(query) {
        const search = query.query?.trim();
        const where = {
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
                orderBy: { [query.sortBy]: query.sortOrder },
                include: subjectTrack,
            }),
            prisma.subject.count({ where }),
        ]);
        return { items, total, page: query.page, limit: query.limit };
    }
    async getSubjectById(id, schoolId) {
        return await prisma.subject.findFirst({
            where: { id, ...(schoolId ? { schoolId } : {}) },
            include: subjectTrack,
        });
    }
    async updateSubject(id, schoolId, data) {
        try {
            const result = await prisma.subject.updateMany({
                where: { id, schoolId },
                data,
            });
            if (result.count === 0)
                return null;
            return await this.getSubjectById(id, schoolId);
        }
        catch (error) {
            if (isNotFound(error))
                return null;
            throw error;
        }
    }
    async deleteSubject(id, schoolId) {
        try {
            const result = await prisma.subject.deleteMany({
                where: { id, schoolId },
            });
            return result.count > 0;
        }
        catch (error) {
            if (isNotFound(error))
                return false;
            throw error;
        }
    }
    async findByIds(ids, schoolId) {
        return await prisma.subject.findMany({
            where: { id: { in: ids }, schoolId },
            select: { id: true, classStage: true },
        });
    }
}
