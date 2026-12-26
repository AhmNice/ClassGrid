import express from "express";
import { protect } from "@/middleware/protection.js";
import { requirePermission } from "@/middleware/authorization.js";
import { validate } from "@/middleware/validation.js";
import { classArmController } from "./arm.controller.js";
import {
  classArmIdReqSchema,
  classArmListReqSchema,
  createClassArmReqSchema,
  updateClassArmReqSchema,
} from "./arm.schema.js";

const classArmRouter = express.Router({ mergeParams: true });
classArmRouter.use(protect);
classArmRouter.get(
  "/",
  requirePermission("classes", "view"),
  validate(classArmListReqSchema),
  classArmController.getClassArms,
);
classArmRouter.post(
  "/",
  requirePermission("classes", "create"),
  validate(createClassArmReqSchema),
  classArmController.createClassArm,
);
classArmRouter.get(
  "/:armId",
  requirePermission("classes", "view"),
  validate(classArmIdReqSchema),
  classArmController.getClassArm,
);
classArmRouter.patch(
  "/:armId",
  requirePermission("classes", "update"),
  validate(updateClassArmReqSchema),
  classArmController.updateClassArm,
);
classArmRouter.delete(
  "/:armId",
  requirePermission("classes", "delete"),
  validate(classArmIdReqSchema),
  classArmController.deleteClassArm,
);

export default classArmRouter;
