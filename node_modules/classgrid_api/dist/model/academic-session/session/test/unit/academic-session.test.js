import { AcademicSessionService } from "../../academic-session.service.js";
jest.mock("../../academic-session.repo.js", () => ({
    academicSessionRepo: {},
}));
describe("Academic Session Model", () => {
    const repo = {
        createAcademicSession: jest.fn(),
        getAcademicSessions: jest.fn(),
        getAcademicSessionById: jest.fn(),
        getTerms: jest.fn(),
        updateAcademicSession: jest.fn(),
        activateAcademicSession: jest.fn(),
        deleteAcademicSession: jest.fn(),
        getCurrentAcademicSession: jest.fn(),
    };
    const schoolRepo = {
        createSchool: jest.fn(),
        getSchools: jest.fn(),
        getSchoolById: jest.fn(),
        updateSchool: jest.fn(),
        deleteSchool: jest.fn(),
    };
    beforeEach(() => {
        jest.clearAllMocks();
    });
    it("should create an academic session", async () => {
        const service = new AcademicSessionService(repo, schoolRepo);
        const data = {
            name: "  2026/2027  ",
            startDate: new Date("2026-09-01"),
            endDate: new Date("2027-07-31"),
            isCurrent: false,
        };
        const expectedSession = {
            id: "session-1",
            schoolId: "school-1",
            name: "2026/2027",
            startDate: data.startDate,
            endDate: data.endDate,
            isCurrent: false,
            createdAt: new Date("2026-08-01"),
            updatedAt: new Date("2026-08-01"),
        };
        repo.createAcademicSession.mockResolvedValue(expectedSession);
        schoolRepo.getSchoolById.mockResolvedValue({
            id: "school-1",
            name: "School 1",
            logoUrl: null,
            address: null,
            phone: null,
            email: null,
            workingDays: [],
            createdAt: new Date("2026-01-01"),
            updatedAt: new Date("2026-01-01"),
        });
        const result = await service.createAcademicSession("school-1", data);
        expect(result).toEqual(expectedSession);
        expect(repo.createAcademicSession).toHaveBeenCalledWith({
            ...data,
            name: data.name.trim(),
            schoolId: "school-1",
        });
    });
    it("should throw an error if start date is after end date", async () => {
        const service = new AcademicSessionService(repo, schoolRepo);
        const data = {
            name: "2026/2027",
            startDate: new Date("2027-09-01"),
            endDate: new Date("2026-07-31"),
            isCurrent: false,
        };
        schoolRepo.getSchoolById.mockResolvedValue({
            id: "school-1",
            name: "School 1",
            logoUrl: null,
            address: null,
            phone: null,
            email: null,
            workingDays: [],
            createdAt: new Date("2026-01-01"),
            updatedAt: new Date("2026-01-01"),
        });
        await expect(service.createAcademicSession("school-1", data)).rejects.toThrow("Invalid session dates");
    });
    it("should throw an error if term dates are outside session dates", async () => {
        const service = new AcademicSessionService(repo, schoolRepo);
        const sessionData = {
            name: "2026/2027",
            startDate: new Date("2026-09-01"),
            endDate: new Date("2027-07-31"),
            isCurrent: false,
        };
        const existingSession = {
            id: "session-1",
            schoolId: "school-1",
            name: "2026/2027",
            startDate: sessionData.startDate,
            endDate: sessionData.endDate,
            isCurrent: false,
            createdAt: new Date("2026-08-01"),
            updatedAt: new Date("2026-08-01"),
        };
        const terms = [
            {
                id: "term-1",
                sessionId: existingSession.id,
                name: "FIRST",
                startDate: new Date("2026-08-01"),
                endDate: new Date("2026-12-31"),
                midTermStartDate: null,
                midTermEndDate: null,
                examStartDate: null,
                examEndDate: null,
                isCurrent: false,
                createdAt: new Date("2026-08-01"),
                updatedAt: new Date("2026-08-01"),
            },
            {
                id: "term-2",
                sessionId: existingSession.id,
                name: "SECOND",
                startDate: new Date("2027-01-01"),
                endDate: new Date("2027-08-31"),
                midTermStartDate: null,
                midTermEndDate: null,
                examStartDate: null,
                examEndDate: null,
                isCurrent: false,
                createdAt: new Date("2026-08-01"),
                updatedAt: new Date("2026-08-01"),
            },
        ];
        repo.getAcademicSessionById.mockResolvedValue(existingSession);
        repo.getAcademicSessions.mockResolvedValue([existingSession]);
        repo.getTerms.mockResolvedValue(terms);
        await expect(service.updateAcademicSession("school-1", existingSession.id, sessionData)).rejects.toThrow("Session dates don't cover its terms");
    });
});
