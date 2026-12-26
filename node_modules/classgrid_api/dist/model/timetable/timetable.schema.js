import { z } from "zod";
const timetableIdParams = z.object({
    timetableId: z.string().uuid(),
});
const timetableFields = z.object({
    termId: z.string().uuid(),
    name: z.string().trim().min(1),
    version: z.coerce.number().int().positive(),
    basedOnId: z.string().uuid().nullable().optional(),
});
export const createTimetableReqSchema = z.object({
    body: timetableFields,
});
export const timetableIdReqSchema = z.object({
    params: timetableIdParams,
});
export const timetableMasterExportReqSchema = z.object({
    params: z.object({
        timetableId: z.string().uuid(),
        classStage: z.string().optional(),
        showTeacherName: z.boolean().optional(),
    }),
});
export const timetableTeacherExportReqSchema = z.object({
    params: z.object({
        timetableId: z.string().uuid(),
        teacherId: z.string().uuid(),
    }),
});
export const timetableClassExportReqSchema = z.object({
    params: z.object({
        timetableId: z.string().uuid(),
        classArmId: z.string().uuid(),
    }),
});
export const updateTimetableReqSchema = z.object({
    params: timetableIdParams,
    body: z.object({
        name: z.string().trim().min(1),
    }),
});
export const duplicateTimetableReqSchema = z.object({
    params: timetableIdParams,
    body: z.object({
        name: z.string().trim().min(1),
    }),
});
export const timetableListReqSchema = z.object({
    query: z
        .object({
        sessionId: z.string().uuid().optional(),
        termId: z.string().uuid().optional(),
    })
        .refine((query) => Boolean(query.sessionId || query.termId), "Either sessionId or termId is required"),
});
export const generateTimetableReqSchema = z.object({
    body: z.object({
        termId: z.string().uuid(),
        name: z.string().trim().min(1).max(120),
    }),
});
export const generationStatusReqSchema = z.object({
    params: z.object({ generationId: z.string().uuid() }),
});
export const generationHistoryReqSchema = z.object({
    query: z.object({
        page: z.coerce.number().int().positive().default(1),
        limit: z.coerce.number().int().positive().max(100).default(20),
    }),
});
