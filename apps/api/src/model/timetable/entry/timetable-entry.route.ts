import express from "express";
import { protect } from "@/middleware/protection.js";
import { requirePermission } from "@/middleware/authorization.js";
import { validate } from "@/middleware/validation.js";
import { timetableEntryController } from "./timetable-entry.controller.js";
import {
  assignTimetableEntryRoomReqSchema,
  createTimetableEntryReqSchema,
  saveTimetableEntriesReqSchema,
  timetableEntryClassReqSchema,
  timetableEntryIdReqSchema,
  timetableEntryRoomReqSchema,
  timetableEntryTeacherReqSchema,
  timetableEntryTimetableReqSchema,
  updateTimetableEntryReqSchema,
} from "./timetable-entry.schema.js";

const timetableEntryRouter = express.Router();
timetableEntryRouter.use(protect);

timetableEntryRouter.post(
  "/bulk",
  requirePermission("timetables", "update"),
  validate(saveTimetableEntriesReqSchema),
  timetableEntryController.saveEntries,
);
timetableEntryRouter.post(
  "/:timetableId/entries",
  requirePermission("timetables", "update"),
  validate(createTimetableEntryReqSchema),
  timetableEntryController.create,
);
timetableEntryRouter.patch(
  "/entries/:entryId",
  requirePermission("timetables", "update"),
  validate(updateTimetableEntryReqSchema),
  timetableEntryController.update,
);
timetableEntryRouter.patch(
  "/entries/:entryId/room",
  requirePermission("timetables", "update"),
  validate(assignTimetableEntryRoomReqSchema),
  timetableEntryController.assignRoom,
);
timetableEntryRouter.delete(
  "/entries/:entryId",
  requirePermission("timetables", "update"),
  validate(timetableEntryIdReqSchema),
  timetableEntryController.delete,
);

timetableEntryRouter.get(
  "/:timetableId/entries",
  requirePermission("timetables", "view"),
  validate(timetableEntryTimetableReqSchema),
  timetableEntryController.getWeeklyEntries,
);
timetableEntryRouter.get(
  "/:timetableId/classes/:classArmId/entries",
  requirePermission("timetables", "view"),
  validate(timetableEntryClassReqSchema),
  timetableEntryController.getClassWeeklyEntries,
);
timetableEntryRouter.get(
  "/:timetableId/teachers/:teacherId/entries",
  requirePermission("timetables", "view"),
  validate(timetableEntryTeacherReqSchema),
  timetableEntryController.getTeacherWeeklyEntries,
);
timetableEntryRouter.get(
  "/:timetableId/rooms/:roomId/entries",
  requirePermission("timetables", "view"),
  validate(timetableEntryRoomReqSchema),
  timetableEntryController.getRoomWeeklyEntries,
);

export default timetableEntryRouter;
