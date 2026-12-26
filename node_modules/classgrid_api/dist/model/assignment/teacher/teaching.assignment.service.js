import { normalize } from "../../../utils/cleaner.js";
import { TimetableTeacherConflictError } from "./teachingAssignment.errors.js";
import { ApiError } from "../../../utils/errorHandler.js";
import { getSubjectCompatibilityIssue, isSubjectCompatibleWithClassArm, } from "../subject/subject.compatibility.js";
export class TeachingAssignmentService {
    teachingAssignmentRepo;
    constructor(teachingAssignmentRepo) {
        this.teachingAssignmentRepo = teachingAssignmentRepo;
    }
    async bulkUnassignTeachingAssignments(data, schoolId) {
        if (!data.assignmentIds?.length) {
            throw new ApiError(422, "At least one teaching assignment is required");
        }
        const result = {
            unassigned: [],
            failed: [],
        };
        await this.teachingAssignmentRepo.transaction(async (repo) => {
            for (const id of data.assignmentIds) {
                const assignment = await repo.unassign(id, schoolId);
                if (assignment) {
                    result.unassigned.push(id);
                }
                else {
                    result.failed.push({
                        id,
                        message: "Active teaching assignment not found",
                    });
                }
            }
        });
        return result;
    }
    async bulkUpdateTeachingAssignments(data, schoolId) {
        const { updates } = data;
        if (!updates?.length) {
            throw new ApiError(422, "At least one update is required");
        }
        const ctx = await this.teachingAssignmentRepo.getBulkUpdateContext(schoolId, updates);
        const failed = [];
        const valid = [];
        for (const update of updates) {
            const row = ctx.existing.get(update.id);
            if (!row) {
                failed.push({
                    id: update.id,
                    message: "Active teaching assignment not found",
                });
                continue;
            }
            const teacherId = update.teacherId ?? row.teacherId;
            const periodsPerWeek = update.periodsPerWeek ?? row.periodsPerWeek;
            const requiresDoublePeriod = update.requiresDoublePeriod ?? row.requiresDoublePeriod;
            const maxPeriodsPerDay = update.maxPeriodsPerDay !== undefined
                ? update.maxPeriodsPerDay
                : row.maxPeriodsPerDay;
            const teacherChanged = teacherId !== row.teacherId;
            const reason = !ctx.validAssignmentIds.has(row.id)
                ? "Assignment is no longer valid for this school and class arm"
                : teacherChanged && !ctx.activeTeacherIds.has(teacherId)
                    ? "Teacher not found or inactive"
                    : teacherChanged &&
                        !ctx.eligiblePairs.has(`${teacherId}:${row.subjectId}`)
                        ? "Teacher is not eligible to teach this subject"
                        : maxPeriodsPerDay !== null && maxPeriodsPerDay > periodsPerWeek
                            ? "Daily maximum cannot exceed the weekly allocation"
                            : maxPeriodsPerDay !== null &&
                                requiresDoublePeriod &&
                                maxPeriodsPerDay < 2
                                ? "A double period needs at least 2 periods in the day"
                                : teacherChanged &&
                                    ctx.taken.has(`${row.sessionId}:${row.classArmId}:${row.subjectId}:${teacherId}`)
                                    ? "This teacher already has an assignment for this subject"
                                    : null;
            if (reason) {
                failed.push({ id: update.id, message: reason });
                continue;
            }
            valid.push({
                id: update.id,
                data: {
                    teacherId,
                    periodsPerWeek,
                    requiresDoublePeriod,
                    maxPeriodsPerDay,
                },
            });
        }
        if (valid.length === 0)
            return { updated: [], failed };
        let updated;
        try {
            updated = await this.teachingAssignmentRepo.transaction(async (repo) => {
                const out = [];
                for (const { id, data: patch } of valid) {
                    const result = await repo.update(id, schoolId, patch);
                    if (result)
                        out.push(result);
                }
                return out;
            });
        }
        catch (error) {
            if (error instanceof TimetableTeacherConflictError) {
                throw new ApiError(409, error.message);
            }
            throw error;
        }
        return { updated, failed };
    }
    async bulkCreateTeachingAssignments(data, schoolId) {
        const { sessionId, classArmId, assignments } = data;
        if (!sessionId || !classArmId || !assignments?.length) {
            throw new ApiError(422, "Session, class arm, and at least one assignment are required");
        }
        const ctx = await this.teachingAssignmentRepo.getBulkCreateContext(schoolId, sessionId, classArmId, [...new Set(assignments.map((row) => row.subjectId))], [...new Set(assignments.map((row) => row.teacherId))]);
        if (!ctx.sessionValid)
            throw new ApiError(422, "Academic session not found");
        if (!ctx.classArmValid) {
            throw new ApiError(422, "Class arm not found or inactive");
        }
        const failed = [];
        const valid = [];
        for (const row of assignments) {
            const maxDay = row.maxPeriodsPerDay ?? null;
            const existing = ctx.existing.get(`${row.subjectId}:${row.teacherId}`);
            const reason = !ctx.activeSubjectIds.has(row.subjectId)
                ? "Subject not found or inactive"
                : !ctx.armSubjectIds.has(row.subjectId)
                    ? "Subject is not offered by this class level"
                    : !ctx.compatibleSubjectIds.has(row.subjectId)
                        ? "Subject is not compatible with this class arm's stage or track"
                        : !ctx.activeTeacherIds.has(row.teacherId)
                            ? "Teacher not found or inactive"
                            : !ctx.eligiblePairs.has(`${row.teacherId}:${row.subjectId}`)
                                ? "Teacher is not eligible to teach this subject"
                                : maxDay !== null && maxDay > row.periodsPerWeek
                                    ? "Daily maximum cannot exceed the weekly allocation"
                                    : maxDay !== null && row.requiresDoublePeriod && maxDay < 2
                                        ? "A double period needs at least 2 periods in the day"
                                        : existing?.isActive
                                            ? "Teaching assignment already exists"
                                            : null;
            if (reason) {
                failed.push({ subjectId: row.subjectId, message: reason });
                continue;
            }
            valid.push({
                reactivateId: existing?.id ?? null,
                payload: {
                    sessionId,
                    classArmId,
                    subjectId: row.subjectId,
                    teacherId: row.teacherId,
                    periodsPerWeek: row.periodsPerWeek,
                    requiresDoublePeriod: row.requiresDoublePeriod ?? false,
                    maxPeriodsPerDay: maxDay,
                },
            });
        }
        if (valid.length === 0)
            return { created: [], failed };
        const created = await this.teachingAssignmentRepo.transaction(async (repo) => {
            const out = [];
            for (const { payload, reactivateId } of valid) {
                out.push(reactivateId
                    ? await repo.reactivate(reactivateId, payload)
                    : await repo.create(payload));
            }
            return out;
        });
        return { created, failed };
    }
    async createTeachingAssignment(data, schoolId) {
        const cleanData = normalize(data);
        if (!cleanData.sessionId ||
            !cleanData.teacherId ||
            !cleanData.subjectId ||
            !cleanData.classArmId) {
            throw new ApiError(422, "Session, teacher, subject, and class arm are required");
        }
        if (!Number.isInteger(cleanData.periodsPerWeek) ||
            cleanData.periodsPerWeek < 1) {
            throw new ApiError(422, "Periods per week must be a positive integer");
        }
        if (cleanData.maxPeriodsPerDay !== undefined &&
            cleanData.maxPeriodsPerDay !== null &&
            (!Number.isInteger(cleanData.maxPeriodsPerDay) ||
                cleanData.maxPeriodsPerDay < 1)) {
            throw new ApiError(422, "Maximum periods per day must be a positive integer");
        }
        if (!(await this.teachingAssignmentRepo.isValidCreateTarget(cleanData, schoolId))) {
            throw new ApiError(422, "Teacher, subject, class arm, and session must belong to the same active school assignment, and the subject must be compatible with the class arm");
        }
        const existing = await this.teachingAssignmentRepo.findByUniqueKey(cleanData);
        if (existing?.isActive) {
            throw new ApiError(422, "Teaching assignment already exists");
        }
        if (existing) {
            return await this.teachingAssignmentRepo.reactivate(existing.id, cleanData);
        }
        return await this.teachingAssignmentRepo.create(cleanData);
    }
    async unassignTeachingAssignment(assignmentId, schoolId) {
        const assignment = await this.teachingAssignmentRepo.unassign(assignmentId, schoolId);
        if (!assignment) {
            throw new ApiError(404, "Active teaching assignment not found");
        }
        return assignment;
    }
    async getTeachingAssignment(assignmentId, schoolId) {
        const assignment = await this.teachingAssignmentRepo.findById(assignmentId, schoolId);
        if (!assignment)
            throw new ApiError(404, "Teaching assignment not found");
        return assignment;
    }
    async listTeachingAssignments(schoolId, query) {
        return await this.teachingAssignmentRepo.list(schoolId, query);
    }
    async getTeacherTeachingAssignments(schoolId, teacherId, sessionId) {
        return await this.teachingAssignmentRepo.getByTeacher(schoolId, teacherId, sessionId);
    }
    async updateTeachingAssignment(assignmentId, schoolId, data) {
        const existing = await this.teachingAssignmentRepo.findById(assignmentId, schoolId);
        if (!existing)
            throw new ApiError(404, "Teaching assignment not found");
        const cleanData = normalize(data);
        if (Object.keys(cleanData).length === 0) {
            throw new ApiError(400, "At least one field is required");
        }
        if (cleanData.periodsPerWeek !== undefined &&
            (!Number.isInteger(cleanData.periodsPerWeek) ||
                cleanData.periodsPerWeek < 1)) {
            throw new ApiError(422, "Periods per week must be a positive integer");
        }
        if (cleanData.maxPeriodsPerDay !== undefined &&
            cleanData.maxPeriodsPerDay !== null &&
            (!Number.isInteger(cleanData.maxPeriodsPerDay) ||
                cleanData.maxPeriodsPerDay < 1)) {
            throw new ApiError(422, "Maximum periods per day must be a positive integer");
        }
        const target = {
            sessionId: existing.sessionId,
            teacherId: cleanData.teacherId ?? existing.teacherId,
            subjectId: existing.subjectId,
            classArmId: existing.classArmId,
            periodsPerWeek: cleanData.periodsPerWeek ?? existing.periodsPerWeek,
            requiresDoublePeriod: cleanData.requiresDoublePeriod ?? existing.requiresDoublePeriod,
            requiredRoomType: cleanData.requiredRoomType ?? existing.requiredRoomType ?? undefined,
            maxPeriodsPerDay: cleanData.maxPeriodsPerDay !== undefined
                ? cleanData.maxPeriodsPerDay
                : existing.maxPeriodsPerDay,
        };
        if (target.maxPeriodsPerDay !== null &&
            target.maxPeriodsPerDay !== undefined &&
            target.maxPeriodsPerDay > target.periodsPerWeek) {
            throw new ApiError(422, "Daily maximum cannot exceed the weekly allocation");
        }
        if (target.requiresDoublePeriod &&
            target.maxPeriodsPerDay !== null &&
            target.maxPeriodsPerDay !== undefined &&
            target.maxPeriodsPerDay < 2) {
            throw new ApiError(422, "A double period needs at least 2 periods in the day");
        }
        if (!(await this.teachingAssignmentRepo.isValidCreateTarget(target, schoolId))) {
            throw new ApiError(422, "Teacher, subject, class arm, and session must belong to the same active school assignment, and the subject must be compatible with the class arm");
        }
        const duplicate = await this.teachingAssignmentRepo.findByUniqueKey(target, assignmentId);
        if (duplicate?.isActive) {
            throw new ApiError(422, "Another active teaching assignment already uses this teacher");
        }
        let updated;
        try {
            updated = await this.teachingAssignmentRepo.reassign(assignmentId, schoolId, cleanData);
        }
        catch (error) {
            if (error instanceof TimetableTeacherConflictError) {
                throw new ApiError(409, error.message);
            }
            throw error;
        }
        if (!updated)
            throw new ApiError(404, "Teaching assignment not found");
        return updated;
    }
    async getClassTeachingAssignments(schoolId, sessionId, classLevelId, classArmId) {
        const classArm = await this.teachingAssignmentRepo.getClassArmTeachingAssignmentData(schoolId, classLevelId, classArmId, sessionId);
        if (!classArm) {
            throw new ApiError(404, "Class arm not found");
        }
        const assignmentsBySubject = new Map();
        for (const assignment of classArm.teachingAssignments) {
            const existing = assignmentsBySubject.get(assignment.subjectId) ?? [];
            existing.push(assignment);
            assignmentsBySubject.set(assignment.subjectId, existing);
        }
        const offeredSubjects = new Map(classArm.classLevel.subjects.map(({ subject }) => [subject.id, subject]));
        const subjectsById = new Map(offeredSubjects);
        for (const assignment of classArm.teachingAssignments) {
            if (!subjectsById.has(assignment.subjectId)) {
                subjectsById.set(assignment.subjectId, {
                    ...assignment.subject,
                    teachers: [],
                });
            }
        }
        return {
            classArm: {
                id: classArm.id,
                name: classArm.name,
                classLevel: {
                    id: classArm.classLevel.id,
                    name: classArm.classLevel.name,
                },
            },
            subjects: [...subjectsById.values()].map((subject) => {
                const assignments = assignmentsBySubject.get(subject.id) ?? [];
                const isOffered = offeredSubjects.has(subject.id) && subject.isActive;
                const isCompatible = isOffered &&
                    isSubjectCompatibleWithClassArm(classArm.classLevel.stage, classArm.academicTrackId, subject.classStage, subject.academicTrackId);
                return {
                    id: subject.id,
                    name: subject.name,
                    code: subject.code,
                    defaultPeriodsPerWeek: subject.defaultPeriodsPerWeek,
                    isCompatible,
                    compatibilityIssue: getSubjectCompatibilityIssue(classArm.classLevel.stage, classArm.academicTrackId, subject.classStage, subject.academicTrackId, isOffered),
                    assignments: assignments.map((assignment) => ({
                        id: assignment.id,
                        subjectId: assignment.subjectId,
                        teacherId: assignment.teacherId,
                        periodsPerWeek: assignment.periodsPerWeek,
                        requiresDoublePeriod: assignment.requiresDoublePeriod,
                        maxPeriodsPerDay: assignment.maxPeriodsPerDay,
                        teacher: assignment.teacher,
                    })),
                    eligibleTeachers: subject.teachers.map(({ teacher }) => teacher),
                    isAssigned: assignments.length > 0,
                };
            }),
        };
    }
}
