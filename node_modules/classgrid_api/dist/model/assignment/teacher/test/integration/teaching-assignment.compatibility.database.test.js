import { randomUUID } from "node:crypto";
import { PrismaPg } from "@prisma/adapter-pg";
import { TeachingAssignmentRepo } from "../../teachingAssignment.repo.js";
import { TeachingAssignmentService } from "../../teaching.assignment.service.js";
jest.mock("@/lib/prisma.js", () => ({ prisma: {} }));
jest.mock("@/utils/errorHandler.js", () => ({
    ApiError: class ApiError extends Error {
        statusCode;
        constructor(statusCode, message) {
            super(message);
            this.statusCode = statusCode;
        }
    },
}));
const testDatabaseUrl = process.env.TEST_DATABASE_URL;
const databaseDescribe = process.env.RUN_DATABASE_TESTS === "true" && testDatabaseUrl
    ? describe
    : describe.skip;
databaseDescribe("track-aware teaching assignments", () => {
    let prisma;
    const schoolIds = [];
    beforeAll(async () => {
        if (!testDatabaseUrl)
            throw new Error("TEST_DATABASE_URL is required");
        const { PrismaClient } = await import("../../../../../generated/prisma/client.js");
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
        await prisma.teachingAssignment.deleteMany({
            where: { session: { schoolId: { in: schoolIds } } },
        });
        await prisma.teacherSubject.deleteMany({
            where: { schoolId: { in: schoolIds } },
        });
        await prisma.classLevelSubject.deleteMany({
            where: { schoolId: { in: schoolIds } },
        });
        await prisma.classArm.deleteMany({
            where: { schoolId: { in: schoolIds } },
        });
        await prisma.subject.deleteMany({
            where: { schoolId: { in: schoolIds } },
        });
        await prisma.teacher.deleteMany({
            where: { schoolId: { in: schoolIds } },
        });
        await prisma.academicSession.deleteMany({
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
    it("enforces the SS matrix, permits JSS subjects, rejects cross-school requests, and preserves invalid history", async () => {
        const localSchool = await db().school.create({
            data: { name: `Assignment test ${randomUUID()}` },
        });
        const foreignSchool = await db().school.create({
            data: { name: `Foreign assignment test ${randomUUID()}` },
        });
        schoolIds.push(localSchool.id, foreignSchool.id);
        const trackNames = ["Science", "Arts", "Commercial"];
        const tracks = await Promise.all(trackNames.map((name) => db().academicTrack.create({
            data: { schoolId: localSchool.id, name },
        })));
        const trackId = Object.fromEntries(tracks.map((track) => [track.name.toLowerCase(), track.id]));
        const session = await db().academicSession.create({
            data: { schoolId: localSchool.id, name: "2026/2027" },
        });
        const ssLevel = await db().classLevel.create({
            data: {
                schoolId: localSchool.id,
                name: "SS 1",
                stage: "SS",
                rank: 4,
            },
        });
        const jssLevel = await db().classLevel.create({
            data: {
                schoolId: localSchool.id,
                name: "JSS 1",
                stage: "JSS",
                rank: 1,
            },
        });
        const teacher = await db().teacher.create({
            data: {
                schoolId: localSchool.id,
                firstName: "Track",
                lastName: "Teacher",
            },
        });
        const arms = await Promise.all([
            ...tracks.map((track) => db().classArm.create({
                data: {
                    schoolId: localSchool.id,
                    classLevelId: ssLevel.id,
                    academicTrackId: track.id,
                    name: track.name,
                },
            })),
            db().classArm.create({
                data: {
                    schoolId: localSchool.id,
                    classLevelId: ssLevel.id,
                    academicTrackId: null,
                    name: "Untracked",
                },
            }),
        ]);
        const jssArm = await db().classArm.create({
            data: {
                schoolId: localSchool.id,
                classLevelId: jssLevel.id,
                academicTrackId: trackId.science,
                name: "JSS Science-named arm",
            },
        });
        const generalSubject = await db().subject.create({
            data: {
                schoolId: localSchool.id,
                name: "General Studies",
                classStage: ["SS"],
            },
        });
        const trackSubjects = await Promise.all(tracks.map((track) => db().subject.create({
            data: {
                schoolId: localSchool.id,
                name: `${track.name} Subject`,
                classStage: ["SS"],
                academicTrackId: track.id,
            },
        })));
        const jssSubject = await db().subject.create({
            data: {
                schoolId: localSchool.id,
                name: "Basic JSS Subject",
                classStage: ["JSS"],
            },
        });
        const ssSubjects = [generalSubject, ...trackSubjects];
        await Promise.all([
            ...ssSubjects.map((subject) => db().classLevelSubject.create({
                data: {
                    schoolId: localSchool.id,
                    classLevelId: ssLevel.id,
                    subjectId: subject.id,
                },
            })),
            db().classLevelSubject.create({
                data: {
                    schoolId: localSchool.id,
                    classLevelId: jssLevel.id,
                    subjectId: jssSubject.id,
                },
            }),
            ...[...ssSubjects, jssSubject].map((subject) => db().teacherSubject.create({
                data: {
                    schoolId: localSchool.id,
                    teacherId: teacher.id,
                    subjectId: subject.id,
                },
            })),
        ]);
        const assignmentRepo = new TeachingAssignmentRepo(db());
        const assignmentService = new TeachingAssignmentService(assignmentRepo);
        const armByTrack = new Map(tracks.map((track, index) => [track.id, arms[index]]));
        for (const arm of arms) {
            const armTrackId = arm.academicTrackId;
            for (const subject of ssSubjects) {
                const subjectTrackId = subject.academicTrackId;
                const expected = subjectTrackId === null || subjectTrackId === armTrackId;
                await expect(assignmentRepo.isValidCreateTarget({
                    sessionId: session.id,
                    teacherId: teacher.id,
                    subjectId: subject.id,
                    classArmId: arm.id,
                    periodsPerWeek: 5,
                }, localSchool.id)).resolves.toBe(expected);
            }
        }
        expect(armByTrack.size).toBe(3);
        await expect(assignmentRepo.isValidCreateTarget({
            sessionId: session.id,
            teacherId: teacher.id,
            subjectId: jssSubject.id,
            classArmId: jssArm.id,
            periodsPerWeek: 5,
        }, localSchool.id)).resolves.toBe(true);
        await expect(assignmentRepo.isValidCreateTarget({
            sessionId: session.id,
            teacherId: teacher.id,
            subjectId: generalSubject.id,
            classArmId: jssArm.id,
            periodsPerWeek: 5,
        }, localSchool.id)).resolves.toBe(false);
        await expect(assignmentService.createTeachingAssignment({
            sessionId: session.id,
            teacherId: teacher.id,
            subjectId: trackSubjects[1].id,
            classArmId: arms[0].id,
            periodsPerWeek: 5,
        }, localSchool.id)).rejects.toMatchObject({ statusCode: 422 });
        const foreignSubject = await db().subject.create({
            data: {
                schoolId: foreignSchool.id,
                name: "Foreign Subject",
                classStage: ["SS"],
            },
        });
        await db().classLevelSubject.create({
            data: {
                schoolId: localSchool.id,
                classLevelId: ssLevel.id,
                subjectId: foreignSubject.id,
            },
        });
        await db().teacherSubject.create({
            data: {
                schoolId: localSchool.id,
                teacherId: teacher.id,
                subjectId: foreignSubject.id,
            },
        });
        await expect(assignmentService.createTeachingAssignment({
            sessionId: session.id,
            teacherId: teacher.id,
            subjectId: foreignSubject.id,
            classArmId: arms[0].id,
            periodsPerWeek: 5,
        }, localSchool.id)).rejects.toMatchObject({ statusCode: 422 });
        const incompatibleHistorical = await assignmentRepo.create({
            sessionId: session.id,
            teacherId: teacher.id,
            subjectId: trackSubjects[1].id,
            classArmId: arms[0].id,
            periodsPerWeek: 5,
        });
        const classAssignment = await assignmentService.getClassTeachingAssignments(localSchool.id, session.id, ssLevel.id, arms[0].id);
        const historicalSubject = classAssignment.subjects.find((subject) => subject.id === trackSubjects[1].id);
        expect(historicalSubject).toMatchObject({
            isCompatible: false,
            compatibilityIssue: "Subject belongs to a different academic track",
        });
        expect(historicalSubject?.assignments).toHaveLength(1);
        await expect(assignmentService.unassignTeachingAssignment(incompatibleHistorical.id, localSchool.id)).resolves.toMatchObject({ isActive: false });
    });
});
