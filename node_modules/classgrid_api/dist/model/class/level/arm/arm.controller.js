import { asyncHandler } from "../../../../lib/asyncHandler.js";
import { ApiResponse } from "../../../../utils/api-response.js";
import { ApiError } from "../../../../utils/errorHandler.js";
import { classArmService } from "./arm.service.js";
import { normalizeListQuery } from "../../../../types/pagination.js";
class ClassArmController {
    getSchoolId(req) {
        const schoolId = req.user?.schoolId;
        if (!schoolId)
            throw new ApiError(401, "A school session is required");
        return schoolId;
    }
    createClassArm = asyncHandler(async (req, res) => {
        const arm = await classArmService.createClassArm({
            ...req.body,
            classLevelId: String(req.params.classLevelId),
        }, this.getSchoolId(req));
        res
            .status(201)
            .json(new ApiResponse(201, arm, "Class arm created successfully"));
    });
    getClassArms = asyncHandler(async (req, res) => {
        const result = await classArmService.getClassArms(String(req.params.classLevelId), {
            schoolId: this.getSchoolId(req),
            ...normalizeListQuery({
                ...req.query,
                page: req.query.page ? Number(req.query.page) : undefined,
                limit: req.query.limit ? Number(req.query.limit) : undefined,
            }),
            isActive: req.query.isActive === undefined
                ? undefined
                : req.query.isActive === "true",
        }, this.getSchoolId(req));
        const page = Number(req.query.page) || 1;
        const limit = Number(req.query.limit) || 20;
        res.status(200).json(new ApiResponse(200, result.items, "Class arms fetched successfully", {
            page,
            limit,
            total: result.total,
            totalPages: Math.ceil(result.total / limit),
        }));
    });
    getAllClassArms = asyncHandler(async (req, res) => {
        const result = await classArmService.getAllClassArms({
            schoolId: this.getSchoolId(req),
            ...normalizeListQuery({
                ...req.query,
                page: req.query.page ? Number(req.query.page) : undefined,
                limit: req.query.limit ? Number(req.query.limit) : undefined,
            }),
            isActive: req.query.isActive === undefined
                ? undefined
                : req.query.isActive === "true",
        });
        const page = Number(req.query.page) || 1;
        const limit = Number(req.query.limit) || 20;
        res.status(200).json(new ApiResponse(200, result.items, "Class arms fetched successfully", {
            page,
            limit,
            total: result.total,
            totalPages: Math.ceil(result.total / limit),
        }));
    });
    getClassArm = asyncHandler(async (req, res) => {
        const arm = await classArmService.getClassArmById(String(req.params.classLevelId), String(req.params.armId), this.getSchoolId(req));
        if (!arm)
            throw new ApiError(404, "Class arm not found");
        res
            .status(200)
            .json(new ApiResponse(200, arm, "Class arm fetched successfully"));
    });
    updateClassArm = asyncHandler(async (req, res) => {
        const arm = await classArmService.updateClassArm(String(req.params.classLevelId), String(req.params.armId), req.body, this.getSchoolId(req));
        if (!arm)
            throw new ApiError(404, "Class arm not found");
        res
            .status(200)
            .json(new ApiResponse(200, arm, "Class arm updated successfully"));
    });
    deleteClassArm = asyncHandler(async (req, res) => {
        const deleted = await classArmService.deleteClassArm(String(req.params.classLevelId), String(req.params.armId), this.getSchoolId(req));
        if (!deleted)
            throw new ApiError(404, "Class arm not found");
        res
            .status(200)
            .json(new ApiResponse(200, null, "Class arm deleted successfully"));
    });
}
export const classArmController = new ClassArmController();
