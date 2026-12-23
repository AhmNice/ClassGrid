import { prisma } from "@/lib/prisma.js";

export const timetableConfigRepo = {
  findOrCreateForSchool(schoolId: string) {
    return prisma.timetableConfig.upsert({
      where: { schoolId },
      create: { schoolId },
      update: {},
    });
  },

  updateForSchool(
    schoolId: string,
    data: {
      defaultPeriodsPerWeek: number;
      defaultMaxPeriodsPerDay: number;
      defaultMaxConsecutiveBlocks: number;
      defaultMaxTeacherPeriodsPerWeek: number;
      morningStartTime: string;
      afternoonStartTime: string;
    },
  ) {
    return prisma.timetableConfig.upsert({
      where: { schoolId },
      create: { schoolId, ...data },
      update: data,
    });
  },
};
