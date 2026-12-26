import { ApiError } from "../../../../utils/errorHandler.js";
import { classLevelRepo } from "../class.repo.js";
import { classArmRepo } from "./arm.repo.js";
import { academicTrackRepo } from "../../../academic-track/academic-track.repo.js";
export class ClassArmService {
    repo;
    classLevelRepo;
    academicTrackRepo;
    constructor(repo, classLevelRepo, academicTrackRepo) {
        this.repo = repo;
        this.classLevelRepo = classLevelRepo;
        this.academicTrackRepo = academicTrackRepo;
    }
    async ensureClassLevelExists(classLevelId, schoolId) {
        const level = await this.classLevelRepo.getClassLevelById(classLevelId);
        if (!level || level.schoolId !== schoolId) {
            throw new ApiError(404, "Class level not found");
        }
    }
    async validateTrack(stage, schoolId, academicTrackId, existingTrackId) {
        if (stage === "JSS") {
            if (academicTrackId != null) {
                throw new ApiError(422, "JSS class arms cannot have an academic track");
            }
            return;
        }
        if (academicTrackId == null) {
            throw new ApiError(422, "An academic track is required for SS class arms");
        }
        // Keep an existing assignment when editing another field, even if its
        // track was later deactivated. New or changed assignments must be active.
        if (academicTrackId === existingTrackId)
            return;
        const track = await this.academicTrackRepo.getAcademicTrackById(schoolId, academicTrackId);
        if (!track) {
            throw new ApiError(404, "Academic track not found");
        }
        if (!track.isActive) {
            throw new ApiError(422, "Inactive academic tracks cannot be assigned");
        }
    }
    async validateUniqueName(classLevelId, schoolId, name, currentId) {
        const normalized = name.trim().toLowerCase();
        const arms = (await this.repo.getClassArms(classLevelId, {
            schoolId,
            page: 1,
            limit: 100,
            sortBy: "name",
            sortOrder: "asc",
        })).items;
        if (arms.some((arm) => arm.id !== currentId && arm.name.trim().toLowerCase() === normalized)) {
            throw new ApiError(422, "Class arm name already exists");
        }
    }
    async createClassArm(data, schoolId) {
        const level = await this.classLevelRepo.getClassLevelById(data.classLevelId);
        if (!level || level.schoolId !== schoolId) {
            throw new ApiError(404, "Class level not found");
        }
        await this.validateTrack(level.stage, schoolId, data.academicTrackId);
        const name = data.name.trim();
        await this.validateUniqueName(data.classLevelId, schoolId, name);
        return await this.repo.createClassArm({ ...data, name }, schoolId);
    }
    async getClassArms(classLevelId, query, schoolId) {
        await this.ensureClassLevelExists(classLevelId, schoolId);
        return await this.repo.getClassArms(classLevelId, { ...query, schoolId });
    }
    async getAllClassArms(query) {
        const result = await this.repo.getAllClassArms(query);
        return {
            ...result,
            items: result.items.map((item) => ({
                id: item.id,
                name: item.name,
                classLevelId: item.classLevelId,
                className: item.classLevel.name,
                classStage: item.classLevel.stage,
                isActive: item.isActive,
                academicTrackId: item.academicTrackId,
                track: item.academicTrack?.name ?? null,
                // subjects: item?.subjects,
                // room: item.room,
                createdAt: item.createdAt,
                updatedAt: item.updatedAt,
            })),
        };
    }
    async getClassArmById(classLevelId, id, schoolId) {
        await this.ensureClassLevelExists(classLevelId, schoolId);
        return await this.repo.getClassArmById(classLevelId, id, schoolId);
    }
    async updateClassArm(classLevelId, id, data, schoolId) {
        await this.ensureClassLevelExists(classLevelId, schoolId);
        const existing = await this.repo.getClassArmById(classLevelId, id, schoolId);
        if (!existing)
            return null;
        const level = await this.classLevelRepo.getClassLevelById(classLevelId);
        if (!level || level.schoolId !== schoolId) {
            throw new ApiError(404, "Class level not found");
        }
        if (data.name !== undefined) {
            const name = data.name.trim();
            await this.validateUniqueName(classLevelId, schoolId, name, id);
            data = { ...data, name };
        }
        await this.validateTrack(level.stage, schoolId, data.academicTrackId === undefined
            ? existing.academicTrackId
            : data.academicTrackId, existing.academicTrackId);
        return await this.repo.updateClassArm(classLevelId, id, data, schoolId);
    }
    async deleteClassArm(classLevelId, id, schoolId) {
        await this.ensureClassLevelExists(classLevelId, schoolId);
        return await this.repo.deleteClassArm(classLevelId, id, schoolId);
    }
}
export const classArmService = new ClassArmService(classArmRepo, classLevelRepo, academicTrackRepo);
