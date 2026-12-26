import { prisma } from "../../lib/prisma.js";
export const timetableConfigRepo = {
    findOrCreateForSchool(schoolId) {
        return prisma.timetableConfig.upsert({
            where: { schoolId },
            create: { schoolId },
            update: {},
        });
    },
    updateForSchool(schoolId, data) {
        return prisma.timetableConfig.upsert({
            where: { schoolId },
            create: { schoolId, ...data },
            update: data,
        });
    },
};
