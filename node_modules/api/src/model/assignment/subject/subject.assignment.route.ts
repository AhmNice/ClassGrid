import { Router } from "express";
import { subjectAssignmentController } from "./subject.assignment.controller.js";
import { protect } from "@/middleware/protection.js";
import { requirePermission } from "@/middleware/authorization.js";

const subjectAssignmentRoute = Router();
subjectAssignmentRoute.use(protect);
subjectAssignmentRoute.post(
  "/",
  requirePermission("teachingAssignments", "create"),
  subjectAssignmentController.createClassLevelSubject,
);
subjectAssignmentRoute.get(
  "/",
  requirePermission("teachingAssignments", "view"),
  subjectAssignmentController.getAllClassLevelSubjects,
);
subjectAssignmentRoute.put(
  "/allocations",
  requirePermission("teachingAssignments", "update"),
  subjectAssignmentController.updateAllocation,
);

export { subjectAssignmentRoute };
