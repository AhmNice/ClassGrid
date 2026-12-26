import express from "express";
import { protect } from "@/middleware/protection.js";
import { requirePermission } from "@/middleware/authorization.js";
import { validate } from "@/middleware/validation.js";
import {
  getTimetableConfig,
  updateTimetableConfig,
} from "./timetable-config.controller.js";
import { updateTimetableConfigReqSchema } from "./timetable-config.schema.js";

const timetableConfigRouter = express.Router();
timetableConfigRouter.use(protect);
timetableConfigRouter.get("/", requirePermission("school", "view"), getTimetableConfig);
timetableConfigRouter.put(
  "/",
  requirePermission("school", "update"),
  validate(updateTimetableConfigReqSchema),
  updateTimetableConfig,
);

export default timetableConfigRouter;
