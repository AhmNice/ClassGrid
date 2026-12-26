jest.mock("@/lib/prisma.js", () => ({
    prisma: {
        school: {
            create: jest.fn(),
        },
    },
}));
jest.mock("@/generated/prisma/client.js", () => ({
    Prisma: {
        PrismaClientKnownRequestError: class MockKnownRequestError extends Error {
        },
    },
}));
import { prisma } from "../../../../lib/prisma.js";
import { schoolRepo } from "../../school.repo.js";
describe("SchoolRepository.createSchool", () => {
    it("creates the default academic tracks with the school atomically", async () => {
        const create = prisma.school.create;
        create.mockResolvedValue({ id: "school-1", name: "Test School" });
        await schoolRepo.createSchool({ name: "Test School" });
        expect(create).toHaveBeenCalledWith(expect.objectContaining({
            data: expect.objectContaining({
                academicTracks: {
                    create: [
                        {
                            name: "Science",
                            isActive: true,
                            isDefault: true,
                            catalogueKey: "science",
                        },
                        {
                            name: "Arts",
                            isActive: true,
                            isDefault: true,
                            catalogueKey: "arts",
                        },
                        {
                            name: "Commercial",
                            isActive: true,
                            isDefault: true,
                            catalogueKey: "commercial",
                        },
                    ],
                },
            }),
        }));
    });
});
