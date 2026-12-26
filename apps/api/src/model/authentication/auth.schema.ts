import { z } from "zod";
export const CreateUserSchema = z.object({
  email: z.string().email(),
  password: z.string().min(6),
  role: z.enum(["ADMIN", "TIMETABLE_OFFICER"]),
  firstName: z.string().min(1),
  lastName: z.string().min(1),
});
export const userSchema = z.object({
  id: z.string().uuid(),
  schoolId: z.string().uuid(),
  firstName: z.string().min(1),
  lastName: z.string().min(1),
  email: z.string().email(),
  role: z.enum(["ADMIN", "TIMETABLE_OFFICER"]),
  isActive: z.boolean(),
  lastLoginAt: z.date().nullable(),
  createdAt: z.date(),
  updatedAt: z.date(),
});
export const createUserReqSchema = z.object({
  body: CreateUserSchema,
});
export const loginReqSchema = z.object({
  body: z.object({
    email: z.string().email(),
    password: z.string().min(6),
  }),
});
export const updateProfileReqSchema = z.object({
  body: z.object({
    firstName: z.string().trim().min(1).max(100),
    lastName: z.string().trim().min(1).max(100),
    email: z.string().trim().email().max(254),
  }),
});
export const changePasswordReqSchema = z.object({
  body: z.object({
    currentPassword: z.string().min(1),
    newPassword: z.string().min(8).max(128),
  }),
});
export const requestPasswordResetReqSchema = z.object({
  body: z.object({
    email: z.string().trim().email().max(254),
  }),
});
export const resetPasswordReqSchema = z.object({
  body: z.object({
    token: z.string().min(1),
    newPassword: z.string().min(8).max(128),
  }),
});
export const createTimetableOfficerReqSchema = z.object({
  body: z.object({
    firstName: z.string().trim().min(1).max(100),
    lastName: z.string().trim().min(1).max(100),
    email: z.string().trim().email().max(254),
    password: z.string().min(8).max(128).optional(),
  }),
});
