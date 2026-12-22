import { Readable } from "node:stream";
import { pipeline } from "node:stream/promises";
import csv from "csv-parser";
import { ApiError } from "@/utils/errorHandler.js";

export type CsvRow = Record<string, string>;

export const parseCsvBuffer = async <T = CsvRow>(
  fileBuffer: Buffer,
): Promise<T[]> => {
  const rows: T[] = [];

  try {
    await pipeline(
      Readable.from([fileBuffer]),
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
