import express from "express";
import { protect } from "@/middleware/protection.js";
import { requirePermission } from "@/middleware/authorization.js";
import { validate } from "@/middleware/validation.js";
import { periodScheduleController } from "./schedule.controller.js";
import {
  createScheduleReqSchema,
  scheduleIdReqSchema,
  updateScheduleReqSchema,
} from "./schedule.schema.js";

const periodScheduleRouter = express.Router();
periodScheduleRouter.use(protect);
periodScheduleRouter.get("/", requirePermission("periods", "view"), periodScheduleController.list);
periodScheduleRouter.post(
  "/",
  requirePermission("periods", "create"),
  validate(createScheduleReqSchema),
  periodScheduleController.create,
);
periodScheduleRouter.get(
  "/:scheduleId",
  requirePermission("periods", "view"),
  validate(scheduleIdReqSchema),
  periodScheduleController.get,
);
periodScheduleRouter.patch(
  "/:scheduleId",
  requirePermission("periods", "update"),
  validate(updateScheduleReqSchema),
  periodScheduleController.update,
);
periodScheduleRouter.delete(
  "/:scheduleId",
  requirePermission("periods", "delete"),
  validate(scheduleIdReqSchema),
  periodScheduleController.delete,
);

export default periodScheduleRouter;
