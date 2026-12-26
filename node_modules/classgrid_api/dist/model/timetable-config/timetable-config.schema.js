import { z } from "zod";
const configFields = {
    defaultPeriodsPerWeek: z.coerce.number().int().min(1).max(40),
    defaultMaxPeriodsPerDay: z.coerce.number().int().min(1).max(24),
    defaultMaxConsecutiveBlocks: z.coerce.number().int().min(1).max(24),
    defaultMaxTeacherPeriodsPerWeek: z.coerce.number().int().min(1).max(168),
    morningStartTime: z.string().regex(/^([01]\\d|2[0-3]):[0-5]\\d$/),
    afternoonStartTime: z.string().regex(/^([01]\\d|2[0-3]):[0-5]\\d$/),
};
export const updateTimetableConfigReqSchema = z.object({
    body: z.object(configFields).strict(),
});
