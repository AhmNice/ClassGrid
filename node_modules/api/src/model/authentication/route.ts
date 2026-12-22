import express from "express";
import authController from "./auth.controller.js";
import { validate } from "@/middleware/validation.js";
import { authorize } from "@/middleware/authorization.js";
import {
  changePasswordReqSchema,
  createUserReqSchema,
  createTimetableOfficerReqSchema,
  loginReqSchema,
  updateProfileReqSchema,
} from "./auth.schema.js";
import { protect } from "@/middleware/protection.js";

const AuthRouter = express.Router();
AuthRouter.post(
  "/register",
  validate(createUserReqSchema),
  authController.createUser,
);

AuthRouter.post("/login", validate(loginReqSchema), authController.loginUser);
AuthRouter.post("/logout", authController.logoutUser);
AuthRouter.use(protect);
AuthRouter.get("/me", authController.currentUser);
AuthRouter.get(
  "/timetable-officers",
  authorize("ADMIN"),
  authController.listTimetableOfficers,
);
AuthRouter.post(
  "/timetable-officers",
  authorize("ADMIN"),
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
