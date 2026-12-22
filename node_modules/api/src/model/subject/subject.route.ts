import express from "express";
import { protect } from "@/middleware/protection.js";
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
  validate(subjectListReqSchema),
  subjectController.getSubjects,
);
subjectRouter.post(
  "/import/csv",
  validate(importCsvSubjectsReqSchema),
  subjectController.importCsvSubjects,
);
subjectRouter.post(
  "/import",
  validate(importSubjectsReqSchema),
  subjectController.importSubjects,
);
subjectRouter.post(
  "/",
  validate(createSubjectReqSchema),
  subjectController.createSubject,
);
subjectRouter.get(
  "/:subjectId",
  validate(subjectIdReqSchema),
  subjectController.getSubject,
);
subjectRouter.patch(
  "/:subjectId/scheduling-requirements",
  validate(updateSubjectSchedulingRequirementsReqSchema),
  subjectController.updateSchedulingRequirements,
);
subjectRouter.patch(
  "/:subjectId",
  validate(updateSubjectReqSchema),
  subjectController.updateSubject,
);
subjectRouter.delete(
  "/:subjectId",
  validate(subjectIdReqSchema),
  subjectController.deleteSubject,
);

export default subjectRouter;
