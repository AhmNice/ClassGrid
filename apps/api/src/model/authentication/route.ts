import express from "express";
import authController from "./auth.controller.js";
import { validate } from "@/middleware/validation.js";
import { requirePermission } from "@/middleware/authorization.js";
import {
  changePasswordReqSchema,
  createUserReqSchema,
  createTimetableOfficerReqSchema,
  loginReqSchema,
  updateProfileReqSchema,
  requestPasswordResetReqSchema,
  resetPasswordReqSchema,
} from "./auth.schema.js";
import { protect } from "@/middleware/protection.js";

const AuthRouter = express.Router();
AuthRouter.post(
  "/register",
  protect,
  requirePermission("users", "create"),
  validate(createUserReqSchema),
  authController.createUser,
);

AuthRouter.post("/login", validate(loginReqSchema), authController.loginUser);
AuthRouter.post(
  "/forgot-password",
  validate(requestPasswordResetReqSchema),
  authController.requestPasswordReset,
);
AuthRouter.post(
  "/reset-password",
  validate(resetPasswordReqSchema),
  authController.resetPassword,
);
AuthRouter.post("/logout", authController.logoutUser);
AuthRouter.use(protect);
AuthRouter.get("/me", authController.currentUser);
AuthRouter.get(
  "/timetable-officers",
  requirePermission("users", "view"),
  authController.listTimetableOfficers,
);
AuthRouter.post(
  "/timetable-officers",
  requirePermission("users", "create"),
  validate(createTimetableOfficerReqSchema),
  authController.createTimetableOfficer,
);
AuthRouter.patch(
  "/profile",
  validate(updateProfileReqSchema),
  authController.updateProfile,
);
AuthRouter.post(
  "/change-password",
  validate(changePasswordReqSchema),
  authController.changePassword,
);
export default AuthRouter;
