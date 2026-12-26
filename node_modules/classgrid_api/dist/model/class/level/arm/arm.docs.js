import { registry } from "../../../../docs/registry.js";
import { z } from "zod";
const armParams = z.object({
    classLevelId: z.string().uuid(),
    armId: z.string().uuid(),
});
const armResponse = z.object({
    id: z.string().uuid(),
    schoolId: z.string().uuid(),
    classLevelId: z.string().uuid(),
    academicTrackId: z.string().uuid().nullable(),
    name: z.string(),
    isActive: z.boolean(),
    createdAt: z.string().datetime(),
    updatedAt: z.string().datetime(),
});
const armFields = z.object({
    name: z.string().min(1),
    isActive: z.boolean().optional(),
    academicTrackId: z.string().uuid().nullable().optional(),
});
const response = (description) => ({
    description,
    content: {
        "application/json": {
            schema: z.object({
                statusCode: z.number(),
                data: armResponse,
                message: z.string(),
            }),
        },
    },
});
registry.registerPath({
    method: "post",
    path: "/api/v1/class-levels/{classLevelId}/arms",
    tags: ["Class Arms"],
    summary: "Create a class arm",
    description: "JSS arms cannot have a track. SS arms require an active track belonging to the authenticated school.",
    security: [{ cookieAuth: [] }, { bearerAuth: [] }],
    request: {
        params: armParams.pick({ classLevelId: true }),
        body: {
            required: true,
            content: { "application/json": { schema: armFields } },
        },
    },
    responses: {
        201: response("Class arm created"),
        401: { description: "Authentication required" },
        404: { description: "Class level or track not found in this school" },
        422: { description: "Track does not satisfy the class stage rules" },
    },
});
registry.registerPath({
    method: "patch",
    path: "/api/v1/class-levels/{classLevelId}/arms/{armId}",
    tags: ["Class Arms"],
    summary: "Update a class arm",
    description: "Preserves existing track relationships. SS arms must retain or select a valid track; JSS arms cannot have a track.",
    security: [{ cookieAuth: [] }, { bearerAuth: [] }],
    request: {
        params: armParams,
        body: {
            required: true,
            content: {
                "application/json": {
                    schema: armFields
                        .partial()
                        .refine((body) => Object.keys(body).length > 0),
                },
            },
        },
    },
    responses: {
        200: response("Class arm updated"),
        401: { description: "Authentication required" },
        404: { description: "Class arm not found in this school" },
        422: { description: "Track does not satisfy the class stage rules" },
    },
});
registry.registerPath({
    method: "get",
    path: "/api/v1/class-levels/arms/all",
    tags: ["Class Arms"],
    summary: "List class arms",
    description: "Returns class arms for the authenticated school, including class stage and assigned track name and ID.",
    security: [{ cookieAuth: [] }, { bearerAuth: [] }],
    responses: {
        200: {
            description: "Class arms fetched",
            content: {
                "application/json": {
                    schema: z.object({
                        statusCode: z.number(),
                        data: z.array(armResponse.extend({
                            className: z.string(),
                            classStage: z.enum(["JSS", "SS"]),
                            track: z.string().nullable(),
                        })),
                        message: z.string(),
                    }),
                },
            },
        },
        401: { description: "Authentication required" },
    },
});
