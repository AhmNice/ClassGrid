import express from "express";
import { protect } from "@/middleware/protection.js";
import { authorize } from "@/middleware/authorization.js";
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
} from "./timetable.schema.js";

const timetableRouter = express.Router();
timetableRouter.use(protect);

timetableRouter.post(
  "/generate",
  authorize("TIMETABLE_OFFICER"),
  validate(generateTimetableReqSchema),
  timetableController.generate,
);
timetableRouter.get(
  "/generations",
  validate(generationHistoryReqSchema),
  timetableController.generationHistory,
);
timetableRouter.get(
  "/generations/:generationId",
  validate(generationStatusReqSchema),
  timetableController.generationStatus,
);
timetableRouter.get(
  "/",
  validate(timetableListReqSchema),
  timetableController.list,
);
timetableRouter.post(
  "/",
  validate(createTimetableReqSchema),
  timetableController.create,
);
timetableRouter.get(
  "/:timetableId",
  validate(timetableIdReqSchema),
  timetableController.get,
);
timetableRouter.patch(
  "/:timetableId",
  validate(updateTimetableReqSchema),
  timetableController.update,
);
timetableRouter.post(
  "/:timetableId/duplicate",
  validate(duplicateTimetableReqSchema),
  timetableController.duplicate,
);
timetableRouter.post(
  "/:timetableId/publish",
  validate(timetableIdReqSchema),
  timetableController.publish,
);
timetableRouter.post(
  "/:timetableId/archive",
  validate(timetableIdReqSchema),
  timetableController.archive,
);

export default timetableRouter;
