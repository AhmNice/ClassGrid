import { ApiError } from "@/utils/errorHandler.js";
import {
  IAcademicTrack,
  IAcademicTrackCreate,
  IAcademicTrackRepo,
  IAcademicTrackUpdate,
} from "./academic-track.interface.js";

const isUniqueConstraintError = (error: unknown): boolean =>
  typeof error === "object" &&
  error !== null &&
  "code" in error &&
  error.code === "P2002";

export class AcademicTrackService {
  constructor(private readonly repo: IAcademicTrackRepo) {}

  async createAcademicTrack(
    schoolId: string,
    data: IAcademicTrackCreate,
  ): Promise<IAcademicTrack> {
    const name = data.name.trim();
    if (!name) throw new ApiError(422, "Academic track name is required");
    if (await this.repo.findAcademicTrackByName(schoolId, name)) {
      throw new ApiError(422, "Academic track name already exists");
    }
    try {
      return await this.repo.createAcademicTrack(schoolId, {
        name,
        description: data.description?.trim() || null,
      });
    } catch (error) {
      if (isUniqueConstraintError(error)) {
        throw new ApiError(422, "Academic track name already exists");
      }
      throw error;
    }
  }

  async getAcademicTracks(
    schoolId: string,
    isActive?: boolean,
  ): Promise<IAcademicTrack[]> {
    return await this.repo.getAcademicTracks(schoolId, isActive);
  }

  async getAcademicTrackById(
    schoolId: string,
    id: string,
  ): Promise<IAcademicTrack | null> {
    return await this.repo.getAcademicTrackById(schoolId, id);
  }

  async updateAcademicTrack(
    schoolId: string,
    id: string,
    data: IAcademicTrackUpdate,
  ): Promise<IAcademicTrack | null> {
    const existing = await this.repo.getAcademicTrackById(schoolId, id);
    if (!existing) return null;

    const name = data.name?.trim();
    if (name !== undefined && !name) {
      throw new ApiError(422, "Academic track name is required");
    }
    if (name && name !== existing.name) {
      if (
        await this.repo.findAcademicTrackByName(schoolId, name, existing.id)
      ) {
        throw new ApiError(422, "Academic track name already exists");
      }
    }

    const update: IAcademicTrackUpdate = {};
    if (name !== undefined) update.name = name;
    if (data.description !== undefined) {
      update.description = data.description?.trim() || null;
    }
    if (typeof data.isActive === "boolean") update.isActive = data.isActive;

    if (Object.keys(update).length === 0) {
      throw new ApiError(422, "At least one valid track field is required");
    }

    try {
      return await this.repo.updateAcademicTrack(schoolId, id, update);
    } catch (error) {
      if (isUniqueConstraintError(error)) {
        throw new ApiError(422, "Academic track name already exists");
      }
      throw error;
    }
  }

  async replaceTrackSubjects(
    schoolId: string,
    id: string,
    subjectIds: string[],
  ): Promise<IAcademicTrack> {
    const result = await this.repo.replaceTrackSubjects(
      schoolId,
      id,
      subjectIds,
    );
    if (result === "notFound")
      throw new ApiError(404, "Academic track not found");
    if (result === "inactiveTrack") {
      throw new ApiError(
        422,
        "Subjects cannot be assigned to an inactive track",
      );
    }
    if (result === "invalidSubject") {
      throw new ApiError(
        422,
        "All subjects must belong to the same school as the academic track",
      );
    }
    const track = await this.repo.getAcademicTrackById(schoolId, id);
    if (!track) throw new ApiError(404, "Academic track not found");
    return track;
  }
}
