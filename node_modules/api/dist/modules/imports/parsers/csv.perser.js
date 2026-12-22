import { Readable } from "node:stream";
import { pipeline } from "node:stream/promises";
import csv from "csv-parser";
import { ApiError } from "@/utils/errorHandler.js";
export const parseCsvBuffer = async (fileBuffer) => {
    const rows = [];
    try {
        await pipeline(Readable.from([fileBuffer]), csv({
            mapHeaders: ({ header }) => header.trim(),
            mapValues: ({ value }) => typeof value === "string" ? value.trim() : value,
        }), async function (source) {
            for await (const row of source) {
                rows.push(row);
            }
        });
    }
    catch (error) {
        throw new ApiError(400, `Error parsing CSV: ${error instanceof Error ? error.message : "Unknown error"}`);
    }
    return rows;
};
