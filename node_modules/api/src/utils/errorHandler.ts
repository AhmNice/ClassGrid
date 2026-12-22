import { Prisma } from "@/generated/prisma/client.js";
import { TokenType } from "@/types/general.js";
import type { NextFunction, Request, Response } from "express";
import multer from "multer";

/** One problem with one input. The frontend shows it under that input. */
export type FieldError = {
  field: string;
  message: string;
};

export class ApiError extends Error {
  public statusCode: number;
  public details?: unknown;
  public success: boolean;
  public errors: FieldError[];

  constructor(
    statusCode: number,
    message: string = "Something went wrong",
    errors: FieldError[] = [],
    details: unknown = null,
    stack: string = "",
  ) {
    super(message);
    this.name = this.constructor.name;
    this.statusCode = statusCode;
    this.details = details;
    this.success = false;
    this.errors = errors;

    if (stack) {
      this.stack = stack;
    } else {
      Error.captureStackTrace(this, this.constructor);
    }
  }
}

export class TokenExpiredApiError extends ApiError {
  constructor(type: TokenType) {
    super(401, `Unauthorized: ${type} token expired.`);
  }
}

const MAX_UPLOAD_MB = 5; // keep in sync with the multer limit

const fromMulterError = (err: multer.MulterError): ApiError => {
  switch (err.code) {
    case "LIMIT_FILE_SIZE":
      return new ApiError(
        413,
        `File too large. Maximum size is ${MAX_UPLOAD_MB}MB.`,
      );
    case "LIMIT_UNEXPECTED_FILE":
      return new ApiError(400, `Unexpected file field: ${err.field}`);
    default:
      return new ApiError(400, err.message);
  }
};

const fromPrismaError = (
  err: Prisma.PrismaClientKnownRequestError,
): ApiError | null => {
  switch (err.code) {
    case "P2002":
      return new ApiError(409, "A record with these values already exists.");
    case "P2003":
    case "P2004":
      return new ApiError(
        409,
        "This change conflicts with a related record. Check that referenced records exist and are not in use.",
      );
    case "P2011":
      return new ApiError(422, "A required field cannot be empty.");
    case "P2000":
      return new ApiError(422, "A field value is too long.");
    case "P2006":
      return new ApiError(422, "A field value is invalid.");
    case "P2012":
      return new ApiError(422, "A required field is missing.");
    case "P2023":
      return new ApiError(422, "A field value has an invalid format.");
    case "P2014":
      return new ApiError(
        409,
        "This change would break a required relationship between records.",
      );
    case "P2025":
      return new ApiError(404, "The requested record was not found.");
    case "P2034":
      return new ApiError(
        409,
        "The record changed during this request. Please try again.",
      );
    default:
      return null;
  }
};

const toApiError = (err: any): ApiError => {
  if (err instanceof ApiError) return err;
  if (err instanceof multer.MulterError) return fromMulterError(err);
  if (err instanceof Prisma.PrismaClientKnownRequestError) {
    const prismaError = fromPrismaError(err);
    if (prismaError) return prismaError;
  }

  return new ApiError(
    err?.statusCode || 500,
    err?.message || "Internal Server Error",
    err?.errors || [],
    err?.details ?? null,
    err?.stack,
  );
};

export const errorHandler = (
  err: any,
  _req: Request,
  res: Response,
  _next: NextFunction,
) => {
  const error = toApiError(err);

  return res.status(error.statusCode).json({
    message: error.message,
    success: false,
    statusCode: error.statusCode,
    errors: error.errors,
    ...(error.details != null && { details: error.details }),
    ...(process.env.NODE_ENV === "development" && { stack: error.stack }),
  });
};
