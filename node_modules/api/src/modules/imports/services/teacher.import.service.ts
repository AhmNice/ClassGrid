import { ApiError, type FieldError } from "@/utils/errorHandler.js";
import { parseCsvBuffer } from "@/modules/imports/parsers/csv.perser.js";
import { validateTeacherRows } from "@/modules/imports/validators/teacherRow.validtor.js";
import { ITeacherRepo } from "@/model/teacher/teacher.repo.js";
import { ITeacherCreate } from "@/model/teacher/teacher.interface.js";

// Cap batch size to keep memory usage, CSV parsing, and DB inserts bounded.
const MAX_ROWS = 1000;

export interface ImportResult {
  imported: number;
}

/**
 * Handles bulk importing teacher records from uploaded CSV files for a school.
 */
export class TeacherImportService {
  constructor(private readonly teacherRepository: ITeacherRepo) {}

  /**
   * Parses, validates, deduplicates, and persists teacher rows from a CSV upload.
   *
   * @throws {ApiError} 400 when file/row constraints, schema validation, or in-file
   *   duplicates fail; 409 when matching teachers already exist in the school.
   */
  async uploadTeachersFromCsv(
    file: Express.Multer.File | undefined,
    schoolId: string,
  ): Promise<ImportResult> {
    if (!file) throw new ApiError(400, "No file uploaded");

    const rows = await parseCsvBuffer<ITeacherCreate>(file.buffer);

    if (rows.length === 0) {
      throw new ApiError(400, "The CSV file has no data rows");
    }
    if (rows.length > MAX_ROWS) {
      throw new ApiError(
        400,
        `Too many rows. Maximum is ${MAX_ROWS} per upload`,
      );
    }

    // Validate all rows up front so the caller receives complete row-level feedback.
    const validRows = validateTeacherRows(rows);
    this.assertNoDuplicatesInFile(validRows);

    // Attach target schoolId before checking database collisions or inserting.
    const teachers: ITeacherCreate[] = validRows.map((row) => ({
      ...row,
      schoolId,
    }));

    // Reject the entire batch if any email or staffCode already exists in the school.
    const existing = await this.teacherRepository.findMultipleDuplicates(
      schoolId,
      teachers.map((t) => ({ email: t.email, staffCode: t.staffCode })),
    );

    if (existing.length > 0) {
      this.throwExistingDuplicates(validRows, existing);
    }

    await this.teacherRepository.createMany(teachers);

    return { imported: teachers.length };
  }

  /**
   * Maps conflicting database records back to 1-based CSV row numbers (accounting
   * for row 1 being the header) and throws a 409 conflict error.
   */
  private throwExistingDuplicates(
    rows: { email: string; staffCode: string }[],
    existing: { email: string | null; staffCode: string | null }[],
  ): never {
    // Normalize to lowercase for case-insensitive matching against CSV entries.
    const emails = new Set(
      existing.flatMap((t) => (t.email ? [t.email.toLowerCase()] : [])),
    );
    const staffCodes = new Set(
      existing.flatMap((t) => (t.staffCode ? [t.staffCode.toLowerCase()] : [])),
    );

    const errors: FieldError[] = [];

    rows.forEach((row, i) => {
      const rowNumber = i + 2; // Offset by 2: 0-based index + 1 for header row.
      if (emails.has(row.email.toLowerCase())) {
        errors.push({
          field: "email",
          message: `Row ${rowNumber}: a teacher with email "${row.email}" already exists`,
        });
      }
      if (staffCodes.has(row.staffCode.toLowerCase())) {
        errors.push({
          field: "staffCode",
          message: `Row ${rowNumber}: a teacher with staff code "${row.staffCode}" already exists`,
        });
      }
    });

    throw new ApiError(409, "Some teachers already exist", errors);
  }

  /**
   * Ensures `email` and `staffCode` values are unique within the uploaded CSV file
   * before querying or writing to the database.
   */
  private assertNoDuplicatesInFile(
    rows: { email?: string; staffCode?: string }[],
  ): void {
    const errors: FieldError[] = [];

    // Track first-seen line numbers per field so duplicate errors reference the earlier row.
    const check = (field: "email" | "staffCode") => {
      const seen = new Map<string, number>();
      rows.forEach((row, i) => {
        const value = row[field]?.toLowerCase();
        if (!value) return;
        const rowNumber = i + 2; // Offset by 2: 0-based index + 1 for header row.
        const firstSeen = seen.get(value);
        if (firstSeen) {
          errors.push({
            field,
            message: `Row ${rowNumber}: duplicate ${field} "${value}" (also in row ${firstSeen})`,
          });
        } else {
          seen.set(value, rowNumber);
        }
      });
    };

    check("email");
    check("staffCode");

    if (errors.length)
      throw new ApiError(400, "Duplicate values in CSV", errors);
  }
}
