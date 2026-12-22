import { Request, Response } from "express";
import { asyncHandler } from "@/lib/asyncHandler.js";
import { ApiResponse } from "@/utils/api-response.js";
import { ApiError } from "@/utils/errorHandler.js";
import {
  IAcademicTrackCreate,
  IAcademicTrackUpdate,
} from "./academic-track.interface.js";
import { academicTrackService } from "./academic-track.container.js";

const schoolIdFromRequest = (req: Request): string => {
  const schoolId = req.user?.schoolId;
  if (!schoolId) throw new ApiError(401, "A school session is required");
  return schoolId;
};

class AcademicTrackController {
  readonly createAcademicTrack = asyncHandler(
    async (req: Request, res: Response) => {
      const track = await academicTrackService.createAcademicTrack(
        schoolIdFromRequest(req),
        req.body as IAcademicTrackCreate,
      );
      res
        .status(201)
        .json(new ApiResponse(201, track, "Academic track created"));
    },
  );

  readonly getAcademicTracks = asyncHandler(
    async (req: Request, res: Response) => {
      const isActive =
        req.query.isActive === "true"
          ? true
          : req.query.isActive === "false"
            ? false
            : undefined;
      const tracks = await academicTrackService.getAcademicTracks(
        schoolIdFromRequest(req),
        isActive,
      );
      res
        .status(200)
        .json(new ApiResponse(200, tracks, "Academic tracks fetched"));
    },
  );

  readonly getAcademicTrack = asyncHandler(
    async (req: Request, res: Response) => {
      const track = await academicTrackService.getAcademicTrackById(
        schoolIdFromRequest(req),
        String(req.params.trackId),
      );
      if (!track) throw new ApiError(404, "Academic track not found");
      res
        .status(200)
        .json(new ApiResponse(200, track, "Academic track fetched"));
    },
  );

  readonly updateAcademicTrack = asyncHandler(
    async (req: Request, res: Response) => {
      const track = await academicTrackService.updateAcademicTrack(
        schoolIdFromRequest(req),
        String(req.params.trackId),
        req.body as IAcademicTrackUpdate,
      );
      if (!track) throw new ApiError(404, "Academic track not found");
      res
        .status(200)
        .json(new ApiResponse(200, track, "Academic track updated"));
    },
  );

  readonly replaceTrackSubjects = asyncHandler(
    async (req: Request, res: Response) => {
      const track = await academicTrackService.replaceTrackSubjects(
        schoolIdFromRequest(req),
        String(req.params.trackId),
        req.body.subjectIds as string[],
      );
      res
        .status(200)
        .json(new ApiResponse(200, track, "Academic track subjects updated"));
    },
  );
}

export const academicTrackController = new AcademicTrackController();
