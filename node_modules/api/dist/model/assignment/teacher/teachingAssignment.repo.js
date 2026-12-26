import { prisma } from "../../../lib/prisma.js";
import { TimetableTeacherConflictError } from "./teachingAssignment.errors.js";
import { isSubjectCompatibleWithClassArm } from "../subject/subject.compatibility.js";
// eslint-disable-next-line @typescript-eslint/no-unused-vars
const classArmTeachingAssignmentInclude = {
    classLevel: {
        select: {
            id: true,
            name: true,
            stage: true,
            subjects: {
                where: {
                    subject: {
                        isActive: true,
                    },
                },
                select: {
                    subject: {
                        select: {
                            id: true,
                            name: true,
                            code: true,
                            defaultPeriodsPerWeek: true,
                            isActive: true,
                            classStage: true,
                            academicTrackId: true,
                            teachers: {
                                where: {
                                    teacher: {
                                        isActive: true,
                                    },
                                },
                                select: {
                                    teacher: {
                                        select: {
                                            id: true,
                                            title: true,
                                            firstName: true,
                                            lastName: true,
                                            staffCode: true,
                                            isActive: true,
                                        },
                                    },
                                },
                            },
                        },
                    },
                },
            },
        },
    },
    teachingAssignments: {
        where: {
            isActive: true,
        },
        select: {
            id: true,
            subjectId: true,
            teacherId: true,
            periodsPerWeek: true,
            requiresDoublePeriod: true,
            maxPeriodsPerDay: true,
            subject: {
                select: {
                    id: true,
                    name: true,
                    code: true,
                    isActive: true,
                    classStage: true,
                    academicTrackId: true,
                    defaultPeriodsPerWeek: true,
                },
            },
            teacher: {
                select: {
                    id: true,
                    title: true,
                    firstName: true,
                    lastName: true,
                    staffCode: true,
                    isActive: true,
                },
            },
        },
    },
};
const assignmentDetailsInclude = {
    teacher: {
        select: {
            id: true,
            title: true,
            firstName: true,
            lastName: true,
            staffCode: true,
            isActive: true,
        },
    },
    subject: {
        select: { id: true, name: true, code: true },
    },
    classArm: {
        select: {
            id: true,
            name: true,
            classLevel: { select: { id: true, name: true } },
        },
    },
};
export class TeachingAssignmentRepo {
    db;
    constructor(db = prisma) {
        this.db = db;
    }
    async getBulkUpdateContext(schoolId, updates) {
        const rows = await this.db.teachingAssignment.findMany({
            where: {
                id: { in: updates.map((update) => update.id) },
                isActive: true,
                session: { schoolId },
            },
        });
        const byId = new Map(rows.map((row) => [row.id, row]));
        const teacherIds = [
            ...new Set([
                ...updates
                    .map((update) => update.teacherId)
                    .filter((teacherId) => !!teacherId),
                ...rows.map((row) => row.teacherId),
            ]),
        ];
        const subjectIds = [...new Set(rows.map((row) => row.subjectId))];
        const collisionFilters = updates.flatMap((update) => {
            const row = byId.get(update.id);
            if (!row || !update.teacherId || update.teacherId === row.teacherId) {
                return [];
            }
            return [
                {
                    sessionId: row.sessionId,
                    classArmId: row.classArmId,
                    subjectId: row.subjectId,
                    teacherId: update.teacherId,
                },
            ];
        });
        const [teachers, subjects, teacherSubjects, collisions, classArms] = await Promise.all([
            this.db.teacher.findMany({
                where: { id: { in: teacherIds }, schoolId, isActive: true },
                select: { id: true },
            }),
            this.db.subject.findMany({
                where: { id: { in: subjectIds }, schoolId, isActive: true },
                select: { id: true },
            }),
            this.db.teacherSubject.findMany({
                where: {
                    schoolId,
                    teacherId: { in: teacherIds },
                    subjectId: { in: subjectIds },
                },
                select: { teacherId: true, subjectId: true },
            }),
            collisionFilters.length > 0
                ? this.db.teachingAssignment.findMany({
                    where: { OR: collisionFilters },
                    select: {
                        sessionId: true,
                        classArmId: true,
                        subjectId: true,
                        teacherId: true,
                    },
                })
                : Promise.resolve([]),
            this.db.classArm.findMany({
                where: {
                    id: { in: [...new Set(rows.map((row) => row.classArmId))] },
                    schoolId,
                    isActive: true,
                    classLevel: { schoolId },
                },
                select: {
                    id: true,
                    academicTrackId: true,
                    classLevel: {
                        select: {
                            stage: true,
                            subjects: {
                                where: {
                                    schoolId,
                                    subject: { schoolId, isActive: true },
                                },
                                select: {
                                    subject: {
                                        select: {
                                            id: true,
                                            classStage: true,
                                            academicTrackId: true,
                                        },
                                    },
                                },
                            },
                        },
                    },
                },
            }),
        ]);
        const activeTeacherIds = new Set(teachers.map((teacher) => teacher.id));
        const activeSubjectIds = new Set(subjects.map((subject) => subject.id));
        const eligiblePairs = new Set(teacherSubjects.map((teacherSubject) => `${teacherSubject.teacherId}:${teacherSubject.subjectId}`));
        const validAssignmentIds = new Set();
        const classArmById = new Map(classArms.map((arm) => [arm.id, arm]));
        for (const row of rows) {
            const arm = classArmById.get(row.classArmId);
            const offeredSubject = arm?.classLevel.subjects.find((item) => item.subject.id === row.subjectId)?.subject;
            if (arm &&
                offeredSubject &&
                activeSubjectIds.has(row.subjectId) &&
                activeTeacherIds.has(row.teacherId) &&
                eligiblePairs.has(`${row.teacherId}:${row.subjectId}`) &&
                isSubjectCompatibleWithClassArm(arm.classLevel.stage, arm.academicTrackId, offeredSubject.classStage, offeredSubject.academicTrackId)) {
                validAssignmentIds.add(row.id);
            }
        }
        return {
            existing: byId,
            validAssignmentIds,
            activeTeacherIds,
            eligiblePairs,
            taken: new Set(collisions.map((collision) => `${collision.sessionId}:${collision.classArmId}:${collision.subjectId}:${collision.teacherId}`)),
        };
    }
    async getBulkCreateContext(schoolId, sessionId, classArmId, subjectIds, teacherIds) {
        const [session, classArm, subjects, teachers, teacherSubjects, existing] = await Promise.all([
            this.db.academicSession.findFirst({
                where: { id: sessionId, schoolId },
                select: { id: true },
            }),
            this.db.classArm.findFirst({
                where: {
                    id: classArmId,
                    schoolId,
                    isActive: true,
                    classLevel: { schoolId },
                },
                select: {
                    academicTrackId: true,
                    classLevel: {
                        select: {
                            stage: true,
                            subjects: {
                                where: {
                                    schoolId,
                                    subjectId: { in: subjectIds },
                                    subject: { schoolId, isActive: true },
                                },
                                select: {
                                    subjectId: true,
                                    subject: {
                                        select: {
                                            classStage: true,
                                            academicTrackId: true,
                                        },
                                    },
                                },
                            },
                        },
                    },
                },
            }),
            this.db.subject.findMany({
                where: { id: { in: subjectIds }, schoolId, isActive: true },
                select: { id: true, classStage: true, academicTrackId: true },
            }),
            this.db.teacher.findMany({
                where: { id: { in: teacherIds }, schoolId, isActive: true },
                select: { id: true },
            }),
            this.db.teacherSubject.findMany({
                where: {
                    schoolId,
                    subjectId: { in: subjectIds },
                    teacherId: { in: teacherIds },
                },
                select: { teacherId: true, subjectId: true },
            }),
            this.db.teachingAssignment.findMany({
                where: {
                    sessionId,
                    classArmId,
                    subjectId: { in: subjectIds },
                    session: { schoolId },
                    classArm: { schoolId },
                    subject: { schoolId },
                    teacher: { schoolId },
                },
                select: {
                    id: true,
                    teacherId: true,
                    subjectId: true,
                    isActive: true,
                },
            }),
        ]);
        return {
            sessionValid: !!session,
            classArmValid: !!classArm,
            armSubjectIds: new Set(classArm?.classLevel.subjects.map((item) => item.subjectId) ?? []),
            compatibleSubjectIds: new Set(classArm?.classLevel.subjects
                .filter((item) => isSubjectCompatibleWithClassArm(classArm.classLevel.stage, classArm.academicTrackId, item.subject.classStage, item.subject.academicTrackId))
                .map((item) => item.subjectId) ?? []),
            activeSubjectIds: new Set(subjects.map((item) => item.id)),
            activeTeacherIds: new Set(teachers.map((item) => item.id)),
            eligiblePairs: new Set(teacherSubjects.map((item) => `${item.teacherId}:${item.subjectId}`)),
            existing: new Map(existing.map((item) => [
                `${item.subjectId}:${item.teacherId}`,
                { id: item.id, isActive: item.isActive },
            ])),
        };
    }
    async create(data) {
        return this.db.teachingAssignment.create({
            data: {
                sessionId: data.sessionId,
                teacherId: data.teacherId,
                subjectId: data.subjectId,
                classArmId: data.classArmId,
                isActive: data.isActive,
                periodsPerWeek: data.periodsPerWeek,
                requiresDoublePeriod: data.requiresDoublePeriod,
                requiredRoomType: data.requiredRoomType,
                maxPeriodsPerDay: data.maxPeriodsPerDay,
            },
        });
    }
    async isValidCreateTarget(data, schoolId) {
        const [session, teacher, subject, classArm, teacherSubject] = await Promise.all([
            this.db.academicSession.findUnique({
                where: { id: data.sessionId },
                select: { schoolId: true },
            }),
            this.db.teacher.findUnique({
                where: { id: data.teacherId },
                select: { schoolId: true, isActive: true },
            }),
            this.db.subject.findUnique({
                where: { id: data.subjectId },
                select: {
                    schoolId: true,
                    isActive: true,
                    classStage: true,
                    academicTrackId: true,
                },
            }),
            this.db.classArm.findUnique({
                where: { id: data.classArmId },
                select: {
                    schoolId: true,
                    academicTrackId: true,
                    isActive: true,
                    classLevel: {
                        select: {
                            schoolId: true,
                            stage: true,
                            subjects: {
                                where: {
                                    schoolId,
                                    subjectId: data.subjectId,
                                    subject: { schoolId },
                                },
                                select: {
                                    subjectId: true,
                                    subject: {
                                        select: {
                                            classStage: true,
                                            academicTrackId: true,
                                        },
                                    },
                                },
                            },
                        },
                    },
                },
            }),
            this.db.teacherSubject.findUnique({
                where: {
                    teacherId_subjectId: {
                        teacherId: data.teacherId,
                        subjectId: data.subjectId,
                    },
                },
                select: { schoolId: true },
            }),
        ]);
        return Boolean(session &&
            teacher?.isActive &&
            subject?.isActive &&
            classArm?.isActive &&
            teacherSubject &&
            session.schoolId === schoolId &&
            session.schoolId === teacher.schoolId &&
            session.schoolId === subject.schoolId &&
            session.schoolId === classArm.schoolId &&
            session.schoolId === classArm.classLevel.schoolId &&
            session.schoolId === teacherSubject.schoolId &&
            classArm.classLevel.subjects.some((item) => item.subjectId === data.subjectId) &&
            isSubjectCompatibleWithClassArm(classArm.classLevel.stage, classArm.academicTrackId, subject.classStage, subject.academicTrackId));
    }
    async findByUniqueKey(data, excludeId) {
        return this.db.teachingAssignment.findFirst({
            where: {
                sessionId: data.sessionId,
                teacherId: data.teacherId,
                subjectId: data.subjectId,
                classArmId: data.classArmId,
                ...(excludeId ? { id: { not: excludeId } } : {}),
            },
        });
    }
    async findById(id, schoolId) {
        return this.db.teachingAssignment.findFirst({
            where: { id, session: { schoolId } },
        });
    }
    async list(schoolId, query) {
        return this.db.teachingAssignment.findMany({
            where: {
                session: { schoolId },
                teacher: { schoolId },
                subject: { schoolId },
                classArm: { schoolId, classLevel: { schoolId } },
                ...(query.sessionId ? { sessionId: query.sessionId } : {}),
                ...(query.teacherId ? { teacherId: query.teacherId } : {}),
                ...(query.subjectId ? { subjectId: query.subjectId } : {}),
                ...(query.classArmId ? { classArmId: query.classArmId } : {}),
                isActive: query.isActive ?? true,
            },
            include: assignmentDetailsInclude,
            orderBy: [{ classArm: { name: "asc" } }, { subject: { name: "asc" } }],
        });
    }
    async getByTeacher(schoolId, teacherId, sessionId) {
        return this.list(schoolId, {
            teacherId,
            ...(sessionId ? { sessionId } : {}),
        });
    }
    async reactivate(id, data) {
        return this.db.teachingAssignment.update({
            where: { id },
            data: {
                isActive: data.isActive ?? true,
                periodsPerWeek: data.periodsPerWeek,
                requiresDoublePeriod: data.requiresDoublePeriod,
                requiredRoomType: data.requiredRoomType,
                maxPeriodsPerDay: data.maxPeriodsPerDay,
            },
        });
    }
    async unassign(id, schoolId) {
        const result = await this.db.teachingAssignment.updateMany({
            where: {
                id,
                isActive: true,
                session: { schoolId },
            },
            data: { isActive: false },
        });
        if (result.count === 0)
            return null;
        return this.db.teachingAssignment.findUnique({ where: { id } });
    }
    async update(id, schoolId, data) {
        return this.db.$transaction(async (tx) => {
            // 1. Lock the teaching assignment.
            await tx.$queryRaw `
      SELECT "id"
      FROM "TeachingAssignment"
      WHERE "id" = ${id}
      FOR UPDATE
    `;
            const current = await tx.teachingAssignment.findFirst({
                where: { id, session: { schoolId } },
            });
            if (!current)
                return null;
            if (data.teacherId !== undefined &&
                data.teacherId !== current.teacherId) {
                // 2. Lock the target teacher.
                await tx.$queryRaw `
        SELECT "id"
        FROM "Teacher"
        WHERE "id" = ${data.teacherId}
        FOR UPDATE
      `;
                const entries = await tx.timetableEntry.findMany({
                    where: { assignmentId: id },
                    select: {
                        timetableId: true,
                        dayOfWeek: true,
                        periodId: true,
                    },
                });
                if (entries.length > 0) {
                    // 3. Defer the composite foreign-key constraint.
                    await tx.$executeRaw `
          SET CONSTRAINTS
          "TimetableEntry_assignmentId_teacherId_classArmId_fkey"
          DEFERRED
        `;
                    // 4. Identify the slots occupied by this assignment.
                    const slots = new Set(entries.map((entry) => `${entry.timetableId}:${entry.dayOfWeek}:${entry.periodId}`));
                    // 5. Find the target teacher's existing timetable entries.
                    const otherEntries = await tx.timetableEntry.findMany({
                        where: {
                            teacherId: data.teacherId,
                            timetableId: {
                                in: [...new Set(entries.map((entry) => entry.timetableId))],
                            },
                            assignmentId: { not: id },
                        },
                        select: {
                            timetableId: true,
                            dayOfWeek: true,
                            periodId: true,
                        },
                    });
                    // 6. Check for overlapping periods.
                    const hasConflict = otherEntries.some((entry) => slots.has(`${entry.timetableId}:${entry.dayOfWeek}:${entry.periodId}`));
                    if (hasConflict) {
                        throw new TimetableTeacherConflictError();
                    }
                }
                // 7. Update the teaching assignment.
                const updated = await tx.teachingAssignment.update({
                    where: { id },
                    data,
                });
                // 8. Update its existing timetable entries.
                if (entries.length > 0) {
                    await tx.timetableEntry.updateMany({
                        where: { assignmentId: id },
                        data: { teacherId: data.teacherId },
                    });
                }
                return updated;
            }
            return tx.teachingAssignment.update({
                where: { id },
                data,
            });
        });
    }
    async reassign(id, schoolId, data) {
        return prisma.$transaction(async (tx) => {
            return new TeachingAssignmentRepo(tx).update(id, schoolId, data);
        });
    }
    async getClassArmTeachingAssignmentData(schoolId, classLevelId, classArmId, sessionId) {
        return this.db.classArm.findFirst({
            where: {
                id: classArmId,
                schoolId,
                classLevelId,
                classLevel: {
                    schoolId,
                },
            },
            include: {
                classLevel: {
                    select: {
                        id: true,
                        name: true,
                        stage: true,
                        subjects: {
                            where: {
                                schoolId,
                                subject: {
                                    isActive: true,
                                    schoolId,
                                },
                            },
                            select: {
                                subject: {
                                    select: {
                                        id: true,
                                        name: true,
                                        code: true,
                                        defaultPeriodsPerWeek: true,
                                        isActive: true,
                                        classStage: true,
                                        academicTrackId: true,
                                        teachers: {
                                            where: {
                                                schoolId,
                                                teacher: {
                                                    schoolId,
                                                    isActive: true,
                                                },
                                            },
                                            select: {
                                                teacher: {
                                                    select: {
                                                        id: true,
                                                        title: true,
                                                        firstName: true,
                                                        lastName: true,
                                                        staffCode: true,
                                                        isActive: true,
                                                    },
                                                },
                                            },
                                        },
                                    },
                                },
                            },
                        },
                    },
                },
                teachingAssignments: {
                    where: {
                        sessionId,
                        isActive: true,
                        session: {
                            schoolId,
                        },
                        teacher: {
                            schoolId,
                        },
                        subject: {
                            schoolId,
                        },
                    },
                    select: {
                        id: true,
                        subjectId: true,
                        teacherId: true,
                        periodsPerWeek: true,
                        requiresDoublePeriod: true,
                        maxPeriodsPerDay: true,
                        subject: {
                            select: {
                                id: true,
                                name: true,
                                code: true,
                                defaultPeriodsPerWeek: true,
                                isActive: true,
                                classStage: true,
                                academicTrackId: true,
                            },
                        },
                        teacher: {
                            select: {
                                id: true,
                                title: true,
                                firstName: true,
                                lastName: true,
                                staffCode: true,
                                isActive: true,
                            },
                        },
                    },
                },
            },
        });
    }
    async getTeachingAssignmentBySession(sessionId) {
        const session = await this.db.academicSession.findUnique({
            where: { id: sessionId },
            select: { schoolId: true },
        });
        if (!session)
            return [];
        return this.db.teachingAssignment.findMany({
            where: {
                sessionId,
                session: { schoolId: session.schoolId },
                teacher: { schoolId: session.schoolId },
                subject: { schoolId: session.schoolId },
                classArm: {
                    schoolId: session.schoolId,
                    classLevel: { schoolId: session.schoolId },
                },
            },
            include: assignmentDetailsInclude,
            orderBy: [{ classArm: { name: "asc" } }, { subject: { name: "asc" } }],
        });
    }
    async transaction(fn) {
        return prisma.$transaction(async (tx) => {
            const repo = new TeachingAssignmentRepo(tx);
            return fn(repo);
        });
    }
}
export const teachingAssignmentRepo = new TeachingAssignmentRepo();
