import express from "express";
import { protect } from "@/middleware/protection.js";
import { requirePermission } from "@/middleware/authorization.js";
import { validate } from "@/middleware/validation.js";
import { subjectController } from "./subject.controller.js";
import {
  createSubjectReqSchema,
  importSubjectsReqSchema,
  importCsvSubjectsReqSchema,
  subjectIdReqSchema,
  subjectListReqSchema,
  updateSubjectSchedulingRequirementsReqSchema,
  updateSubjectReqSchema,
} from "./subject.schema.js";

const subjectRouter = express.Router();
subjectRouter.use(protect);
subjectRouter.get(
  "/",
  requirePermission("subjects", "view"),
  validate(subjectListReqSchema),
  subjectController.getSubjects,
);
subjectRouter.post(
  "/import/csv",
  requirePermission("subjects", "create"),
  validate(importCsvSubjectsReqSchema),
  subjectController.importCsvSubjects,
);
subjectRouter.post(
  "/import",
  requirePermission("subjects", "create"),
  validate(importSubjectsReqSchema),
  subjectController.importSubjects,
);
subjectRouter.post(
  "/",
  requirePermission("subjects", "create"),
  validate(createSubjectReqSchema),
  subjectController.createSubject,
);
subjectRouter.get(
  "/:subjectId",
  requirePermission("subjects", "view"),
  validate(subjectIdReqSchema),
  subjectController.getSubject,
);
subjectRouter.patch(
  "/:subjectId/scheduling-requirements",
  requirePermission("subjects", "update"),
  validate(updateSubjectSchedulingRequirementsReqSchema),
  subjectController.updateSchedulingRequirements,
);
subjectRouter.patch(
  "/:subjectId",
  requirePermission("subjects", "update"),
  validate(updateSubjectReqSchema),
  subjectController.updateSubject,
);
subjectRouter.delete(
  "/:subjectId",
  requirePermission("subjects", "delete"),
  validate(subjectIdReqSchema),
  subjectController.deleteSubject,
);

export default subjectRouter;
