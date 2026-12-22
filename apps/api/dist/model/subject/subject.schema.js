import { z } from "zod";
const subjectIdParams = z.object({
    subjectId: z.string().uuid(),
});
const listQuery = z.object({
    query: z.string().trim().optional(),
    isActive: z.preprocess((value) => (value === "true" ? true : value === "false" ? false : value), z.boolean().optional()),
    page: z.coerce.number().int().positive().default(1),
    limit: z.coerce.number().int().positive().max(100).default(20),
    sortBy: z.enum(["name", "code", "createdAt"]).default("name"),
    sortOrder: z.enum(["asc", "desc"]).default("asc"),
});
const subjectFields = z.object({
    name: z.string().trim().min(1),
    code: z.string().trim().min(1).nullable().optional(),
    isActive: z.boolean().optional(),
    classStage: z.array(z.enum(["JSS", "SS"])),
    academicTrackId: z.string().uuid().nullable().optional(),
    defaultPeriodsPerWeek: z.coerce
        .number()
        .int()
        .positive()
        .nullable()
        .optional(),
    defaultMaxPeriodsPerDay: z.coerce
        .number()
        .int()
        .positive()
        .nullable()
        .optional(),
    defaultMaxConsecutive: z.coerce
        .number()
        .int()
        .positive()
        .nullable()
        .optional(),
    defaultAllowConsecutive: z.boolean().optional(),
});
const schedulingRequirements = z.object({
    defaultPeriodsPerWeek: z.coerce
        .number()
        .int()
        .positive()
        .nullable()
        .optional(),
    defaultMaxPeriodsPerDay: z.coerce
        .number()
        .int()
        .positive()
        .nullable()
        .optional(),
    defaultMaxConsecutive: z.coerce
        .number()
        .int()
        .positive()
        .nullable()
        .optional(),
    defaultAllowConsecutive: z.boolean().optional(),
});
export const subjectListReqSchema = z.object({ query: listQuery });
export const createSubjectReqSchema = z.object({ body: subjectFields });
export const subjectIdReqSchema = z.object({ params: subjectIdParams });
export const importSubjectsReqSchema = z.object({
    body: z.object({ catalogueIds: z.array(z.string().uuid()).min(1).max(200) }),
});
export const importCsvSubjectsReqSchema = z.object({
    body: z.object({ subjects: z.array(z.object({ rowNumber: z.number().int().positive(), name: z.string().trim().min(1), code: z.string().trim().nullable().optional(), stage: z.enum(["JSS", "SS"]), academicTrackId: z.string().uuid().nullable().optional() })).min(1).max(1000) }),
});
export const updateSubjectReqSchema = z.object({
    params: subjectIdParams,
    body: subjectFields
        .partial()
        .refine((body) => Object.keys(body).length > 0, "At least one field is required"),
});
export const updateSubjectSchedulingRequirementsReqSchema = z.object({
    params: subjectIdParams,
    body: schedulingRequirements.refine((body) => Object.keys(body).length > 0, "At least one scheduling requirement is required"),
});
