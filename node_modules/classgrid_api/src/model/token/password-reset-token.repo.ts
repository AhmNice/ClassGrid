import { prisma } from "@/lib/prisma.js";
import { PrismaTx } from "@/types/general.js";

export class PasswordResetTokenRepository {
  static save(
    userId: string,
    tokenHash: string,
    expiresAt: Date,
    tx: PrismaTx = prisma,
  ) {
    return tx.passwordResetToken.create({
      data: {
        userId,
        tokenHash,
        expiresAt,
      },
    });
  }

  static findByHash(tokenHash: string, tx: PrismaTx = prisma) {
    return tx.passwordResetToken.findUnique({
      where: { tokenHash },
    });
  }

  static deleteByHash(tokenHash: string, tx: PrismaTx = prisma) {
    return tx.passwordResetToken.deleteMany({
      where: { tokenHash },
    });
  }

  static deleteAllForUser(userId: string, tx: PrismaTx = prisma) {
    return tx.passwordResetToken.deleteMany({
      where: { userId },
    });
  }
}
