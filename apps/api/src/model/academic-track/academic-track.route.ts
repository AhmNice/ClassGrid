import express from "express";
import { protect } from "@/middleware/protection.js";
import { authorize } from "@/middleware/authorization.js";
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
  validate(academicTrackListReqSchema),
  academicTrackController.getAcademicTracks,
);
academicTrackRouter.post(
  "/",
  authorize("ADMIN"),
  validate(createAcademicTrackReqSchema),
  academicTrackController.createAcademicTrack,
);
academicTrackRouter.get(
  "/:trackId",
  validate(academicTrackIdReqSchema),
  academicTrackController.getAcademicTrack,
);
academicTrackRouter.patch(
  "/:trackId",
  authorize("ADMIN"),
  validate(updateAcademicTrackReqSchema),
  academicTrackController.updateAcademicTrack,
);
academicTrackRouter.put(
  "/:trackId/subjects",
  authorize("ADMIN"),
  validate(replaceTrackSubjectsReqSchema),
  academicTrackController.replaceTrackSubjects,
);

export default academicTrackRouter;
