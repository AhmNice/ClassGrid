import type { IClassLevelRepo } from "@/model/class/level/class.repo.js";
import type { ISubjectRepo } from "@/model/subject/subject.repo.js";
import type { IClassLevelSubjectRepo } from "../../subject.assignment.repo.js";
import { SubjectAssignmentService } from "../../subject.assignment.service.js";

jest.mock("@/utils/errorHandler.js", () => ({
  ApiError: class ApiError extends Error {
    statusCode: number;

    constructor(statusCode: number, message: string) {
      super(message);
      this.statusCode = statusCode;
    }
  },
}));

describe("SubjectAssignmentService stage validation", () => {
  let repo: jest.Mocked<IClassLevelSubjectRepo>;
  let subjectRepo: jest.Mocked<ISubjectRepo>;
  let classLevelRepo: jest.Mocked<IClassLevelRepo>;
  let service: SubjectAssignmentService;

  beforeEach(() => {
    repo = {
      createClassLevelSubject: jest.fn(),
      getAllClassLevelSubjects: jest.fn(),
      getClassLevelSubjectsByClassLevelId: jest.fn(),
      getClassLevelSubjectsBySubjectId: jest.fn(),
      getClassLevelSubjectById: jest.fn(),
      updateClassLevelSubject: jest.fn(),
      deleteClassLevelSubject: jest.fn(),
      removeAllocations: jest.fn(),
      transaction: jest.fn(),
    };
    subjectRepo = {
      getSubjectById: jest.fn(),
      findByIds: jest.fn(),
    } as unknown as jest.Mocked<ISubjectRepo>;
    classLevelRepo = {
      getClassLevelById: jest.fn(),
      findByIds: jest.fn(),
    } as unknown as jest.Mocked<IClassLevelRepo>;
    service = new SubjectAssignmentService(repo, subjectRepo, classLevelRepo);
  });

  it("rejects direct class-level assignment across stages", async () => {
    subjectRepo.getSubjectById.mockResolvedValue({
      id: "subject-1",
      classStage: ["SS"],
    } as Awaited<ReturnType<ISubjectRepo["getSubjectById"]>>);
    classLevelRepo.getClassLevelById.mockResolvedValue({
      id: "level-1",
      stage: "JSS",
    } as Awaited<ReturnType<IClassLevelRepo["getClassLevelById"]>>);

    await expect(
      service.assignSubjectToClassLevel({
        schoolId: "school-1",
        classLevelId: "level-1",
        subjectId: "subject-1",
      }),
    ).rejects.toMatchObject({ statusCode: 422 });
    expect(subjectRepo.getSubjectById).toHaveBeenCalledWith(
      "subject-1",
      "school-1",
    );
    expect(classLevelRepo.getClassLevelById).toHaveBeenCalledWith(
      "level-1",
      "school-1",
    );
    expect(repo.createClassLevelSubject).not.toHaveBeenCalled();
  });

  it("rejects bulk additions across stages but still permits removals", async () => {
    classLevelRepo.findByIds.mockResolvedValue([
      { id: "level-1", stage: "JSS" },
    ] as never);
    subjectRepo.findByIds.mockResolvedValue([
      { id: "subject-1", classStage: ["SS"] },
    ] as never);

    await expect(
      service.updateSubjectAssignments({
        schoolId: "school-1",
        additions: [{ classLevelId: "level-1", subjectId: "subject-1" }],
        removals: [],
      }),
    ).rejects.toMatchObject({ statusCode: 422 });
    expect(repo.transaction).not.toHaveBeenCalled();

    repo.transaction.mockImplementation(async (fn) => fn(repo));
    await expect(
      service.updateSubjectAssignments({
        schoolId: "school-1",
        additions: [],
        removals: [{ classLevelId: "level-1", subjectId: "subject-1" }],
      }),
    ).resolves.toBeUndefined();
    expect(repo.removeAllocations).toHaveBeenCalledWith("school-1", [
      { classLevelId: "level-1", subjectId: "subject-1" },
    ]);
  });

  it("rejects related entities that do not belong to the authenticated school", async () => {
    subjectRepo.getSubjectById.mockResolvedValue(null);
    classLevelRepo.getClassLevelById.mockResolvedValue({
      id: "level-1",
      stage: "SS",
    } as Awaited<ReturnType<IClassLevelRepo["getClassLevelById"]>>);

    await expect(
      service.assignSubjectToClassLevel({
        schoolId: "school-1",
        classLevelId: "level-1",
        subjectId: "foreign-subject",
      }),
    ).rejects.toMatchObject({ statusCode: 404 });
    expect(subjectRepo.getSubjectById).toHaveBeenCalledWith(
      "foreign-subject",
      "school-1",
    );
    expect(repo.createClassLevelSubject).not.toHaveBeenCalled();
  });
});
