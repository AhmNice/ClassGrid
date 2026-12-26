import crypto from "crypto";
import { ApiError } from "@/utils/errorHandler.js";
import { PasswordResetTokenRepository } from "./password-reset-token.repo.js";

const TOKEN_TTL_MS = 60 * 60 * 1000;

export class PasswordResetTokenService {
  static async create(userId: string) {
    const token = crypto.randomBytes(32).toString("base64url");
    const tokenHash = this.hash(token);
    const expiresAt = new Date(Date.now() + TOKEN_TTL_MS);

    // Keep at most one active reset token per user.
    await PasswordResetTokenRepository.deleteAllForUser(userId);
    await PasswordResetTokenRepository.save(userId, tokenHash, expiresAt);

    return { token, expiresAt };
  }

  static async verify(token: string) {
    const tokenHash = this.hash(token);
    const record = await PasswordResetTokenRepository.findByHash(tokenHash);

    if (!record || record.usedAt || record.expiresAt <= new Date()) {
      throw new ApiError(400, "Password reset token is invalid or expired");
    }

    return record;
  }

  static async delete(token: string) {
    return PasswordResetTokenRepository.deleteByHash(this.hash(token));
  }

  static deleteAllForUser(userId: string) {
    return PasswordResetTokenRepository.deleteAllForUser(userId);
  }

  private static hash(token: string) {
    return crypto.createHash("sha256").update(token).digest("hex");
  }
}
