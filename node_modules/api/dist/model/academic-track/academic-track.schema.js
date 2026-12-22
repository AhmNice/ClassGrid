import { z } from "zod";
const trackIdParams = z.object({ trackId: z.string().uuid() });
const trackFields = z.object({
    name: z.string().trim().min(1),
    description: z.string().trim().nullable().optional(),
});
const listQuery = z.object({
    isActive: z.preprocess((value) => (value === "true" ? true : value === "false" ? false : value), z.boolean().optional()),
});
export const academicTrackListReqSchema = z.object({ query: listQuery });
export const createAcademicTrackReqSchema = z.object({
    body: trackFields,
});
export const academicTrackIdReqSchema = z.object({
    params: trackIdParams,
});
export const updateAcademicTrackReqSchema = z.object({
    params: trackIdParams,
    body: trackFields
        .partial()
        .extend({ isActive: z.boolean().optional() })
        .refine((body) => Object.keys(body).length > 0),
});
export const replaceTrackSubjectsReqSchema = z.object({
    params: trackIdParams,
    body: z.object({ subjectIds: z.array(z.string().uuid()) }),
});
