import { z } from "zod";

const catalogueIdParams = z.object({
  catalogueId: z.string().uuid(),
});

const catalogueListQuery = z.object({
  stage: z.enum(["JSS", "SS"]).optional(),
  isActive: z.preprocess(
    (value) => (value === "true" ? true : value === "false" ? false : value),
    z.boolean().optional(),
  ),
  suggestedTrack: z.string().trim().min(1).optional(),
});

export const catalogueListReqSchema = z.object({ query: catalogueListQuery });
export const catalogueIdReqSchema = z.object({ params: catalogueIdParams });
