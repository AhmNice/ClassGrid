import { Request, Response } from "express";
import { asyncHandler } from "@/lib/asyncHandler.js";
import { ApiError } from "@/utils/errorHandler.js";
import { ApiResponse } from "@/utils/api-response.js";
import { timetableConfigRepo } from "./timetable-config.repo.js";

const getSchoolId = (req: Request): string => {
  const schoolId = req.user?.schoolId;
  if (!schoolId) throw new ApiError(401, "Not authenticated to a school");
  return schoolId;
};

export const getTimetableConfig = asyncHandler(
  async (req: Request, res: Response) => {
    const config = await timetableConfigRepo.findOrCreateForSchool(
      getSchoolId(req),
    );
    res
      .status(200)
      .json(new ApiResponse(200, config, "General configuration fetched"));
  },
);

export const updateTimetableConfig = asyncHandler(
  async (req: Request, res: Response) => {
    const config = await timetableConfigRepo.updateForSchool(
      getSchoolId(req),
      req.body,
    );
    res
      .status(200)
      .json(new ApiResponse(200, config, "General configuration updated"));
  },
);
