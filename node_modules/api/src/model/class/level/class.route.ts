import express from "express";
import { protect } from "@/middleware/protection.js";
import { requirePermission } from "@/middleware/authorization.js";
import { validate } from "@/middleware/validation.js";
import { classLevelController } from "./class.controller.js";
import {
  classLevelIdReqSchema,
  classLevelListReqSchema,
  createClassLevelReqSchema,
  updateClassLevelReqSchema,
} from "./class.schema.js";
import classArmRouter from "./arm/arm.route.js";
import { classArmController } from "./arm/arm.controller.js";

const classLevelRouter = express.Router();
classLevelRouter.use(protect);
classLevelRouter.get(
  "/",
  requirePermission("classes", "view"),
  validate(classLevelListReqSchema),
  classLevelController.getClassLevels,
);
classLevelRouter.post(
  "/",
  requirePermission("classes", "create"),
  validate(createClassLevelReqSchema),
  classLevelController.createClassLevel,
);
classLevelRouter.get("/arms/all", requirePermission("classes", "view"), classArmController.getAllClassArms);
classLevelRouter.get(
  "/:classLevelId",
  requirePermission("classes", "view"),
  validate(classLevelIdReqSchema),
  classLevelController.getClassLevel,
);
classLevelRouter.patch(
  "/:classLevelId",
  requirePermission("classes", "update"),
  validate(updateClassLevelReqSchema),
  classLevelController.updateClassLevel,
);
classLevelRouter.delete(
  "/:classLevelId",
  requirePermission("classes", "delete"),
  validate(classLevelIdReqSchema),
  classLevelController.deleteClassLevel,
);
classLevelRouter.use("/:classLevelId/arms", classArmRouter);
export default classLevelRouter;
