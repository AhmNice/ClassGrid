import { z } from "zod";
const uuid = z.string().uuid();
const roomType = z.enum([
    "CLASSROOM",
    "COMPUTER_LAB",
    "SCIENCE_LAB",
    "HALL",
    "LIBRARY",
    "OTHER",
]);
export const createTeachingAssignmentReqSchema = z.object({
    body: z.object({
        sessionId: uuid,
        teacherId: uuid,
        subjectId: uuid,
        classArmId: uuid,
        periodsPerWeek: z.coerce.number().int().positive(),
        isActive: z.boolean().optional(),
        requiresDoublePeriod: z.boolean().optional(),
        requiredRoomType: roomType.optional(),
        maxPeriodsPerDay: z.coerce.number().int().positive().nullable().optional(),
    }),
});
const bulkRow = z.object({
    subjectId: uuid,
    teacherId: uuid,
    periodsPerWeek: z.coerce.number().int().positive().max(40),
    requiresDoublePeriod: z.boolean().optional(),
    maxPeriodsPerDay: z.coerce.number().int().positive().nullable().optional(),
});
export const bulkCreateTeachingAssignmentsReqSchema = z.object({
    body: z.object({
        sessionId: uuid,
        classArmId: uuid,
        assignments: z
            .array(bulkRow)
            .min(1, "Add at least one assignment")
            .max(60, "Too many assignments in one request")
            .refine((rows) => new Set(rows.map((row) => row.subjectId)).size === rows.length, "Each subject can only appear once"),
    }),
});
const bulkUpdateRow = z
    .object({
    id: uuid,
    teacherId: uuid.optional(),
    periodsPerWeek: z.coerce.number().int().positive().max(40).optional(),
    requiresDoublePeriod: z.boolean().optional(),
    maxPeriodsPerDay: z.coerce.number().int().positive().nullable().optional(),
})
    .refine((row) => Object.keys(row).length > 1, "At least one field is required");
export const bulkUpdateTeachingAssignmentsReqSchema = z.object({
    body: z.object({
        updates: z
            .array(bulkUpdateRow)
            .min(1, "Add at least one update")
            .max(60, "Too many updates in one request")
            .refine((rows) => new Set(rows.map((row) => row.id)).size === rows.length, "Each assignment can only appear once"),
    }),
});
export const bulkUnassignTeachingAssignmentsReqSchema = z.object({
    body: z.object({
        assignmentIds: z
            .array(uuid)
            .min(1, "Select at least one teaching assignment")
            .max(60, "Too many assignments in one request")
            .refine((ids) => new Set(ids).size === ids.length, "Each assignment can only appear once"),
    }),
});
export const teachingAssignmentIdReqSchema = z.object({
    params: z.object({ assignmentId: uuid }),
});
export const teachingAssignmentListReqSchema = z.object({
    query: z.object({
        sessionId: uuid.optional(),
        teacherId: uuid.optional(),
        subjectId: uuid.optional(),
        classArmId: uuid.optional(),
        isActive: z
            .preprocess((value) => value === "true" ? true : value === "false" ? false : value, z.boolean())
            .optional(),
    }),
});
export const teacherTeachingAssignmentsReqSchema = z.object({
    params: z.object({ teacherId: uuid }),
    query: z.object({ sessionId: uuid.optional() }),
});
export const updateTeachingAssignmentReqSchema = z.object({
    params: z.object({ assignmentId: uuid }),
    body: z
        .object({
        teacherId: uuid.optional(),
        periodsPerWeek: z.coerce.number().int().positive().optional(),
        isActive: z.boolean().optional(),
        requiresDoublePeriod: z.boolean().optional(),
        requiredRoomType: roomType.nullable().optional(),
        maxPeriodsPerDay: z.coerce
            .number()
            .int()
            .positive()
            .nullable()
            .optional(),
    })
        .refine((body) => Object.keys(body).length > 0, "At least one field is required"),
});
export const classTeachingAssignmentsReqSchema = z.object({
    params: z.object({
        sessionId: uuid,
        classLevelId: uuid,
        classArmId: uuid,
    }),
});
