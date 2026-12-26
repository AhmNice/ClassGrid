import { prisma } from "../../../lib/prisma.js";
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
};
const SLOT_ORDER = [
    { dayOfWeek: "asc" },
    { period: { sequence: "asc" } },
];
/** Maps a create DTO to Prisma's create data (shared by create and bulk insert). */
const toCreateData = (e) => ({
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
export class TimetableEntryRepo {
    db;
    constructor(db = prisma) {
        this.db = db;
    }
    async create(data) {
        return this.db.timetableEntry.create({
            data: toCreateData(data),
            select: timetableEntrySelect,
        });
    }
    async findBySlots(timetableId, slots) {
        if (slots.length === 0)
            return [];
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
    async deleteBySlots(timetableId, slots) {
        if (slots.length === 0)
            return 0;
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
    async createMany(entries) {
        if (entries.length === 0)
            return [];
        const created = await this.db.timetableEntry.createManyAndReturn({
            data: entries.map(toCreateData),
        });
        return this.db.timetableEntry.findMany({
            where: { id: { in: created.map((entry) => entry.id) } },
            select: timetableEntrySelect,
        });
    }
    async update(entryId, data) {
        // teacherId and classArmId are copies of the assignment's values, so
        // refresh them whenever the assignment changes.
        const derived = data.assignmentId !== undefined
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
    async delete(entryId) {
        return this.db.timetableEntry.delete({
            where: { id: entryId },
            select: timetableEntrySelect,
        });
    }
    async findById(entryId) {
        return this.db.timetableEntry.findUnique({
            where: { id: entryId },
            select: timetableEntrySelect,
        });
    }
    async getWeeklyEntries(timetableId, schoolId) {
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
    async getClassWeeklyEntries(timetableId, classArmId, schoolId) {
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
    async getTeacherWeeklyEntries(timetableId, teacherId, schoolId) {
        return this.db.timetableEntry.findMany({
            where: {
                timetableId,
                teacherId,
                timetable: { term: { session: { schoolId } } },
            },
            select: timetableEntrySelect,
            orderBy: SLOT_ORDER,
        });
    }
    async getRoomWeeklyEntries(timetableId, roomId) {
        return this.db.timetableEntry.findMany({
            where: { timetableId, roomId },
            select: timetableEntrySelect,
            orderBy: SLOT_ORDER,
        });
    }
    async getEntriesByDayAndPeriod(timetableId, dayOfWeek, periodId) {
        return this.db.timetableEntry.findMany({
            where: { timetableId, dayOfWeek, periodId },
            select: timetableEntrySelect,
        });
    }
    async findTeacherConflicts(timetableId, teacherId, dayOfWeek, periodId, excludeClassArmIds = []) {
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
    async resolveAssignments(ids) {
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
    async transaction(fn) {
        const run = (tx) => fn(new TimetableEntryRepo(tx));
        // Already inside a transaction: reuse it instead of opening a second one.
        if (!("$transaction" in this.db))
            return run(this.db);
        return this.db.$transaction((tx) => run(tx));
    }
}
