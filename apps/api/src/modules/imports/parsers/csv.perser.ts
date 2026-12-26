import { Readable } from "node:stream";
import { pipeline } from "node:stream/promises";
import csv from "csv-parser";
import { ApiError } from "@/utils/errorHandler.js";

export type CsvRow = Record<string, string>;

export const parseCsvBuffer = async <T = CsvRow>(
  fileBuffer: Buffer,
): Promise<T[]> => {
  const rows: T[] = [];
  // Excel commonly prefixes UTF-8 CSV files with a BOM; it is not part of the
  // first column name and must be removed before csv-parser reads the header.
  const normalizedBuffer = fileBuffer.subarray(0, 3).equals(Buffer.from([0xef, 0xbb, 0xbf]))
    ? fileBuffer.subarray(3)
    : fileBuffer;

  try {
    await pipeline(
      Readable.from([normalizedBuffer]),
      csv({
        mapHeaders: ({ header }) => header.trim(),
        mapValues: ({ value }) =>
          typeof value === "string" ? value.trim() : value,
      }),
      async function (source) {
        for await (const row of source) {
          rows.push(row as T);
        }
      },
    );
  } catch (error) {
    throw new ApiError(
      400,
      `Error parsing CSV: ${error instanceof Error ? error.message : "Unknown error"}`,
    );
  }

  return rows;
};
