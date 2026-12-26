import express from "express";
import { protect } from "@/middleware/protection.js";
import { requirePermission } from "@/middleware/authorization.js";
import { validate } from "@/middleware/validation.js";
import { teacherSubjectController } from "./teacher-subject.controller.js";
import {
  bulkUpdateTeacherSubjectReqSchema,
  createTeacherSubjectReqSchema,
  teacherSubjectIdReqSchema,
  teacherSubjectListReqSchema,
} from "./teacher-subject.schema.js";

const teacherSubjectRouter = express.Router();
teacherSubjectRouter.use(protect);

teacherSubjectRouter.get(
  "/",
  requirePermission("teachingAssignments", "view"),
  validate(teacherSubjectListReqSchema),
  teacherSubjectController.list,
);
teacherSubjectRouter.post(
  "/",
  requirePermission("teachingAssignments", "create"),
  validate(createTeacherSubjectReqSchema),
  teacherSubjectController.assign,
);
teacherSubjectRouter.patch(
  "/bulk-update",
  requirePermission("teachingAssignments", "update"),
  validate(bulkUpdateTeacherSubjectReqSchema),
  teacherSubjectController.bulkUpdate,
);
teacherSubjectRouter.get(
  "/:teacherSubjectId",
  requirePermission("teachingAssignments", "view"),
  validate(teacherSubjectIdReqSchema),
  teacherSubjectController.get,
);
teacherSubjectRouter.delete(
  "/:teacherSubjectId",
  requirePermission("teachingAssignments", "delete"),
  validate(teacherSubjectIdReqSchema),
  teacherSubjectController.remove,
);

export { teacherSubjectRouter };
