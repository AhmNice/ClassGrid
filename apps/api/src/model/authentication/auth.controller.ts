import { SessionService } from "@/utils/session.js";
import authService, { IAuthService } from "./auth.service.js";
import { asyncHandler } from "@/lib/asyncHandler.js";
import { ICreateUser } from "./auth.interface.js";
import { Request, Response } from "express";
import { ApiResponse } from "@/utils/api-response.js";
import { ApiError } from "@/utils/errorHandler.js";
import { SessionPayload } from "@/interface/session.interface.js";
class AuthController {
  constructor(private readonly authService: IAuthService) {}
  readonly createUser = asyncHandler(async (req: Request, res: Response) => {
    const schoolId = req.user?.schoolId;
    if (!schoolId) throw new ApiError(401, "Not authenticated");
    const userData = {
      ...(req.body as ICreateUser),
      schoolId,
    };
    const user = await this.authService.createUser(userData);
    res
      .status(201)
      .json(new ApiResponse(201, user, "User created successfully"));
  });
  readonly loginUser = asyncHandler(async (req: Request, res: Response) => {
    const { email, password } = req.body;
    const user = await this.authService.loginUser(email, password);
    const sessionPayload: SessionPayload = {
      userId: user.id,
      role: user.role,
      email: user.email,
      schoolId: user.schoolId,
    };
    await SessionService.signTo(res, sessionPayload);
    res.status(200).json(new ApiResponse(200, user, "Login successful"));
  });
  readonly currentUser = asyncHandler(async (req: Request, res: Response) => {
    const user = await this.authService.currentUser(req);
    res.status(200).json(new ApiResponse(200, user, "Current user fetched"));
  });
  readonly updateProfile = asyncHandler(async (req: Request, res: Response) => {
    const user = await this.authService.updateProfile(req, req.body);
    res.status(200).json(new ApiResponse(200, user, "Profile updated"));
  });
  readonly changePassword = asyncHandler(
    async (req: Request, res: Response) => {
      const { currentPassword, newPassword } = req.body;
      await this.authService.changePassword(req, currentPassword, newPassword);
      res.status(200).json(new ApiResponse(200, null, "Password updated"));
    },
  );
  readonly requestPasswordReset = asyncHandler(
    async (req: Request, res: Response) => {
      await this.authService.requestPasswordReset(req.body.email);
      res
        .status(200)
        .json(
          new ApiResponse(
            200,
            null,
            "If your email matches an account, a reset link has been sent",
          ),
        );
    },
  );
  readonly resetPassword = asyncHandler(async (req: Request, res: Response) => {
    const { token, newPassword } = req.body;
    await this.authService.resetPassword(token, newPassword);
    res.status(200).json(new ApiResponse(200, null, "Password updated"));
  });
  readonly listTimetableOfficers = asyncHandler(
    async (req: Request, res: Response) => {
      const users = await this.authService.listTimetableOfficers(req);
      res
        .status(200)
        .json(new ApiResponse(200, users, "Timetable officers fetched"));
    },
  );
  readonly createTimetableOfficer = asyncHandler(
    async (req: Request, res: Response) => {
      const user = await this.authService.createTimetableOfficer(req, req.body);
      res
        .status(201)
        .json(new ApiResponse(201, user, "Timetable officer created"));
    },
  );
  readonly logoutUser = asyncHandler(async (req: Request, res: Response) => {
    await this.authService.logoutUser(req, res);
    res.status(200).json(new ApiResponse(200, null, "Logout successful"));
  });
}
const authController = new AuthController(authService);
export default authController;
