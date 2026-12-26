import { asyncHandler } from "../../lib/asyncHandler.js";
import { ApiResponse } from "../../utils/api-response.js";
import { ApiError } from "../../utils/errorHandler.js";
import { academicTrackService } from "./academic-track.container.js";
const schoolIdFromRequest = (req) => {
    const schoolId = req.user?.schoolId;
    if (!schoolId)
        throw new ApiError(401, "A school session is required");
    return schoolId;
};
class AcademicTrackController {
    createAcademicTrack = asyncHandler(async (req, res) => {
        const track = await academicTrackService.createAcademicTrack(schoolIdFromRequest(req), req.body);
        res
            .status(201)
            .json(new ApiResponse(201, track, "Academic track created"));
    });
    getAcademicTracks = asyncHandler(async (req, res) => {
        const isActive = req.query.isActive === "true"
            ? true
            : req.query.isActive === "false"
                ? false
                : undefined;
        const tracks = await academicTrackService.getAcademicTracks(schoolIdFromRequest(req), isActive);
        res
            .status(200)
            .json(new ApiResponse(200, tracks, "Academic tracks fetched"));
    });
    getAcademicTrack = asyncHandler(async (req, res) => {
        const track = await academicTrackService.getAcademicTrackById(schoolIdFromRequest(req), String(req.params.trackId));
        if (!track)
            throw new ApiError(404, "Academic track not found");
        res
            .status(200)
            .json(new ApiResponse(200, track, "Academic track fetched"));
    });
    updateAcademicTrack = asyncHandler(async (req, res) => {
        const track = await academicTrackService.updateAcademicTrack(schoolIdFromRequest(req), String(req.params.trackId), req.body);
        if (!track)
            throw new ApiError(404, "Academic track not found");
        res
            .status(200)
            .json(new ApiResponse(200, track, "Academic track updated"));
    });
    replaceTrackSubjects = asyncHandler(async (req, res) => {
        const track = await academicTrackService.replaceTrackSubjects(schoolIdFromRequest(req), String(req.params.trackId), req.body.subjectIds);
        res
            .status(200)
            .json(new ApiResponse(200, track, "Academic track subjects updated"));
    });
}
export const academicTrackController = new AcademicTrackController();
