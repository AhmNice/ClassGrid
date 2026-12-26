import { registry } from "../../docs/registry.js";
import { z } from "zod";
const subjectParams = z.object({ subjectId: z.string().uuid() });
const subjectFields = z.object({
    name: z.string().trim().min(1),
    code: z.string().trim().min(1).nullable().optional(),
    isActive: z.boolean().optional(),
    classStage: z.array(z.enum(["JSS", "SS"])),
    preferredTimeOfDay: z.enum(["ANYTIME", "MORNING", "AFTERNOON"]).optional(),
    restrictedTimeOfDay: z.enum(["NONE", "MORNING", "AFTERNOON"]).optional(),
    academicTrackId: z.string().uuid().nullable().optional(),
    defaultPeriodsPerWeek: z.number().int().positive().nullable().optional(),
    defaultMaxPeriodsPerDay: z.number().int().positive().nullable().optional(),
});
const subjectResponse = subjectFields.extend({
    preferredTimeOfDay: z.enum(["ANYTIME", "MORNING", "AFTERNOON"]),
    restrictedTimeOfDay: z.enum(["NONE", "MORNING", "AFTERNOON"]),
    id: z.string().uuid(),
    schoolId: z.string().uuid(),
    code: z.string().nullable(),
    isActive: z.boolean(),
    academicTrackId: z.string().uuid().nullable(),
    academicTrack: z
        .object({
        id: z.string().uuid(),
        name: z.string(),
        isActive: z.boolean(),
    })
        .nullable(),
    createdAt: z.string().datetime(),
    updatedAt: z.string().datetime(),
});
const envelope = (data, description) => ({
    description,
    content: {
        "application/json": {
            schema: z.object({
                statusCode: z.number(),
                data,
                message: z.string(),
            }),
        },
    },
});
const jsonResponse = (description) => ({
    ...envelope(subjectResponse, description),
});
registry.registerPath({
    method: "post",
    path: "/api/v1/subjects/import/csv",
    tags: ["Subjects"],
    summary: "Import CSV subject rows into the authenticated school",
    description: "Accepts up to 1,000 validated subject rows. The server verifies stages and active school track ownership; JSS subjects cannot have tracks. Existing subjects are skipped using case insensitive name or code matching.",
    security: [{ cookieAuth: [] }, { bearerAuth: [] }],
    request: {
        body: {
            required: true,
            content: {
                "application/json": {
                    schema: z.object({
                        subjects: z
                            .array(z.object({
                            rowNumber: z.number().int().positive(),
                            name: z.string().trim().min(1),
                            code: z.string().nullable().optional(),
                            stage: z.enum(["JSS", "SS"]),
                            academicTrackId: z.string().uuid().nullable().optional(),
                        }))
                            .min(1)
                            .max(1000),
                    }),
                },
            },
        },
    },
    responses: {
        200: {
            description: "Import summary",
            content: {
                "application/json": {
                    schema: z.object({
                        statusCode: z.number(),
                        data: z.object({
                            imported: z.array(subjectResponse),
                            alreadyPresent: z.array(subjectResponse),
                            processed: z.number(),
                            invalid: z.number(),
                        }),
                        message: z.string(),
                    }),
                },
            },
        },
        401: { description: "Authentication required" },
        422: { description: "A subject or academic track is invalid" },
    },
});
registry.registerPath({
    method: "post",
    path: "/api/v1/subjects/import",
    tags: ["Subjects"],
    summary: "Import catalogue subjects into the authenticated school",
    security: [{ cookieAuth: [] }, { bearerAuth: [] }],
    request: {
        body: {
            required: true,
            content: {
                "application/json": {
                    schema: z.object({
                        catalogueIds: z.array(z.string().uuid()).min(1).max(200),
                    }),
                },
            },
        },
    },
    responses: {
        200: {
            description: "Subjects imported or already present",
            content: {
                "application/json": {
                    schema: z.object({
                        statusCode: z.number(),
                        data: z.object({
                            imported: z.array(subjectResponse),
                            alreadyPresent: z.array(subjectResponse),
                        }),
                        message: z.string(),
                    }),
                },
            },
        },
        401: { description: "Authentication required" },
        422: {
            description: "Catalogue subject or required school academic track is unavailable",
        },
    },
});
registry.registerPath({
    method: "get",
    path: "/api/v1/subjects",
    tags: ["Subjects"],
    summary: "List subjects",
    security: [{ cookieAuth: [] }, { bearerAuth: [] }],
    request: {
        query: z.object({
            query: z.string().optional(),
            isActive: z.boolean().optional(),
            page: z.number().int().positive().optional(),
            limit: z.number().int().positive().max(100).optional(),
            sortBy: z.enum(["name", "code", "createdAt"]).optional(),
            sortOrder: z.enum(["asc", "desc"]).optional(),
        }),
    },
    responses: {
        200: {
            description: "Subjects fetched",
            content: {
                "application/json": {
                    schema: z.object({
                        statusCode: z.number(),
                        data: z.array(subjectResponse),
                        message: z.string(),
                        meta: z.object({
                            page: z.number(),
                            limit: z.number(),
                            total: z.number(),
                            totalPages: z.number(),
                        }),
                    }),
                },
            },
        },
        401: { description: "Authentication required" },
    },
});
registry.registerPath({
    method: "get",
    path: "/api/v1/subjects/{subjectId}",
    tags: ["Subjects"],
    summary: "Get a subject",
    security: [{ cookieAuth: [] }, { bearerAuth: [] }],
    request: { params: subjectParams },
    responses: {
        200: jsonResponse("Subject fetched"),
        401: { description: "Authentication required" },
        404: { description: "Subject not found in this school" },
    },
});
registry.registerPath({
    method: "post",
    path: "/api/v1/subjects",
    tags: ["Subjects"],
    summary: "Create a subject",
    description: "JSS subjects cannot have an academic track. SS-only subjects may have one active track from the authenticated school or remain general.",
    security: [{ cookieAuth: [] }, { bearerAuth: [] }],
    request: {
        body: {
            required: true,
            content: { "application/json": { schema: subjectFields } },
        },
    },
    responses: {
        201: jsonResponse("Subject created"),
        401: { description: "Authentication required" },
        422: { description: "Subject stage or academic track is invalid" },
    },
});
registry.registerPath({
    method: "patch",
    path: "/api/v1/subjects/{subjectId}",
    tags: ["Subjects"],
    summary: "Update a subject",
    description: "Track assignments are school-scoped. Send academicTrackId: null to make an SS subject general; omitted fields retain existing values.",
    security: [{ cookieAuth: [] }, { bearerAuth: [] }],
    request: {
        params: subjectParams,
        body: {
            required: true,
            content: {
                "application/json": {
                    schema: subjectFields
                        .partial()
                        .refine((body) => Object.keys(body).length > 0),
                },
            },
        },
    },
    responses: {
        200: jsonResponse("Subject updated"),
        401: { description: "Authentication required" },
        404: { description: "Subject not found in this school" },
        422: { description: "Subject stage or academic track is invalid" },
    },
});
