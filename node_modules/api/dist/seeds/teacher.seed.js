import { prisma } from "../lib/prisma.js";
import { fileURLToPath } from "node:url";
const TEACHERS = [
    {
        title: "Mr.",
        firstName: "Adewale",
        lastName: "Adebayo",
        email: "adewale.adebayo@example.com",
        phone: "+2348000000001",
        staffCode: "T001",
        maxPeriodsPerDay: 6,
        maxPeriodsPerWeek: 28,
        maxConsecutivePeriods: 3,
    },
    {
        title: "Mrs.",
        firstName: "Chioma",
        lastName: "Okafor",
        email: "chioma.okafor@example.com",
        phone: "+2348000000002",
        staffCode: "T002",
        maxPeriodsPerDay: 6,
        maxPeriodsPerWeek: 28,
        maxConsecutivePeriods: 3,
    },
    {
        title: "Mr.",
        firstName: "Ibrahim",
        lastName: "Musa",
        email: "ibrahim.musa@example.com",
        phone: "+2348000000003",
        staffCode: "T003",
        maxPeriodsPerDay: 6,
        maxPeriodsPerWeek: 28,
        maxConsecutivePeriods: 3,
    },
    {
        title: "Mrs.",
        firstName: "Ngozi",
        lastName: "Eze",
        email: "ngozi.eze@example.com",
        phone: "+2348000000004",
        staffCode: "T004",
        maxPeriodsPerDay: 6,
        maxPeriodsPerWeek: 28,
        maxConsecutivePeriods: 3,
    },
    {
        title: "Dr.",
        firstName: "Samuel",
        lastName: "Adeyemi",
        email: "samuel.adeyemi@example.com",
        phone: "+2348000000005",
        staffCode: "T005",
        maxPeriodsPerDay: 5,
        maxPeriodsPerWeek: 24,
        maxConsecutivePeriods: 2,
    },
    {
        title: "Mrs.",
        firstName: "Fatima",
        lastName: "Abdullahi",
        email: "fatima.abdullahi@example.com",
        phone: "+2348000000006",
        staffCode: "T006",
        maxPeriodsPerDay: 6,
        maxPeriodsPerWeek: 28,
        maxConsecutivePeriods: 3,
    },
    {
        title: "Mr.",
        firstName: "Emeka",
        lastName: "Nwosu",
        email: "emeka.nwosu@example.com",
        phone: "+2348000000007",
        staffCode: "T007",
        maxPeriodsPerDay: 6,
        maxPeriodsPerWeek: 28,
        maxConsecutivePeriods: 3,
    },
    {
        title: "Mrs.",
        firstName: "Grace",
        lastName: "Okoro",
        email: "grace.okoro@example.com",
        phone: "+2348000000008",
        staffCode: "T008",
        maxPeriodsPerDay: 5,
        maxPeriodsPerWeek: 24,
        maxConsecutivePeriods: 2,
    },
    {
        title: "Mr.",
        firstName: "Tunde",
        lastName: "Balogun",
        email: "tunde.balogun@example.com",
        phone: "+2348000000009",
        staffCode: "T009",
        maxPeriodsPerDay: 6,
        maxPeriodsPerWeek: 28,
        maxConsecutivePeriods: 3,
    },
    {
        title: "Mrs.",
        firstName: "Amina",
        lastName: "Yusuf",
        email: "amina.yusuf@example.com",
        phone: "+2348000000010",
        staffCode: "T010",
        maxPeriodsPerDay: 5,
        maxPeriodsPerWeek: 24,
        maxConsecutivePeriods: 2,
    },
    {
        title: "Mr.",
        firstName: "Chinedu",
        lastName: "Obi",
        email: "chinedu.obi@example.com",
        phone: "+2348000000011",
        staffCode: "T011",
        maxPeriodsPerDay: 6,
        maxPeriodsPerWeek: 28,
        maxConsecutivePeriods: 3,
    },
    {
        title: "Mrs.",
        firstName: "Bisi",
        lastName: "Adekunle",
        email: "bisi.adekunle@example.com",
        phone: "+2348000000012",
        staffCode: "T012",
        maxPeriodsPerDay: 5,
        maxPeriodsPerWeek: 24,
        maxConsecutivePeriods: 2,
    },
    {
        title: "Mr.",
        firstName: "Musa",
        lastName: "Garba",
        email: "musa.garba@example.com",
        phone: "+2348000000013",
        staffCode: "T013",
        maxPeriodsPerDay: 6,
        maxPeriodsPerWeek: 28,
        maxConsecutivePeriods: 3,
    },
    {
        title: "Dr.",
        firstName: "Adaeze",
        lastName: "Umeh",
        email: "adaeze.umeh@example.com",
        phone: "+2348000000014",
        staffCode: "T014",
        maxPeriodsPerDay: 5,
        maxPeriodsPerWeek: 24,
        maxConsecutivePeriods: 2,
    },
    {
        title: "Mr.",
        firstName: "Yusuf",
        lastName: "Mohammed",
        email: "yusuf.mohammed@example.com",
        phone: "+2348000000015",
        staffCode: "T015",
        maxPeriodsPerDay: 6,
        maxPeriodsPerWeek: 28,
        maxConsecutivePeriods: 3,
    },
    {
        title: "Mrs.",
        firstName: "Kemi",
        lastName: "Ojo",
        email: "kemi.ojo@example.com",
        phone: "+2348000000016",
        staffCode: "T016",
        maxPeriodsPerDay: 5,
        maxPeriodsPerWeek: 24,
        maxConsecutivePeriods: 2,
    },
];
export async function seedTeachers() {
    const schools = await prisma.school.findMany({
        select: { id: true, name: true },
    });
    if (schools.length === 0) {
        console.log("No schools found. Create a school before seeding teachers.");
        return;
    }
    for (const school of schools) {
        const existing = await prisma.teacher.findMany({
            where: { schoolId: school.id },
            select: { staffCode: true },
        });
        const existingStaffCodes = new Set(existing
            .map((teacher) => teacher.staffCode)
            .filter((staffCode) => staffCode !== null));
        const teachers = TEACHERS.filter((teacher) => !existingStaffCodes.has(teacher.staffCode ?? "")).map((teacher) => ({
            ...teacher,
            schoolId: school.id,
        }));
        if (teachers.length === 0) {
            console.log(`Teachers already seeded for "${school.name}".`);
            continue;
        }
        await prisma.teacher.createMany({ data: teachers });
        console.log(`Created ${teachers.length} teacher(s) for "${school.name}".`);
    }
}
if (process.argv[1] === fileURLToPath(import.meta.url)) {
    seedTeachers()
        .catch((error) => {
        console.error("Failed to seed teachers:", error);
        process.exitCode = 1;
    })
        .finally(async () => {
        await prisma.$disconnect();
    });
}
