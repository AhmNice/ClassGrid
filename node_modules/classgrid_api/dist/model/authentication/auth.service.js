import config from "../../config/config.js";
import authRepository from "./auth.repository.js";
import bcrypt from "bcrypt";
import crypto from "crypto";
import { ApiError } from "../../utils/errorHandler.js";
import { Prisma } from "../../generated/prisma/client.js";
import { SessionService } from "../../utils/session.js";
const BCRYPT_COST = 12;
// Used to keep login timing the same when the email doesn't exist.
const DUMMY_HASH = bcrypt.hashSync("dummy-password-for-timing", BCRYPT_COST);
export class AuthService {
    authRepository;
    constructor(authRepository) {
        this.authRepository = authRepository;
    }
    normalizeEmail(email) {
        return email.trim().toLowerCase();
    }
    hashPassword(password) {
        return bcrypt.hash(password, BCRYPT_COST);
    }
    comparePassword(plainText, hashed) {
        return bcrypt.compare(plainText, hashed);
    }
    toSafeUser(user) {
        const { passwordHash: _passwordHash, ...safeUser } = user;
        return safeUser;
    }
    // No fallback: OTP_HMAC_SECRET must be validated at startup.
    hashOtp(otp) {
        return crypto
            .createHmac("sha256", config.OTP_HMAC_SECRET)
            .update(otp)
            .digest("hex");
    }
    async createUser(userData) {
        const email = this.normalizeEmail(userData.email);
        if (await this.authRepository.findUserByEmail(email)) {
            throw new ApiError(409, "User with this email already exists");
        }
        const passwordHash = await this.hashPassword(userData.password);
        const { password: _password, ...rest } = userData;
        try {
            const user = await this.authRepository.createUser({
                ...rest,
                email,
                password: passwordHash,
            });
            return this.toSafeUser(user);
        }
        catch (error) {
            if (error instanceof Prisma.PrismaClientKnownRequestError &&
                error.code === "P2002") {
                throw new ApiError(409, "User with this email already exists");
            }
            throw error;
        }
    }
    async loginUser(email, password) {
        const user = await this.authRepository.findUserByEmailWithPassword(this.normalizeEmail(email));
        // Always run bcrypt so response time doesn't reveal whether the email exists.
        const isMatch = await this.comparePassword(password, user?.passwordHash ?? DUMMY_HASH);
        if (!user || !isMatch) {
            throw new ApiError(401, "Invalid email or password");
        }
        if (!user.isActive) {
            throw new ApiError(403, "This account has been deactivated");
        }
        await this.authRepository.updateLastLogin(user.id, new Date());
        return this.toSafeUser(user);
    }
    async logoutUser(req, res) {
        await SessionService.logout(req, res);
    }
    async currentUser(req) {
        if (!req.user) {
            throw new ApiError(401, "Not authenticated");
        }
        const user = await this.authRepository.findUserById(req.user.userId);
        if (!user) {
            throw new ApiError(404, "User not found");
        }
        return user;
    }
    async updateProfile(req, data) {
        if (!req.user)
            throw new ApiError(401, "Not authenticated");
        const email = this.normalizeEmail(data.email);
        const existing = await this.authRepository.findUserByEmail(email);
        if (existing && existing.id !== req.user.userId) {
            throw new ApiError(409, "An account with this email already exists");
        }
        try {
            return await this.authRepository.updateProfile(req.user.userId, {
                firstName: data.firstName.trim(),
                lastName: data.lastName.trim(),
                email,
            });
        }
        catch (error) {
            if (error instanceof Prisma.PrismaClientKnownRequestError &&
                error.code === "P2002") {
                throw new ApiError(409, "An account with this email already exists");
            }
            throw error;
        }
    }
    async changePassword(req, currentPassword, newPassword) {
        if (!req.user)
            throw new ApiError(401, "Not authenticated");
        const user = await this.authRepository.findUserByIdWithPassword(req.user.userId);
        if (!user) {
            throw new ApiError(404, "User not found");
        }
        if (!(await this.comparePassword(currentPassword, user.passwordHash))) {
            throw new ApiError(400, "Current password is incorrect");
        }
        await this.authRepository.updatePassword(user.id, await this.hashPassword(newPassword));
    }
    async listTimetableOfficers(req) {
        if (!req.user?.schoolId)
            throw new ApiError(401, "Not authenticated");
        return await this.authRepository.findTimetableOfficersBySchool(req.user.schoolId);
    }
    async createTimetableOfficer(req, data) {
        if (!req.user?.schoolId)
            throw new ApiError(401, "Not authenticated");
        return await this.createUser({
            ...data,
            password: data.password ?? crypto.randomBytes(32).toString("base64url"),
            schoolId: req.user.schoolId,
            role: "TIMETABLE_OFFICER",
        });
    }
}
const authService = new AuthService(authRepository);
export default authService;
