import { z } from "zod";
import { ApiError, type FieldError } from "@/utils/errorHandler.js";
import { ITeacherCreate } from "@/model/teacher/teacher.interface.js";
/** CSV cells are always strings, and empty cells arrive as "". Treat "" as missing. */
const emptyToUndefined = (value: unknown) =>
  typeof value === "string" && value.trim() === "" ? undefined : value;

/** CSV cells are strings; "" means the cell was left blank. */
const requiredText = (label: string) =>
  z
    .string({ error: `${label} is required` })
    .trim()
    .min(1, `${label} is required`);

const requiredNumber = (label: string) =>
  z.preprocess(
    (value) => {
      if (typeof value !== "string") return value;
      const v = value.trim();
      return v === "" ? undefined : Number(v); // "abc" -> NaN, rejected below
    },
    z
      .number({ error: `${label} is required and must be a number` })
      .int(`${label} must be a whole number`)
      .positive(`${label} must be greater than 0`),
  );

const requiredBoolean = z.preprocess(
  (value) => {
    if (typeof value !== "string") return value;
    const s = value.trim().toLowerCase();
    if (s === "") return undefined;
    if (["true", "yes", "y", "1"].includes(s)) return true;
    if (["false", "no", "n", "0"].includes(s)) return false;
    return value; // let z.boolean() reject it
  },
  z.boolean({ error: "isActive must be true/false, yes/no, or 1/0" }),
);

export const teacherRowSchema = z.object({
  title: requiredText("Title"),
  firstName: requiredText("First name"),
  lastName: requiredText("Last name"),
  email: requiredText("Email").pipe(z.string().email("Invalid email address")),
  phone: requiredText("Phone number")
    .min(10, "Phone number must be at least 10 digits")
    .max(11, "Phone number must be at most 11 digits")
    .regex(/^\d+$/, "Phone number must contain digits only"),
  staffCode: requiredText("Staff code"),
  maxPeriodsPerDay: requiredNumber("Max periods per day"),
  maxPeriodsPerWeek: requiredNumber("Max periods per week"),
  maxConsecutivePeriods: requiredNumber("Max consecutive periods"),
  isActive: requiredBoolean,
});

export type ValidatedTeacherRow = z.infer<typeof teacherRowSchema>;

const REQUIRED_HEADERS = ["firstName", "lastName"] as const;

/** Fails fast with a clear message if required columns are missing. */
export const assertTeacherHeaders = (rows: ITeacherCreate[]): void => {
  if (rows.length === 0) return;

  const headers = new Set(Object.keys(rows[0]));
  const missing = REQUIRED_HEADERS.filter((h) => !headers.has(h));

  if (missing.length) {
    throw new ApiError(
      400,
      `Missing required column(s): ${missing.join(", ")}`,
    );
  }
};

const toFieldErrors = (error: z.ZodError, rowNumber?: number): FieldError[] =>
  error.issues.map((issue) => ({
    field: issue.path.join("."),
    message: rowNumber ? `Row ${rowNumber}: ${issue.message}` : issue.message,
  }));

export const validateTeacherRow = (
  row: ITeacherCreate,
  rowNumber?: number,
): ValidatedTeacherRow => {
  const result = teacherRowSchema.safeParse(row);

  if (!result.success) {
    throw new ApiError(
      400,
      "Invalid teacher data in CSV",
      toFieldErrors(result.error, rowNumber),
    );
  }

  return result.data;
};

/** Validates every row and reports all problems at once. */
export const validateTeacherRows = (
  rows: ITeacherCreate[],
): ValidatedTeacherRow[] => {
  assertTeacherHeaders(rows);

  const valid: ValidatedTeacherRow[] = [];
  const errors: FieldError[] = [];

  rows.forEach((row, i) => {
    const rowNumber = i + 2; // +1 for 0-index, +1 for the header row
    const result = teacherRowSchema.safeParse(row);

    if (result.success) {
      valid.push(result.data);
    } else {
      errors.push(...toFieldErrors(result.error, rowNumber));
    }
  });

  if (errors.length) {
    throw new ApiError(400, "CSV validation failed", errors);
  }

  return valid;
};
