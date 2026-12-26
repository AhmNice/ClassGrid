import { normalize } from "../../../utils/cleaner.js";
import { ApiError } from "../../../utils/errorHandler.js";
import _ from "lodash";
export class SubjectAssignmentService {
    repo;
    subjectRepo;
    classLevelRepo;
    constructor(repo, subjectRepo, classLevelRepo) {
        this.repo = repo;
        this.subjectRepo = subjectRepo;
        this.classLevelRepo = classLevelRepo;
    }
    async updateSubjectAssignments(data) {
        const { schoolId, additions, removals } = data;
        if (!schoolId)
            throw new ApiError(422, "School ID is required");
        if (!additions || !removals)
            throw new ApiError(422, "Additions and removals are required");
        const cleanAdditions = normalize(additions);
        const cleanRemovals = normalize(removals);
        if (_.isEmpty(cleanAdditions) && _.isEmpty(cleanRemovals)) {
            throw new ApiError(422, "At least one addition or removal is required");
        }
        const classLevelIds = [
            ...new Set([...cleanAdditions, ...cleanRemovals].map((a) => a.classLevelId)),
        ];
        const subjectIds = [
            ...new Set([...cleanAdditions, ...cleanRemovals].map((a) => a.subjectId)),
        ];
        const [classLevels, subjects] = await Promise.all([
            this.classLevelRepo.findByIds(classLevelIds, schoolId, ["id", "stage"]),
            this.subjectRepo.findByIds(subjectIds, schoolId),
        ]);
        if (classLevels.length !== classLevelIds.length) {
            throw new ApiError(404, "One or more class levels not found");
        }
        if (subjects.length !== subjectIds.length) {
            throw new ApiError(404, "One or more subjects not found");
        }
        const levelById = new Map(classLevels.map((level) => [level.id, level]));
        const subjectById = new Map(subjects.map((subject) => [subject.id, subject]));
        const incompatibleAddition = cleanAdditions.find((allocation) => {
            const classLevel = levelById.get(allocation.classLevelId);
            const subject = subjectById.get(allocation.subjectId);
            return (classLevel && subject && !subject.classStage.includes(classLevel.stage));
        });
        if (incompatibleAddition) {
            throw new ApiError(422, "Subject is not offered for the selected class stage");
        }
        // Run atomically using repository transaction wrapper
        await this.repo.transaction(async (txRepo) => {
            if (cleanAdditions.length > 0) {
                await Promise.all(cleanAdditions.map((allocation) => txRepo.createClassLevelSubject({
                    schoolId,
                    classLevelId: allocation.classLevelId,
                    subjectId: allocation.subjectId,
                })));
            }
            if (cleanRemovals.length > 0) {
                await txRepo.removeAllocations(schoolId, cleanRemovals);
            }
        });
    }
    async assignSubjectToClassLevel(data) {
        const clean = normalize(data);
        if (_.isEmpty(clean))
            throw new ApiError(422, "No data provided");
        if (!clean.schoolId)
            throw new ApiError(422, "School ID is required");
        const [existingSubject, existingClassLevel] = await Promise.all([
            this.subjectRepo.getSubjectById(clean.subjectId, clean.schoolId),
            this.classLevelRepo.getClassLevelById(clean.classLevelId, clean.schoolId),
        ]);
        if (!existingSubject)
            throw new ApiError(404, "Subject not found");
        if (!existingClassLevel)
            throw new ApiError(404, "Class level not found");
        if (!existingSubject.classStage.includes(existingClassLevel.stage)) {
            throw new ApiError(422, "Subject is not offered for the selected class stage");
        }
        return await this.repo.createClassLevelSubject(clean);
    }
    async getClassLevelSubjectsByClassLevelId(classLevelId) {
        return await this.repo.getClassLevelSubjectsByClassLevelId(classLevelId);
    }
    async getClassLevelSubjectsBySubjectId(subjectId) {
        return await this.repo.getClassLevelSubjectsBySubjectId(subjectId);
    }
    async getAllSubjectAssignments(schoolId) {
        return await this.repo.getAllClassLevelSubjects(schoolId);
    }
    async getClassLevelSubjectById(id) {
        return await this.repo.getClassLevelSubjectById(id);
    }
    async updateClassLevelSubject(id, data) {
        return await this.repo.updateClassLevelSubject(id, data);
    }
    async deleteClassLevelSubject(id) {
        return await this.repo.deleteClassLevelSubject(id);
    }
}
