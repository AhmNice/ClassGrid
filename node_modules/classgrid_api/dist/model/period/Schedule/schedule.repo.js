import { Prisma } from "../../../generated/prisma/client.js";
import { prisma } from "../../../lib/prisma.js";
const isNotFound = (error) => error instanceof Prisma.PrismaClientKnownRequestError &&
    error.code === "P2025";
export class PeriodScheduleRepo {
    async create(data) {
        return await prisma.periodSchedule.create({
            data: {
                ...data,
                applicableDays: data.applicableDays,
            },
        });
    }
    async list(schoolId) {
        return await prisma.periodSchedule.findMany({
            where: { schoolId },
            orderBy: { name: "asc" },
        });
    }
    async getSchedulesByTimetableIdForExport(schoolId, timetableId) {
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
    async findById(schoolId, scheduleId) {
        return await prisma.periodSchedule.findFirst({
            where: { id: scheduleId, schoolId },
        });
    }
    async findByName(schoolId, name, excludeId) {
        return await prisma.periodSchedule.findFirst({
            where: {
                schoolId,
                name,
                ...(excludeId ? { NOT: { id: excludeId } } : {}),
            },
        });
    }
    async update(schoolId, id, data) {
        try {
            return await prisma.periodSchedule.update({
                where: { id },
                data: {
                    ...data,
                    applicableDays: data.applicableDays,
                },
            });
        }
        catch (error) {
            if (isNotFound(error))
                return null;
            throw error;
        }
    }
    async delete(schoolId, id) {
        const result = await prisma.periodSchedule.deleteMany({
            where: { id, schoolId },
        });
        return result.count > 0;
    }
    async getActiveSchedulesWithPeriods(schoolId) {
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
