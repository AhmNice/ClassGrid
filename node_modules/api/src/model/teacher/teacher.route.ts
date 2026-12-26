import express from "express";
import { protect } from "@/middleware/protection.js";
import { requirePermission } from "@/middleware/authorization.js";
import { validate } from "@/middleware/validation.js";
import { teacherController } from "./teacher.controller.js";
import { csvUpload } from "@/utils/uploader.js";
import {
  createTeacherReqSchema,
  teacherIdReqSchema,
  teacherListReqSchema,
  updateTeacherReqSchema,
} from "./teacher.schema.js";

const teacherRouter = express.Router();
teacherRouter.use(protect);

teacherRouter.get(
  "/",
  requirePermission("teachers", "view"),
  validate(teacherListReqSchema),
  teacherController.getTeachers,
);
teacherRouter.post(
  "/",
  requirePermission("teachers", "create"),
  validate(createTeacherReqSchema),
  teacherController.createTeacher,
);
teacherRouter.post(
  "/import",
  requirePermission("teachers", "create"),
  csvUpload.single("file"),
  teacherController.importTeachers,
);
teacherRouter.get(
  "/:teacherId",
  requirePermission("teachers", "view"),
  validate(teacherIdReqSchema),
  teacherController.getTeacher,
);
teacherRouter.patch(
  "/:teacherId",
  requirePermission("teachers", "update"),
  validate(updateTeacherReqSchema),
  teacherController.updateTeacher,
);
teacherRouter.delete(
  "/:teacherId",
  requirePermission("teachers", "delete"),
  validate(teacherIdReqSchema),
  teacherController.deleteTeacher,
);

export default teacherRouter;
