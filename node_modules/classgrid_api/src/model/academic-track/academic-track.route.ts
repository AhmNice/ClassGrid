import express from "express";
import { protect } from "@/middleware/protection.js";
import { requirePermission } from "@/middleware/authorization.js";
import { validate } from "@/middleware/validation.js";
import { academicTrackController } from "./academic-track.controller.js";
import {
  academicTrackIdReqSchema,
  academicTrackListReqSchema,
  createAcademicTrackReqSchema,
  replaceTrackSubjectsReqSchema,
  updateAcademicTrackReqSchema,
} from "./academic-track.schema.js";

const academicTrackRouter = express.Router();
academicTrackRouter.use(protect);
academicTrackRouter.get(
  "/",
  requirePermission("subjects", "view"),
  validate(academicTrackListReqSchema),
  academicTrackController.getAcademicTracks,
);
academicTrackRouter.post(
  "/",
  requirePermission("subjects", "create"),
  validate(createAcademicTrackReqSchema),
  academicTrackController.createAcademicTrack,
);
academicTrackRouter.get(
  "/:trackId",
  requirePermission("subjects", "view"),
  validate(academicTrackIdReqSchema),
  academicTrackController.getAcademicTrack,
);
academicTrackRouter.patch(
  "/:trackId",
  requirePermission("subjects", "update"),
  validate(updateAcademicTrackReqSchema),
  academicTrackController.updateAcademicTrack,
);
academicTrackRouter.put(
  "/:trackId/subjects",
  requirePermission("subjects", "update"),
  validate(replaceTrackSubjectsReqSchema),
  academicTrackController.replaceTrackSubjects,
);

export default academicTrackRouter;
