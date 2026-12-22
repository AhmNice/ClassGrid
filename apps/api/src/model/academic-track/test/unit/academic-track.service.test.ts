jest.mock("@/utils/errorHandler.js", () => ({
  ApiError: class MockApiError extends Error {
    statusCode: number;

    constructor(statusCode: number, message: string) {
      super(message);
      this.statusCode = statusCode;
    }
  },
}));

import type {
  IAcademicTrack,
  IAcademicTrackRepo,
} from "../../academic-track.interface.js";
import { AcademicTrackService } from "../../academic-track.service.js";

describe("AcademicTrackService", () => {
  let repo: jest.Mocked<IAcademicTrackRepo>;
  let service: AcademicTrackService;

  const makeTrack = (
    overrides: Partial<IAcademicTrack> = {},
  ): IAcademicTrack => ({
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
    ...overrides,
  });

  beforeEach(() => {
    repo = {
      createAcademicTrack: jest.fn(),
      getAcademicTracks: jest.fn(),
      getAcademicTrackById: jest.fn(),
      findAcademicTrackByName: jest.fn(),
      updateAcademicTrack: jest.fn(),
      replaceTrackSubjects: jest.fn(),
    };
    service = new AcademicTrackService(repo);
  });

  it("creates a trimmed school-owned custom track", async () => {
    repo.findAcademicTrackByName.mockResolvedValue(null);
    repo.createAcademicTrack.mockResolvedValue(
      makeTrack({ name: "Humanities", isDefault: false }),
    );

    await service.createAcademicTrack("school-1", {
      name: " Humanities ",
      description: "  Language and history ",
    });

    expect(repo.findAcademicTrackByName).toHaveBeenCalledWith(
      "school-1",
      "Humanities",
    );
    expect(repo.createAcademicTrack).toHaveBeenCalledWith("school-1", {
      name: "Humanities",
      description: "Language and history",
    });
  });

  it("whitelists create fields so school ownership and defaults cannot be overridden", async () => {
    repo.findAcademicTrackByName.mockResolvedValue(null);
    repo.createAcademicTrack.mockResolvedValue(
      makeTrack({ name: "Custom", isDefault: false }),
    );

    await service.createAcademicTrack("school-1", {
      name: " Custom ",
      description: " Details ",
      schoolId: "school-2",
      isDefault: true,
    } as never);

    expect(repo.createAcademicTrack).toHaveBeenCalledWith("school-1", {
      name: "Custom",
      description: "Details",
    });
  });

  it("rejects duplicate names within a school", async () => {
    repo.findAcademicTrackByName.mockResolvedValue(makeTrack());

    await expect(
      service.createAcademicTrack("school-1", { name: "science" }),
    ).rejects.toMatchObject({ statusCode: 422 });
    expect(repo.createAcademicTrack).not.toHaveBeenCalled();
  });

  it("reports a database uniqueness race as a duplicate-name validation error", async () => {
    repo.findAcademicTrackByName.mockResolvedValue(null);
    repo.createAcademicTrack.mockRejectedValue({ code: "P2002" });

    await expect(
      service.createAcademicTrack("school-1", { name: "Science" }),
    ).rejects.toMatchObject({
      statusCode: 422,
      message: "Academic track name already exists",
    });
  });

  it("rejects renaming a track to another track's name", async () => {
    repo.getAcademicTrackById.mockResolvedValue(
      makeTrack({ id: "track-1", name: "Science" }),
    );
    repo.findAcademicTrackByName.mockResolvedValue(
      makeTrack({ id: "track-2", name: "Arts" }),
    );

    await expect(
      service.updateAcademicTrack("school-1", "track-1", { name: "Arts" }),
    ).rejects.toMatchObject({ statusCode: 422 });
    expect(repo.findAcademicTrackByName).toHaveBeenCalledWith(
      "school-1",
      "Arts",
      "track-1",
    );
    expect(repo.updateAcademicTrack).not.toHaveBeenCalled();
  });

  it("updates activation without removing linked records", async () => {
    repo.getAcademicTrackById.mockResolvedValue(
      makeTrack({ isDefault: false, subjectIds: ["subject-1"] }),
    );
    repo.updateAcademicTrack.mockResolvedValue(
      makeTrack({
        isDefault: false,
        isActive: false,
        subjectIds: ["subject-1"],
      }),
    );

    const updated = await service.updateAcademicTrack("school-1", "track-1", {
      isActive: false,
    });

    expect(updated?.isActive).toBe(false);
    expect(updated?.subjectIds).toEqual(["subject-1"]);
    expect(repo.updateAcademicTrack).toHaveBeenCalledWith(
      "school-1",
      "track-1",
      {
        isActive: false,
      },
    );
  });

  it("allows renaming defaults without changing their linked records", async () => {
    repo.getAcademicTrackById.mockResolvedValue(
      makeTrack({ subjectIds: ["subject-1"], classArmIds: ["arm-1"] }),
    );
    repo.findAcademicTrackByName.mockResolvedValue(null);
    repo.updateAcademicTrack.mockResolvedValue(
      makeTrack({
        name: "STEM",
        subjectIds: ["subject-1"],
        classArmIds: ["arm-1"],
      }),
    );

    const updated = await service.updateAcademicTrack("school-1", "track-1", {
      name: " STEM ",
    });

    expect(updated?.name).toBe("STEM");
    expect(updated?.subjectIds).toEqual(["subject-1"]);
    expect(updated?.classArmIds).toEqual(["arm-1"]);
    expect(repo.updateAcademicTrack).toHaveBeenCalledWith(
      "school-1",
      "track-1",
      {
        name: "STEM",
      },
    );
  });

  it("whitelists update fields so school ownership and default status cannot be changed", async () => {
    repo.getAcademicTrackById.mockResolvedValue(
      makeTrack({ isDefault: false }),
    );
    repo.updateAcademicTrack.mockResolvedValue(makeTrack({ isDefault: false }));

    await service.updateAcademicTrack("school-1", "track-1", {
      description: " Updated ",
      isActive: false,
      schoolId: "school-2",
      isDefault: true,
    } as never);

    expect(repo.updateAcademicTrack).toHaveBeenCalledWith(
      "school-1",
      "track-1",
      {
        description: "Updated",
        isActive: false,
      },
    );
  });

  it("rejects subject assignment when any subject belongs to another school", async () => {
    repo.replaceTrackSubjects.mockResolvedValue("invalidSubject");

    await expect(
      service.replaceTrackSubjects("school-1", "track-1", ["foreign-subject"]),
    ).rejects.toMatchObject({ statusCode: 422 });
    expect(repo.getAcademicTrackById).not.toHaveBeenCalled();
  });

  it("scopes track reads and updates to the authenticated school", async () => {
    repo.getAcademicTrackById.mockResolvedValue(null);

    expect(
      await service.getAcademicTrackById("school-1", "foreign-track"),
    ).toBeNull();
    expect(repo.getAcademicTrackById).toHaveBeenCalledWith(
      "school-1",
      "foreign-track",
    );
  });
});
