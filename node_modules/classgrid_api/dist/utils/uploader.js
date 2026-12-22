import multer from "multer";
import path from "node:path";
import { ApiError } from "@/utils/errorHandler.js";
const MAX_FILE_SIZE = 5 * 1024 * 1024; // 5MB
const ALLOWED_MIME_TYPES = new Set([
    "text/csv",
    "application/csv",
    "application/vnd.ms-excel", // Windows often reports CSVs as this
]);
const fileFilter = (_req, file, cb) => {
    const ext = path.extname(file.originalname).toLowerCase();
    if (ALLOWED_MIME_TYPES.has(file.mimetype) && ext === ".csv") {
        cb(null, true);
    }
    else {
        cb(new ApiError(400, "Invalid file type. Only CSV files are allowed."));
    }
};
export const csvUpload = multer({
    storage: multer.memoryStorage(),
    fileFilter,
    limits: {
        fileSize: MAX_FILE_SIZE,
        files: 1,
    },
});
