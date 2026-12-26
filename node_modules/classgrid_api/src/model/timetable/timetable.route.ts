import express from "express";
import { protect } from "@/middleware/protection.js";
import { requirePermission } from "@/middleware/authorization.js";
import { validate } from "@/middleware/validation.js";
import { timetableController } from "./timetable.controller.js";
import {
  createTimetableReqSchema,
  duplicateTimetableReqSchema,
  generationHistoryReqSchema,
  generateTimetableReqSchema,
  generationStatusReqSchema,
  timetableIdReqSchema,
  timetableListReqSchema,
  updateTimetableReqSchema,
  timetableMasterExportReqSchema,
  timetableTeacherExportReqSchema,
  timetableClassExportReqSchema,
} from "./timetable.schema.js";

const timetableRouter = express.Router();
timetableRouter.use(protect);

timetableRouter.post(
  "/generate",
  requirePermission("timetables", "generate"),
  validate(generateTimetableReqSchema),
  timetableController.generate,
);
timetableRouter.get(
  "/generations",
  requirePermission("timetables", "view"),
  validate(generationHistoryReqSchema),
  timetableController.generationHistory,
);
timetableRouter.get(
  "/generations/:generationId",
  requirePermission("timetables", "view"),
  validate(generationStatusReqSchema),
  timetableController.generationStatus,
);
timetableRouter.get(
  "/",
  requirePermission("timetables", "view"),
  validate(timetableListReqSchema),
  timetableController.list,
);
timetableRouter.get(
  "/upcoming-lessons",
  requirePermission("timetables", "view"),
  timetableController.todayUpcomingLessons,
);
timetableRouter.post(
  "/",
  requirePermission("timetables", "create"),
  validate(createTimetableReqSchema),
  timetableController.create,
);
timetableRouter.get(
  "/:timetableId",
  requirePermission("timetables", "view"),
  validate(timetableIdReqSchema),
  timetableController.get,
);
timetableRouter.get(
  "/:timetableId/export/mastergrid",
  requirePermission("timetables", "export"),
  validate(timetableMasterExportReqSchema),
  timetableController.exportMasterGrid,
);
timetableRouter.get(
  "/:timetableId/export/class/:classArmId",
  requirePermission("timetables", "export"),
  validate(timetableClassExportReqSchema),
  timetableController.exportClassGrid,
);
timetableRouter.get(
  "/:timetableId/export/teacher/:teacherId",
  requirePermission("timetables", "export"),
  validate(timetableTeacherExportReqSchema),
  timetableController.exportTeacherGrid,
);
timetableRouter.patch(
  "/:timetableId",
  requirePermission("timetables", "update"),
  validate(updateTimetableReqSchema),
  timetableController.update,
);
timetableRouter.post(
  "/:timetableId/duplicate",
  requirePermission("timetables", "duplicate"),
  validate(duplicateTimetableReqSchema),
  timetableController.duplicate,
);
timetableRouter.post(
  "/:timetableId/publish",
  requirePermission("timetables", "publish"),
  validate(timetableIdReqSchema),
  timetableController.publish,
);
timetableRouter.post(
  "/:timetableId/archive",
  requirePermission("timetables", "archive"),
  validate(timetableIdReqSchema),
  timetableController.archive,
);

export default timetableRouter;
