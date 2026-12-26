import { normalize } from "../../utils/cleaner.js";
import { ApiError } from "../../utils/errorHandler.js";
import { getSchoolClock } from "../../utils/dateHelper.js";
import { buildNextRefreshAt, groupUpcomingLessons, } from "./upcoming-lessons.js";
export class TimetableService {
    repo;
    termRepo;
    allocationRepo;
    validationService;
    constructor(repo, termRepo, allocationRepo, validationService) {
        this.repo = repo;
        this.termRepo = termRepo;
        this.allocationRepo = allocationRepo;
        this.validationService = validationService;
    }
    async createTimetable(data) {
        const cleanData = normalize(data);
        const termInfo = await this.termRepo.getTermSchoolIdSessionId(cleanData.termId);
        if (!termInfo || !termInfo.sessionId || !termInfo.schoolId) {
            throw new ApiError(404, "Associated academic term or school not found");
        }
        return await this.repo.create(cleanData);
    }
    async getTimetables(query) {
        return await this.repo.findMany(query);
    }
    async getTodayUpcomingLessons(schoolId, instant = new Date()) {
        const clock = getSchoolClock(instant);
        const source = await this.repo.getTodayUpcomingSource(schoolId, clock.today, clock.dayOfWeek);
        if (!source)
            throw new ApiError(404, "School not found");
        if (!source.hasPublishedTimetable) {
            return {
                status: "NO_PUBLISHED_TIMETABLE",
                timeZone: clock.timeZone,
                generatedAt: clock.now.toISOString(),
                nextRefreshAt: null,
                classArms: [],
            };
        }
        if (!source.workingDays.includes(clock.dayOfWeek)) {
            return {
                status: "NO_SCHOOL_DAY",
                timeZone: clock.timeZone,
                generatedAt: clock.now.toISOString(),
                nextRefreshAt: clock.nextMidnight.toISOString(),
                classArms: [],
            };
        }
        const classArms = groupUpcomingLessons(source.classArms, source.entries, clock.time);
        return {
            status: source.entries.length === 0 ? "NO_LESSONS_TODAY" : "READY",
            timeZone: clock.timeZone,
            generatedAt: clock.now.toISOString(),
            nextRefreshAt: buildNextRefreshAt(source.entries, clock),
            classArms,
        };
    }
    async getTimetableById(id) {
        const timetable = await this.repo.findById(id);
        if (!timetable)
            return null;
        const termInfo = await this.termRepo.getTermSchoolIdSessionId(timetable.termId);
        if (!termInfo)
            throw new ApiError(404, "Associated academic term not found");
        return { ...timetable, sessionId: termInfo.sessionId };
    }
    async duplicateTimetable(id, newName) {
        const isEligible = await this.repo.isValidTargetForDuplication(id);
        if (!isEligible) {
            throw new ApiError(400, "Timetable is not eligible for duplication (must be published)");
        }
        return await this.repo.transaction((transactionRepo) => transactionRepo.duplicate(id, newName));
    }
    async updateDraftTimetable(id, data) {
        const timetable = await this.repo.findById(id);
        if (!timetable)
            throw new ApiError(404, "Timetable not found");
        if (timetable.status !== "DRAFT") {
            throw new ApiError(409, "Only draft timetables can be modified");
        }
        const cleanData = normalize(data);
        if (!cleanData.name) {
            throw new ApiError(422, "Timetable name cannot be empty");
        }
        return await this.repo.update(id, cleanData);
    }
    async publishTimetable(id) {
        const timetable = await this.repo.findById(id);
        if (!timetable)
            throw new ApiError(404, "Timetable not found");
        if (timetable.status !== "DRAFT") {
            throw new ApiError(409, "Only draft timetables can be published");
        }
        const termInfo = await this.termRepo.getTermSchoolIdSessionId(timetable.termId);
        if (!termInfo)
            throw new ApiError(404, "Associated academic term not found");
        // 1. Fetch teaching assignments for curriculum/quota validation
        const allocations = await this.allocationRepo.getTeachingAssignmentBySession(termInfo.sessionId);
        // 2. Run validation check before publishing (CLASSGRID-3.37)
        const validationSummary = await this.validationService.validateTimetable(id, termInfo.schoolId, allocations);
        if (!validationSummary.isValid) {
            throw new ApiError(422, "Timetable validation failed. Cannot publish invalid timetable.", validationSummary.errors.map((error) => ({
                field: error.code,
                message: error.message,
            })), { validationErrors: validationSummary.errors });
        }
        return await this.repo.transaction(async (transactionRepo) => {
            const current = await transactionRepo.findById(id);
            if (!current)
                throw new ApiError(404, "Timetable not found");
            const published = await transactionRepo.findPublishedByTerm(current.termId);
            if (published && published.id !== id) {
                await transactionRepo.markAsArchived(published.id);
            }
            const result = await transactionRepo.markAsPublished(id);
            if (!result)
                throw new ApiError(404, "Timetable not found");
            return result;
        });
    }
    async archiveTimetable(id) {
        const timetable = await this.repo.findById(id);
        if (!timetable)
            throw new ApiError(404, "Timetable not found");
        if (timetable.status === "ARCHIVED") {
            throw new ApiError(409, "Timetable is already archived");
        }
        if (timetable.status === "DRAFT") {
            throw new ApiError(409, "Draft timetables cannot be archived");
        }
        const result = await this.repo.markAsArchived(id);
        if (!result)
            throw new ApiError(404, "Timetable not found");
        return result;
    }
}
