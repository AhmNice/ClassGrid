import express from "express";
import { protect } from "@/middleware/protection.js";
import {
  requirePermission,
  requireSchoolAccess,
} from "@/middleware/authorization.js";
import { validate } from "@/middleware/validation.js";
import { schoolController } from "./school.controller.js";
import {
  createSchoolReqSchema,
  schoolListReqSchema,
  schoolIdReqSchema,
  schoolWorkingDaysReqSchema,
  updateSchoolReqSchema,
} from "./school.schema.js";

const schoolRouter = express.Router();
schoolRouter.use(protect);
schoolRouter.get(
  "/",
  requirePermission("users", "view"),
  validate(schoolListReqSchema),
  schoolController.getSchools,
);
schoolRouter.post(
  "/",
  requirePermission("school", "create"),
  validate(createSchoolReqSchema),
  schoolController.createSchool,
);
schoolRouter.get(
  "/:schoolId",
  requirePermission("school", "view"),
  requireSchoolAccess,
  validate(schoolIdReqSchema),
  schoolController.getSchool,
);
schoolRouter.patch(
  "/:schoolId",
  requirePermission("school", "update"),
  requireSchoolAccess,
  validate(updateSchoolReqSchema),
  schoolController.updateSchool,
);
schoolRouter.delete(
  "/:schoolId",
  requirePermission("school", "delete"),
  requireSchoolAccess,
  validate(schoolIdReqSchema),
  schoolController.deleteSchool,
);
schoolRouter.get(
  "/:schoolId/working-days",
  requirePermission("school", "view"),
  requireSchoolAccess,
  validate(schoolIdReqSchema),
  schoolController.getWorkingDays,
);
schoolRouter.patch(
  "/:schoolId/working-days",
  requirePermission("school", "update"),
  requireSchoolAccess,
  validate(schoolWorkingDaysReqSchema),
  schoolController.updateWorkingDays,
);

export default schoolRouter;
