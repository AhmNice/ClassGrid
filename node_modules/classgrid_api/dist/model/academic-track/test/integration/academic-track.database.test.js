import { randomUUID } from "node:crypto";
import { PrismaPg } from "@prisma/adapter-pg";
const testDatabaseUrl = process.env.TEST_DATABASE_URL;
const databaseDescribe = process.env.RUN_DATABASE_TESTS === "true" && testDatabaseUrl
    ? describe
    : describe.skip;
databaseDescribe("AcademicTrack database constraints", () => {
    let prisma;
    const schoolIds = [];
    beforeAll(async () => {
        if (!testDatabaseUrl)
            throw new Error("TEST_DATABASE_URL is required");
        const { PrismaClient } = await import("../../../../generated/prisma/client.js");
        prisma = new PrismaClient({
            adapter: new PrismaPg({ connectionString: testDatabaseUrl }),
        });
    });
    const db = () => {
        if (!prisma)
            throw new Error("Test database client is unavailable");
        return prisma;
    };
    afterAll(async () => {
        if (!prisma)
            return;
        if (!prisma)
            return;
        await prisma.classArm.deleteMany({
            where: { schoolId: { in: schoolIds } },
        });
        await prisma.subject.deleteMany({
            where: { schoolId: { in: schoolIds } },
        });
        await prisma.academicTrack.deleteMany({
            where: { schoolId: { in: schoolIds } },
        });
        await prisma.classLevel.deleteMany({
            where: { schoolId: { in: schoolIds } },
        });
        await prisma.school.deleteMany({ where: { id: { in: schoolIds } } });
        await prisma.$disconnect();
    });
    it("enforces school-local name uniqueness", async () => {
        const firstSchool = await db().school.create({
            data: { name: `Track test ${randomUUID()}` },
        });
        const secondSchool = await db().school.create({
            data: { name: `Track test ${randomUUID()}` },
        });
        schoolIds.push(firstSchool.id, secondSchool.id);
        await db().academicTrack.create({
            data: { schoolId: firstSchool.id, name: "Applied Science" },
        });
        await expect(db().academicTrack.create({
            data: { schoolId: firstSchool.id, name: "Applied Science" },
        })).rejects.toMatchObject({ code: "P2002" });
        await expect(db().academicTrack.create({
            data: { schoolId: firstSchool.id, name: " applied science " },
        })).rejects.toMatchObject({ code: "P2002" });
        await expect(db().academicTrack.create({
            data: { schoolId: secondSchool.id, name: "Applied Science" },
        })).resolves.toMatchObject({ schoolId: secondSchool.id });
    });
    it("rejects class-arm and subject links that cross school boundaries", async () => {
        const firstSchool = await db().school.create({
            data: { name: `Track test ${randomUUID()}` },
        });
        const secondSchool = await db().school.create({
            data: { name: `Track test ${randomUUID()}` },
        });
        schoolIds.push(firstSchool.id, secondSchool.id);
        const classLevel = await db().classLevel.create({
            data: {
                schoolId: firstSchool.id,
                name: "SS 1",
                stage: "SS",
                rank: 1,
            },
        });
        const foreignTrack = await db().academicTrack.create({
            data: { schoolId: secondSchool.id, name: "Science" },
        });
        const localTrack = await db().academicTrack.create({
            data: { schoolId: firstSchool.id, name: "Arts" },
        });
        const foreignSubject = await db().subject.create({
            data: {
                schoolId: secondSchool.id,
                name: "Literature",
                classStage: ["SS"],
            },
        });
        const localSubject = await db().subject.create({
            data: {
                schoolId: firstSchool.id,
                name: "Physics",
                classStage: ["SS"],
            },
        });
        const jssSubject = await db().subject.create({
            data: {
                schoolId: firstSchool.id,
                name: "Basic Science",
                classStage: ["JSS"],
            },
        });
        await expect(db().subject.update({
            where: { id: localSubject.id },
            data: { academicTrackId: localTrack.id },
        })).resolves.toMatchObject({ academicTrackId: localTrack.id });
        await expect(db().classArm.create({
            data: {
                schoolId: firstSchool.id,
                classLevelId: classLevel.id,
                academicTrackId: foreignTrack.id,
                name: "A",
            },
        })).rejects.toMatchObject({ code: "P2003" });
        await expect(db().subject.update({
            where: { id: foreignSubject.id },
            data: { academicTrackId: localTrack.id },
        })).rejects.toMatchObject({ code: "P2003" });
        await expect(db().subject.update({
            where: { id: jssSubject.id },
            data: { academicTrackId: localTrack.id },
        })).rejects.toMatchObject({ code: "P2004" });
    });
});
