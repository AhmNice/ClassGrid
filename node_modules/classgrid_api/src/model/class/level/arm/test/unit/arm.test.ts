import type { IClassLevelRepo } from "../../../class.repo.js";
import type { IClassLevel } from "../../../class.interface.js";
import type { IClassArm, IClassArmCreate } from "../../arm.interface.js";
import type { IClassArmRepo } from "../../arm.repo.js";
import { ClassArmService } from "../../arm.service.js";
import type { IAcademicTrackRepo } from "../../../../../academic-track/academic-track.interface.js";

jest.mock("../../../class.repo.js", () => ({ classLevelRepo: {} }));
jest.mock("../../arm.repo.js", () => ({ classArmRepo: {} }));
jest.mock("@/utils/errorHandler.js", () => ({
  ApiError: class MockApiError extends Error {
    statusCode: number;

    constructor(statusCode: number, message: string) {
      super(message);
      this.statusCode = statusCode;
    }
  },
}));
jest.mock("../../../../../academic-track/academic-track.repo.js", () => ({
  academicTrackRepo: {},
}));

type ArmPage = Awaited<ReturnType<IClassArmRepo["getClassArms"]>>;

describe("ClassArmService.createClassArm", () => {
  let repo: jest.Mocked<IClassArmRepo>;
  let classLevelRepo: jest.Mocked<IClassLevelRepo>;
  let academicTrackRepo: jest.Mocked<IAcademicTrackRepo>;
  let service: ClassArmService;

  const makeLevel = (o: Partial<IClassLevel> = {}): IClassLevel => ({
    id: "level-1",
    schoolId: "school-1",
    name: "JSS 1",
    rank: 1,
    stage: "JSS",
    isActive: true,
    createdAt: new Date("2026-01-01"),
    updatedAt: new Date("2026-01-01"),
    ...o,
  });

  const makeArm = (o: Partial<IClassArm> = {}): IClassArm => ({
    id: "arm-1",
    schoolId: "school-1",
    classLevelId: "level-1",
    academicTrackId: null,
    name: "A",
    isActive: true,
    createdAt: new Date("2026-01-01"),
    updatedAt: new Date("2026-01-01"),
    ...o,
  });

  // Match the IPaginatedResult field names.
  const page = (items: IClassArm[]): ArmPage =>
    ({ items, total: items.length, page: 1, limit: 100 }) as ArmPage;

  beforeEach(() => {
    repo = {
      createClassArm: jest.fn(),
      getClassArms: jest.fn(),
      getClassArmById: jest.fn(),
      updateClassArm: jest.fn(),
      getAllClassArms: jest.fn(),
      deleteClassArm: jest.fn(),
    };
    classLevelRepo = {
      createClassLevel: jest.fn(),
      getClassLevels: jest.fn(),
      getClassLevelById: jest.fn(),
      updateClassLevel: jest.fn(),
      deleteClassLevel: jest.fn(),
      findByIds: jest.fn(),
    };
    academicTrackRepo = {
      createAcademicTrack: jest.fn(),
      getAcademicTracks: jest.fn(),
      getAcademicTrackById: jest.fn(),
      findAcademicTrackByName: jest.fn(),
      updateAcademicTrack: jest.fn(),
      replaceTrackSubjects: jest.fn(),
    };
    service = new ClassArmService(repo, classLevelRepo, academicTrackRepo);
  });

  it("creates a JSS class arm without a track", async () => {
    const data: IClassArmCreate = { classLevelId: "level-1", name: " A " };
    const created = makeArm({ name: "A" });

    classLevelRepo.getClassLevelById.mockResolvedValue(makeLevel());
    repo.getClassArms.mockResolvedValue(page([]));
    repo.createClassArm.mockResolvedValue(created);

    const result = await service.createClassArm(data, "school-1");

    expect(result).toEqual(created);
    expect(repo.createClassArm).toHaveBeenCalledWith(
      { ...data, name: "A" },
      "school-1",
    );
  });

  it("rejects a duplicate arm name in the same class level", async () => {
    classLevelRepo.getClassLevelById.mockResolvedValue(makeLevel());
    repo.getClassArms.mockResolvedValue(page([makeArm({ name: "A" })]));

    await expect(
      service.createClassArm(
        { classLevelId: "level-1", name: " a " },
        "school-1",
      ),
    ).rejects.toMatchObject({ statusCode: 422 });
    expect(repo.createClassArm).not.toHaveBeenCalled();
  });

  it("throws 404 when the class level does not exist", async () => {
    classLevelRepo.getClassLevelById.mockResolvedValue(null);

    await expect(
      service.createClassArm({ classLevelId: "nope", name: "A" }, "school-1"),
    ).rejects.toMatchObject({ statusCode: 404 });
    expect(repo.createClassArm).not.toHaveBeenCalled();
  });

  it("rejects access to another school's class level", async () => {
    classLevelRepo.getClassLevelById.mockResolvedValue(
      makeLevel({ schoolId: "school-2" }),
    );

    await expect(
      service.createClassArm(
        { classLevelId: "level-1", name: "A" },
        "school-1",
      ),
    ).rejects.toMatchObject({ statusCode: 404 });
    expect(repo.createClassArm).not.toHaveBeenCalled();
  });

  it("only assigns a same-school track to senior secondary arms", async () => {
    const data: IClassArmCreate = {
      classLevelId: "level-1",
      name: "Science",
      academicTrackId: "track-1",
    };
    classLevelRepo.getClassLevelById.mockResolvedValue(
      makeLevel({ stage: "SS" }),
    );
    academicTrackRepo.getAcademicTrackById.mockResolvedValue({
      id: "track-1",
      schoolId: "school-1",
      name: "Science",
      description: null,
      isActive: true,
      isDefault: true,
      createdAt: new Date("2026-01-01"),
      updatedAt: new Date("2026-01-01"),
      subjectIds: [],
      classArmIds: [],
    });
    repo.getClassArms.mockResolvedValue(page([]));
    repo.createClassArm.mockResolvedValue(
      makeArm({ academicTrackId: "track-1" }),
    );

    await service.createClassArm(data, "school-1");

    expect(academicTrackRepo.getAcademicTrackById).toHaveBeenCalledWith(
      "school-1",
      "track-1",
    );
    expect(repo.createClassArm).toHaveBeenCalled();
  });

  it("requires a track for SS class arms", async () => {
    classLevelRepo.getClassLevelById.mockResolvedValue(
      makeLevel({ stage: "SS" }),
    );

    await expect(
      service.createClassArm(
        { classLevelId: "level-1", name: "A" },
        "school-1",
      ),
    ).rejects.toMatchObject({ statusCode: 422 });
    expect(repo.createClassArm).not.toHaveBeenCalled();
  });

  it("rejects a track from another school", async () => {
    classLevelRepo.getClassLevelById.mockResolvedValue(
      makeLevel({ stage: "SS" }),
    );
    academicTrackRepo.getAcademicTrackById.mockResolvedValue(null);

    await expect(
      service.createClassArm(
        {
          classLevelId: "level-1",
          name: "Science",
          academicTrackId: "foreign-track",
        },
        "school-1",
      ),
    ).rejects.toMatchObject({ statusCode: 404 });
    expect(repo.createClassArm).not.toHaveBeenCalled();
  });

  it("rejects an inactive track for a new SS arm", async () => {
    classLevelRepo.getClassLevelById.mockResolvedValue(
      makeLevel({ stage: "SS" }),
    );
    academicTrackRepo.getAcademicTrackById.mockResolvedValue({
      id: "track-1",
      schoolId: "school-1",
      name: "Science",
      description: null,
      isActive: false,
      isDefault: true,
      createdAt: new Date("2026-01-01"),
      updatedAt: new Date("2026-01-01"),
      subjectIds: [],
      classArmIds: [],
    });

    await expect(
      service.createClassArm(
        {
          classLevelId: "level-1",
          name: "A",
          academicTrackId: "track-1",
        },
        "school-1",
      ),
    ).rejects.toMatchObject({ statusCode: 422 });
    expect(repo.createClassArm).not.toHaveBeenCalled();
  });

  it("rejects track assignments to JSS arms", async () => {
    classLevelRepo.getClassLevelById.mockResolvedValue(
      makeLevel({ stage: "JSS" }),
    );

    await expect(
      service.createClassArm(
        {
          classLevelId: "level-1",
          name: "A",
          academicTrackId: "track-1",
        },
        "school-1",
      ),
    ).rejects.toMatchObject({ statusCode: 422 });
    expect(academicTrackRepo.getAcademicTrackById).not.toHaveBeenCalled();
  });

  it("updates an SS arm while preserving its existing track", async () => {
    const assignedArm = makeArm({ academicTrackId: "track-1" });
    repo.getClassArmById.mockResolvedValue(assignedArm);
    repo.updateClassArm.mockResolvedValue({
      ...assignedArm,
      name: "B",
    });
    classLevelRepo.getClassLevelById.mockResolvedValue(
      makeLevel({ stage: "SS" }),
    );
    repo.getClassArms.mockResolvedValue(page([assignedArm]));

    const result = await service.updateClassArm(
      "level-1",
      "arm-1",
      { name: "B" },
      "school-1",
    );

    expect(result?.name).toBe("B");
    expect(repo.updateClassArm).toHaveBeenCalledWith(
      "level-1",
      "arm-1",
      { name: "B" },
      "school-1",
    );
    expect(academicTrackRepo.getAcademicTrackById).not.toHaveBeenCalled();
  });

  it("does not allow an SS arm to lose its required track", async () => {
    repo.getClassArmById.mockResolvedValue(
      makeArm({ academicTrackId: "track-1" }),
    );
    classLevelRepo.getClassLevelById.mockResolvedValue(
      makeLevel({ stage: "SS" }),
    );

    await expect(
      service.updateClassArm(
        "level-1",
        "arm-1",
        { academicTrackId: null },
        "school-1",
      ),
    ).rejects.toMatchObject({ statusCode: 422 });
    expect(repo.updateClassArm).not.toHaveBeenCalled();
  });
});
