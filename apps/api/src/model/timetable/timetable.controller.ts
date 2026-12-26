import { Request, Response } from "express";
import { asyncHandler } from "@/lib/asyncHandler.js";
import { ApiResponse } from "@/utils/api-response.js";
import { ApiError } from "@/utils/errorHandler.js";
import { timetableService } from "./timetable.container.js";
import { timetableGenerationService } from "./generation/timetable-generation.container.js";
import {
  ITimetableCreate,
  ITimetableListQuery,
  ITimetableUpdate,
} from "./timetable.interface.js";
import { generateMasterGridPdf } from "@/service/export/pdf/timetable/master-grid-export.service.js";
import { generateTeacherGridPdf } from "@/service/export/pdf/timetable/teacher-grid-export.service.js";
import { generateClassGridPdf } from "@/service/export/pdf/timetable/class-grid-export.service.js";

class TimetableController {
  readonly todayUpcomingLessons = asyncHandler(
    async (req: Request, res: Response) => {
      const schoolId = req.user?.schoolId;
      if (!schoolId) throw new ApiError(401, "Not authenticated");

      const result = await timetableService.getTodayUpcomingLessons(schoolId);
      res
        .status(200)
        .json(new ApiResponse(200, result, "Today's upcoming lessons fetched"));
    },
  );

  readonly exportMasterGrid = asyncHandler(
    async (req: Request, res: Response) => {
      const schoolId = req.user?.schoolId;

      if (!schoolId) throw new ApiError(401, "Not authenticated");

      const timetableId = String(req.params.timetableId);
      const classStage = req.query.classStage as string | undefined;
      const showTeacherName = req.query.showTeacherName === "true";
      console.log({
        timetableId,
        schoolId,
        classStage,
        showTeacherName,
      });
      const pdf = await generateMasterGridPdf({
        timetableId,
        schoolId,
        classStage,
        showTeacherName,
      });
      res
        .status(200)
        .contentType("application/pdf")
        .setHeader(
          "Content-Disposition",
          `attachment; filename="mastergrid-${timetableId}.pdf"`,
        )
        .send(pdf);
    },
  );

  readonly exportTeacherGrid = asyncHandler(
    async (req: Request, res: Response) => {
      const schoolId = req.user?.schoolId;
      if (!schoolId) throw new ApiError(401, "Not authenticated");

      const timetableId = String(req.params.timetableId);
      const teacherId = String(req.params.teacherId);
      const pdf = await generateTeacherGridPdf({
        timetableId,
        teacherId,
        schoolId,
      });
      res
        .status(200)
        .contentType("application/pdf")
        .setHeader(
          "Content-Disposition",
          `attachment; filename="teacher-timetable-${teacherId}.pdf"`,
        )
        .send(pdf);
    },
  );

  readonly exportClassGrid = asyncHandler(
    async (req: Request, res: Response) => {
      const schoolId = req.user?.schoolId;
      if (!schoolId) throw new ApiError(401, "Not authenticated");

      const timetableId = String(req.params.timetableId);
      const classArmId = String(req.params.classArmId);
      const pdf = await generateClassGridPdf({
        timetableId,
        classArmId,
        schoolId,
      });
      res
        .status(200)
        .contentType("application/pdf")
        .setHeader(
          "Content-Disposition",
          `attachment; filename="class-timetable-${classArmId}.pdf"`,
        )
        .send(pdf);
    },
  );

  readonly generate = asyncHandler(async (req: Request, res: Response) => {
    const schoolId = req.user?.schoolId;
    const userId = req.user?.userId;
    if (!schoolId || !userId) {
      throw new ApiError(401, "Not authenticated");
    }

    const result = await timetableGenerationService.enqueue({
      termId: req.body.termId,
      name: req.body.name,
      schoolId,
      userId,
    });
    res
      .status(202)
      .json(
        new ApiResponse(202, result, "Timetable generation request accepted"),
      );
  });

  readonly generationStatus = asyncHandler(
    async (req: Request, res: Response) => {
      const schoolId = req.user?.schoolId;
      if (!schoolId) throw new ApiError(401, "Not authenticated");

      const status = await timetableGenerationService.getStatus(
        String(req.params.generationId),
        schoolId,
      );
      res
        .status(200)
        .json(new ApiResponse(200, status, "Generation status fetched"));
    },
  );

  readonly generationHistory = asyncHandler(
    async (req: Request, res: Response) => {
      const schoolId = req.user?.schoolId;
      if (!schoolId) throw new ApiError(401, "Not authenticated");

      const page = Number(req.query.page) || 1;
      const limit = Number(req.query.limit) || 20;
      const result = await timetableGenerationService.listHistory(
        schoolId,
        page,
        limit,
      );
      res.status(200).json(
        new ApiResponse(200, result.items, "Generation history fetched", {
          page,
          limit,
          total: result.total,
          totalPages: Math.ceil(result.total / limit),
        }),
      );
    },
  );

  readonly list = asyncHandler(async (req: Request, res: Response) => {
    const timetables = await timetableService.getTimetables({
      schoolId: String(req.user?.schoolId),
      sessionId:
        typeof req.query.sessionId === "string"
          ? req.query.sessionId
          : undefined,
      termId:
        typeof req.query.termId === "string" ? req.query.termId : undefined,
    } as ITimetableListQuery);
    res
      .status(200)
      .json(
        new ApiResponse(200, timetables, "Timetables fetched successfully"),
      );
  });

  readonly create = asyncHandler(async (req: Request, res: Response) => {
    const timetable = await timetableService.createTimetable(
      req.body as ITimetableCreate,
    );
    res
      .status(201)
      .json(new ApiResponse(201, timetable, "Timetable created successfully"));
  });

  readonly get = asyncHandler(async (req: Request, res: Response) => {
    const timetable = await timetableService.getTimetableById(
      String(req.params.timetableId),
    );
    if (!timetable) throw new ApiError(404, "Timetable not found");
    res
      .status(200)
      .json(new ApiResponse(200, timetable, "Timetable fetched successfully"));
  });

  readonly update = asyncHandler(async (req: Request, res: Response) => {
    const timetable = await timetableService.updateDraftTimetable(
      String(req.params.timetableId),
      req.body as ITimetableUpdate,
    );
    res
      .status(200)
      .json(new ApiResponse(200, timetable, "Timetable updated successfully"));
  });

  readonly duplicate = asyncHandler(async (req: Request, res: Response) => {
    const timetable = await timetableService.duplicateTimetable(
      String(req.params.timetableId),
      req.body.name,
    );
    res
      .status(201)
      .json(
        new ApiResponse(201, timetable, "Timetable duplicated successfully"),
      );
  });

  readonly publish = asyncHandler(async (req: Request, res: Response) => {
    const timetable = await timetableService.publishTimetable(
      String(req.params.timetableId),
    );
    res
      .status(200)
      .json(
        new ApiResponse(200, timetable, "Timetable published successfully"),
      );
  });

  readonly archive = asyncHandler(async (req: Request, res: Response) => {
    const timetable = await timetableService.archiveTimetable(
      String(req.params.timetableId),
    );
    res
      .status(200)
      .json(new ApiResponse(200, timetable, "Timetable archived successfully"));
  });
}

export const timetableController = new TimetableController();
