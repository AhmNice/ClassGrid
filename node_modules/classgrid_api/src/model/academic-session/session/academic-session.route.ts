import express from "express";
import { protect } from "@/middleware/protection.js";
import { requirePermission } from "@/middleware/authorization.js";
import { validate } from "@/middleware/validation.js";
import { academicSessionController } from "./academic-session.controller.js";
import {
  academicSessionIdReqSchema,
  createAcademicSessionReqSchema,
  updateAcademicSessionReqSchema,
} from "./academic-session.schema.js";

const academicSessionRouter = express.Router();
academicSessionRouter.use(protect);
academicSessionRouter.get("/", requirePermission("academicSessions", "view"), academicSessionController.getAcademicSessions);

academicSessionRouter.get(
  "/current",
  requirePermission("academicSessions", "view"),
  academicSessionController.getCurrentAcademicSession,
);
academicSessionRouter.post(
  "/",
  requirePermission("academicSessions", "create"),
  validate(createAcademicSessionReqSchema),
  academicSessionController.createAcademicSession,
);
academicSessionRouter.get(
  "/:sessionId",
  requirePermission("academicSessions", "view"),
  validate(academicSessionIdReqSchema),
  academicSessionController.getAcademicSession,
);
academicSessionRouter.post(
  "/:sessionId/activate",
  requirePermission("academicSessions", "update"),
  validate(academicSessionIdReqSchema),
  academicSessionController.activateAcademicSession,
);
academicSessionRouter.patch(
  "/:sessionId",
  requirePermission("academicSessions", "update"),
  validate(updateAcademicSessionReqSchema),
  academicSessionController.updateAcademicSession,
);
academicSessionRouter.delete(
  "/:sessionId",
  requirePermission("academicSessions", "delete"),
  validate(academicSessionIdReqSchema),
  academicSessionController.deleteAcademicSession,
);

export default academicSessionRouter;
