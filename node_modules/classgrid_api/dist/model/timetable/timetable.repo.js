import { prisma } from "../../lib/prisma.js";
import { timetableExportDetailsSelect, } from "../../service/export/pdf/timetable/timetable-export.types.js";
export class TimeTableRepo {
    db;
    constructor(db = prisma) {
        this.db = db;
    }
    async create(data) {
        return await this.db.timetable.create({
            data: {
                termId: data.termId,
                name: data.name,
                basedOnId: data.basedOnId ?? null,
                version: data.version,
            },
        });
    }
    async findById(id) {
        return await this.db.timetable.findUnique({ where: { id } });
    }
    async findByIdWithSession(id, schoolId) {
        const timetable = await this.db.timetable.findUnique({
            where: {
                id,
                term: {
                    session: {
                        schoolId,
                    },
                },
            },
            include: {
                term: {
                    include: {
                        session: true,
                    },
                },
            },
        });
        if (!timetable)
            return null;
        const { term, ...timetableFields } = timetable;
        return {
            ...timetableFields,
            sessionId: term.sessionId,
            sessionName: term.session.name,
            session: {
                termId: term.id,
                termName: term.name,
            },
        };
    }
    async getExportDetails(id, schoolId) {
        return this.db.timetable.findUnique({
            where: {
                id,
                term: {
                    session: {
                        schoolId,
                    },
                },
            },
            select: timetableExportDetailsSelect,
        });
    }
    async findMany(query) {
        const timetables = await this.db.timetable.findMany({
            where: {
                ...(query.termId ? { termId: query.termId } : {}),
                term: {
                    session: {
                        schoolId: query.schoolId,
                        ...(query.sessionId ? { id: query.sessionId } : {}),
                    },
                },
            },
            include: {
                _count: {
                    select: { entries: true },
                },
            },
            orderBy: [{ termId: "asc" }, { version: "desc" }],
        });
        return timetables.map(({ _count, ...timetable }) => ({
            ...timetable,
            entriesCount: _count.entries,
        }));
    }
    async getTodayUpcomingSource(schoolId, today, dayOfWeek) {
        const school = await this.db.school.findUnique({
            where: { id: schoolId },
            select: {
                workingDays: true,
                classArms: {
                    where: { isActive: true, classLevel: { isActive: true } },
                    select: {
                        id: true,
                        name: true,
                        classLevel: { select: { name: true } },
                    },
                    orderBy: [{ classLevel: { rank: "asc" } }, { name: "asc" }],
                },
                academicSessions: {
                    where: {
                        isCurrent: true,
                        // startDate: { lte: today },
                        // endDate: { gte: today },
                    },
                    take: 1,
                    select: {
                        terms: {
                            // Prefer the current term while allowing a published timetable
                            // to remain discoverable if that flag is missing or stale.
                            orderBy: [{ isCurrent: "desc" }, { startDate: "desc" }],
                            select: {
                                timetables: {
                                    where: { status: "PUBLISHED" },
                                    take: 1,
                                    select: {
                                        entries: {
                                            where: {
                                                dayOfWeek,
                                                period: { kind: "LESSON" },
                                            },
                                            select: {
                                                id: true,
                                                classArmId: true,
                                                period: {
                                                    select: {
                                                        startTime: true,
                                                        endTime: true,
                                                        kind: true,
                                                    },
                                                },
                                                assignment: {
                                                    select: {
                                                        subject: { select: { name: true } },
                                                        teacher: {
                                                            select: {
                                                                title: true,
                                                                firstName: true,
                                                                lastName: true,
                                                            },
                                                        },
                                                    },
                                                },
                                                room: { select: { name: true } },
                                            },
                                            orderBy: { period: { startTime: "asc" } },
                                        },
                                    },
                                },
                            },
                        },
                    },
                },
            },
        });
        if (!school)
            return null;
        const published = school.academicSessions[0]?.terms.flatMap((term) => term.timetables)[0] ??
            null;
        return {
            workingDays: school.workingDays,
            classArms: school.classArms.map((arm) => ({
                id: arm.id,
                name: arm.name,
                classLevelName: arm.classLevel.name,
            })),
            hasPublishedTimetable: published !== null,
            entries: published?.entries.map((entry) => ({
                id: entry.id,
                classArmId: entry.classArmId,
                startTime: entry.period.startTime,
                endTime: entry.period.endTime,
                kind: entry.period.kind,
                subjectName: entry.assignment.subject.name,
                teacherName: [
                    entry.assignment.teacher.title,
                    entry.assignment.teacher.firstName,
                    entry.assignment.teacher.lastName,
                ]
                    .filter(Boolean)
                    .join(" "),
                roomName: entry.room?.name ?? null,
            })) ?? [],
        };
    }
    async findPublishedByTerm(termId) {
        return await this.db.timetable.findFirst({
            where: { termId, status: "PUBLISHED" },
        });
    }
    async update(id, data) {
        return await this.db.timetable.update({
            where: { id },
            data,
        });
    }
    async duplicate(id, newName) {
        const timetable = await this.db.timetable.findUnique({
            where: { id },
        });
        if (!timetable) {
            throw new Error("Timetable not found");
        }
        const highestVersion = await this.db.timetable.aggregate({
            where: { termId: timetable.termId },
            _max: { version: true },
        });
        const nextVersion = (highestVersion._max.version ?? 0) + 1;
        const entries = await this.db.timetableEntry.findMany({
            where: { timetableId: timetable.id },
            select: {
                dayOfWeek: true,
                periodId: true,
                assignmentId: true,
                teacherId: true,
                classArmId: true,
                roomId: true,
                isLocked: true,
                note: true,
                createdById: true,
                updatedById: true,
            },
        });
        const duplicatedTimetable = await this.db.timetable.create({
            data: {
                termId: timetable.termId,
                name: newName,
                basedOnId: timetable.id,
                version: nextVersion,
            },
        });
        if (entries.length > 0) {
            await this.db.timetableEntry.createMany({
                data: entries.map((entry) => ({
                    ...entry,
                    timetableId: duplicatedTimetable.id,
                })),
            });
        }
        return duplicatedTimetable;
    }
    async isValidTargetForDuplication(id) {
        const timetable = await this.db.timetable.findUnique({
            where: { id },
        });
        return !!timetable && timetable.status === "PUBLISHED";
    }
    async transaction(fn) {
        return await prisma.$transaction(async (tx) => {
            const txRepo = new TimeTableRepo(tx);
            return await fn(txRepo);
        });
    }
    async markAsDraft(id) {
        const result = await this.db.timetable.updateMany({
            where: { id },
            data: { status: "DRAFT" },
        });
        if (result.count === 0)
            return null;
        return await this.db.timetable.findUnique({ where: { id } });
    }
    async markAsPublished(id) {
        const result = await this.db.timetable.updateMany({
            where: { id },
            data: {
                status: "PUBLISHED",
                publishedAt: new Date(),
                archivedAt: null,
            },
        });
        if (result.count === 0)
            return null;
        return await this.db.timetable.findUnique({ where: { id } });
    }
    async markAsArchived(id) {
        const result = await this.db.timetable.updateMany({
            where: { id },
            data: { status: "ARCHIVED", archivedAt: new Date() },
        });
        if (result.count === 0)
            return null;
        return await this.db.timetable.findUnique({ where: { id } });
    }
}
