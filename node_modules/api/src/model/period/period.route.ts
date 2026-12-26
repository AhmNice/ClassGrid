import express from "express";
import { protect } from "@/middleware/protection.js";
import { requirePermission } from "@/middleware/authorization.js";
import { validate } from "@/middleware/validation.js";
import { periodController } from "./period.controller.js";
import {
  createPeriodReqSchema,
  createManyPeriodsReqSchema,
  periodIdReqSchema,
  periodListReqSchema,
  reorderPeriodsReqSchema,
  updatePeriodReqSchema,
} from "./period.schema.js";

const periodRouter = express.Router();
periodRouter.use(protect);
periodRouter.get(
  "/",
  requirePermission("periods", "view"),
  validate(periodListReqSchema),
  periodController.getPeriods,
);
periodRouter.post(
  "/bulk",
  requirePermission("periods", "create"),
  validate(createManyPeriodsReqSchema),
  periodController.createManyPeriods,
);
periodRouter.post(
  "/reorder",
  requirePermission("periods", "update"),
  validate(reorderPeriodsReqSchema),
  periodController.reorderPeriods,
);
periodRouter.post(
  "/",
  requirePermission("periods", "create"),
  validate(createPeriodReqSchema),
  periodController.createPeriod,
);
periodRouter.get(
  "/:periodId",
  requirePermission("periods", "view"),
  validate(periodIdReqSchema),
  periodController.getPeriod,
);
periodRouter.patch(
  "/:periodId",
  requirePermission("periods", "update"),
  validate(updatePeriodReqSchema),
  periodController.updatePeriod,
);
periodRouter.delete(
  "/:periodId",
  requirePermission("periods", "delete"),
  validate(periodIdReqSchema),
  periodController.deletePeriod,
);

export default periodRouter;
