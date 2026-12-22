import express from "express";
import { protect } from "@/middleware/protection.js";
import { authorize } from "@/middleware/authorization.js";
import { validate } from "@/middleware/validation.js";
import {
  getTimetableConfig,
  updateTimetableConfig,
} from "./timetable-config.controller.js";
import { updateTimetableConfigReqSchema } from "./timetable-config.schema.js";

const timetableConfigRouter = express.Router();
timetableConfigRouter.use(protect);
timetableConfigRouter.get("/", getTimetableConfig);
timetableConfigRouter.put(
  "/",
  authorize("ADMIN"),
  validate(updateTimetableConfigReqSchema),
  updateTimetableConfig,
);

export default timetableConfigRouter;
