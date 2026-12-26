import express from "express";
import { protect } from "@/middleware/protection.js";
import { requirePermission } from "@/middleware/authorization.js";
import { validate } from "@/middleware/validation.js";
import { teacherAvailabilityController } from "./availability.controller.js";
import {
  availabilityCreateSchema,
  availabilityIdSchema,
  availabilityListSchema,
  availabilityUpdateSchema,
} from "./availability.schema.js";

const teacherAvailabilityRouter = express.Router({ mergeParams: true });
teacherAvailabilityRouter.use(protect);
teacherAvailabilityRouter.get(
  "/",
  requirePermission("teachers", "view"),
  validate(availabilityListSchema),
  teacherAvailabilityController.list,
);
teacherAvailabilityRouter.post(
  "/",
  requirePermission("teachers", "create"),
  validate(availabilityCreateSchema),
  teacherAvailabilityController.create,
);
teacherAvailabilityRouter.get(
  "/:availabilityId",
  requirePermission("teachers", "view"),
  validate(availabilityIdSchema),
  teacherAvailabilityController.get,
);
teacherAvailabilityRouter.patch(
  "/:availabilityId",
  requirePermission("teachers", "update"),
  validate(availabilityUpdateSchema),
  teacherAvailabilityController.update,
);
teacherAvailabilityRouter.delete(
  "/:availabilityId",
  requirePermission("teachers", "delete"),
  validate(availabilityIdSchema),
  teacherAvailabilityController.delete,
);

export default teacherAvailabilityRouter;
