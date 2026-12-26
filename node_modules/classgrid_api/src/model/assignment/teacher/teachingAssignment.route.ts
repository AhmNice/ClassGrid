import express from "express";
import { protect } from "@/middleware/protection.js";
import { requirePermission } from "@/middleware/authorization.js";
import { validate } from "@/middleware/validation.js";
import { teachingAssignmentController } from "./teachingAssignment.controller.js";
import {
  classTeachingAssignmentsReqSchema,
  createTeachingAssignmentReqSchema,
  teachingAssignmentIdReqSchema,
  teacherTeachingAssignmentsReqSchema,
  teachingAssignmentListReqSchema,
  updateTeachingAssignmentReqSchema,
  bulkCreateTeachingAssignmentsReqSchema,
  bulkUpdateTeachingAssignmentsReqSchema,
  bulkUnassignTeachingAssignmentsReqSchema,
} from "./teachingAssignment.schema.js";

const teachingAssignmentRouter = express.Router();
teachingAssignmentRouter.use(protect);

teachingAssignmentRouter.get(
  "/",
  requirePermission("teachingAssignments", "view"),
  validate(teachingAssignmentListReqSchema),
  teachingAssignmentController.list,
);
teachingAssignmentRouter.post(
  "/",
  requirePermission("teachingAssignments", "create"),
  validate(createTeachingAssignmentReqSchema),
  teachingAssignmentController.create,
);
teachingAssignmentRouter.post(
  "/bulk",
  requirePermission("teachingAssignments", "create"),
  validate(bulkCreateTeachingAssignmentsReqSchema),
  teachingAssignmentController.bulkCreate,
);
teachingAssignmentRouter.patch(
  "/bulk",
  requirePermission("teachingAssignments", "update"),
  validate(bulkUpdateTeachingAssignmentsReqSchema),
  teachingAssignmentController.bulkUpdate,
);
teachingAssignmentRouter.delete(
  "/bulk",
  requirePermission("teachingAssignments", "delete"),
  validate(bulkUnassignTeachingAssignmentsReqSchema),
  teachingAssignmentController.bulkUnassign,
);
teachingAssignmentRouter.get(
  "/teachers/:teacherId",
  requirePermission("teachingAssignments", "view"),
  validate(teacherTeachingAssignmentsReqSchema),
  teachingAssignmentController.getTeacherAssignments,
);
teachingAssignmentRouter.get(
  "/sessions/:sessionId/class-levels/:classLevelId/class-arms/:classArmId",
  requirePermission("teachingAssignments", "view"),
  validate(classTeachingAssignmentsReqSchema),
  teachingAssignmentController.getClassAssignments,
);
teachingAssignmentRouter.get(
  "/:assignmentId",
  requirePermission("teachingAssignments", "view"),
  validate(teachingAssignmentIdReqSchema),
  teachingAssignmentController.get,
);
teachingAssignmentRouter.delete(
  "/:assignmentId",
  requirePermission("teachingAssignments", "delete"),
  validate(teachingAssignmentIdReqSchema),
  teachingAssignmentController.unassign,
);
teachingAssignmentRouter.patch(
  "/:assignmentId",
  requirePermission("teachingAssignments", "update"),
  validate(updateTeachingAssignmentReqSchema),
  teachingAssignmentController.update,
);

export { teachingAssignmentRouter };
