import { ApiError } from "@/utils/errorHandler.js";
import type { IPaginatedResult } from "@/types/pagination.js";
import type {
  ISubject,
  ISubjectCreate,
  ISubjectListQuery,
  ISubjectSchedulingRequirements,
  ISubjectUpdate,
  ISubjectCsvImportRow,
} from "./subject.interface.js";
import { ISubjectRepo } from "./subject.repo.js";
import { normalize } from "@/utils/cleaner.js";
import type { IAcademicTrackRepo } from "@/model/academic-track/academic-track.interface.js";
import type { ClassStage } from "@/model/class/level/class.interface.js";
import { ISubjectCatalogueRepo } from "@/model/subject/catalogue/catalogue.repo.js";

export interface ISubjectService {
  createSubject(data: ISubjectCreate): Promise<ISubject>;
  importMany(
    data: string[],
    schoolId: string,
  ): Promise<{ imported: ISubject[]; alreadyPresent: ISubject[] }>;
  importCsvMany(
    data: ISubjectCsvImportRow[],
    schoolId: string,
  ): Promise<{ imported: ISubject[]; alreadyPresent: ISubject[] }>;
  getSubjects(query: ISubjectListQuery): Promise<IPaginatedResult<ISubject>>;
  getSubjectById(id: string, schoolId: string): Promise<ISubject | null>;
  updateSubject(
    id: string,
    schoolId: string,
    data: ISubjectUpdate,
  ): Promise<ISubject | null>;
  updateSchedulingRequirements(
    id: string,
    schoolId: string,
    data: ISubjectSchedulingRequirements,
  ): Promise<ISubject | null>;
  deleteSubject(id: string, schoolId: string): Promise<boolean>;
}

export class SubjectService implements ISubjectService {
  constructor(
    private readonly repo: ISubjectRepo,
    private readonly trackRepo: IAcademicTrackRepo,
    private readonly subjectCatalogueRepo: ISubjectCatalogueRepo,
  ) {}

  private async validateTrack(
    schoolId: string,
    classStage: ClassStage[],
    academicTrackId: string | null | undefined,
    existingTrackId?: string | null,
    preserveExistingTrack = false,
  ): Promise<void> {
    if (!academicTrackId) return;
    if (classStage.includes("JSS")) {
      throw new ApiError(
        422,
        "JSS subjects cannot be assigned to an academic track",
      );
    }
    if (preserveExistingTrack && academicTrackId === existingTrackId) return;
    const track = await this.trackRepo.getAcademicTrackById(
      schoolId,
      academicTrackId,
    );
    if (!track) {
      throw new ApiError(422, "Academic track must belong to this school");
    }
    if (!track.isActive) {
      throw new ApiError(422, "Inactive academic tracks cannot be assigned");
    }
  }

  private validateSchedulingRequirements(
    data: ISubjectSchedulingRequirements,
  ): void {
    const { defaultPeriodsPerWeek, defaultMaxPeriodsPerDay } = data;
    if (
      defaultMaxPeriodsPerDay != null &&
      defaultPeriodsPerWeek != null &&
      defaultMaxPeriodsPerDay > defaultPeriodsPerWeek
    ) {
      throw new ApiError(
        422,
        "Maximum periods per day cannot exceed periods per week",
      );
    }
  }

  private async ensureUnique(
    schoolId: string,
    name: string,
    code: string | null | undefined,
    currentId?: string,
  ): Promise<void> {
    const subjects = await this.repo.getSubjects({
      schoolId,
      query: undefined,
      isActive: undefined,
      page: 1,
      limit: 100,
      sortBy: "name",
      sortOrder: "asc",
    });
    const normalizedName = name.trim().toLowerCase();
    const normalizedCode = code?.trim().toLowerCase();
    if (
      subjects.items.some(
        (subject) =>
          subject.id !== currentId &&
          (subject.name.trim().toLowerCase() === normalizedName ||
            (normalizedCode !== undefined &&
              normalizedCode !== null &&
              subject.code?.trim().toLowerCase() === normalizedCode)),
      )
    ) {
      throw new ApiError(422, "Subject name or code already exists");
    }
  }

  async createSubject(data: ISubjectCreate): Promise<ISubject> {
    this.validateSchedulingRequirements(data);
    const clean = normalize(data) as ISubjectCreate;
    if (Object.keys(clean).length === 0) {
      throw new ApiError(400, "Subject data cannot be empty");
    }
    const duplicates = await this.repo.findDuplicate(clean.schoolId, {
      name: clean.name,
      code: clean.code ?? undefined,
    });
    if (duplicates) {
      throw new ApiError(422, "Subject name or code already exists");
    }
    await this.validateTrack(
      clean.schoolId,
      clean.classStage ?? [],
      clean.academicTrackId,
    );
    return await this.repo.createSubject({
      ...data,
      name: clean.name,
      code: clean.code,
      restrictedTimeOfDay: data.restrictedTimeOfDay ?? "NONE",
    });
  }
  async importMany(
    data: string[],
    schoolId: string,
  ): Promise<{ imported: ISubject[]; alreadyPresent: ISubject[] }> {
    if (data.length === 0)
      throw new ApiError(400, "Select at least one catalogue subject");
    if (new Set(data).size !== data.length)
      throw new ApiError(400, "Catalogue IDs must be unique");
    const catalogues = await this.subjectCatalogueRepo.findByIds(data);
    if (catalogues.length !== data.length)
      throw new ApiError(
        422,
        "One or more catalogue subjects are missing or inactive",
      );
    const tracks = await this.trackRepo.getAcademicTracks(schoolId);
    const subjectsToCreate: ISubjectCreate[] = catalogues.map((catalogue) => {
      const suggestedTrack = catalogue.suggestedTrack?.trim();
      let academicTrackId: string | null = null;
      if (
        catalogue.stage === "SS" &&
        suggestedTrack &&
        !/^general$/i.test(suggestedTrack)
      ) {
        const key = suggestedTrack.toLowerCase();
        const matching = tracks.find((track) => track.catalogueKey === key);
        if (!matching || !matching.isActive)
          throw new ApiError(
            422,
            `An active ${suggestedTrack} academic track is required to import ${catalogue.name}`,
          );
        academicTrackId = matching.id;
      }
      return {
        name: catalogue.name,
        code: catalogue.code,
        schoolId,
        classStage: [catalogue.stage],
        academicTrackId,
      };
    });
    return await this.repo.importMany(subjectsToCreate);
  }

  async importCsvMany(data: ISubjectCsvImportRow[], schoolId: string) {
    if (data.length === 0)
      throw new ApiError(400, "Select at least one valid subject");
    if (data.length > 1000)
      throw new ApiError(
        422,
        "A maximum of 1,000 subjects can be imported at once",
      );
    const tracks = await this.trackRepo.getAcademicTracks(schoolId, true);
    const rows = data.map((row) => {
      const name = row.name.trim();
      if (!name)
        throw new ApiError(
          422,
          `CSV row ${row.rowNumber}: subject name is required`,
        );
      if (row.stage !== "JSS" && row.stage !== "SS")
        throw new ApiError(
          422,
          `CSV row ${row.rowNumber}: stage must be JSS or SS`,
        );
      if (row.stage === "JSS" && row.academicTrackId)
        throw new ApiError(
          422,
          `CSV row ${row.rowNumber}: JSS subjects cannot have a track`,
        );
      if (
        row.academicTrackId &&
        !tracks.some((track) => track.id === row.academicTrackId)
      )
        throw new ApiError(
          422,
          `CSV row ${row.rowNumber}: track is inactive or does not belong to this school`,
        );
      return {
        name,
        code: row.code?.trim() || null,
        schoolId,
        classStage: [row.stage],
        academicTrackId:
          row.stage === "JSS" ? null : (row.academicTrackId ?? null),
      };
    });
    const names = new Set<string>();
    const codes = new Set<string>();
    for (const row of rows) {
      const normalized = row.name.toLocaleLowerCase();
      if (names.has(normalized))
        throw new ApiError(422, `Duplicate subject name in CSV: ${row.name}`);
      names.add(normalized);
      const code = row.code?.trim().toLocaleLowerCase();
      if (code && codes.has(code))
        throw new ApiError(422, `Duplicate subject code in CSV: ${row.code}`);
      if (code) codes.add(code);
    }
    return await this.repo.importMany(rows);
  }
  async getSubjects(
    query: ISubjectListQuery,
  ): Promise<IPaginatedResult<ISubject>> {
    return await this.repo.getSubjects(query);
  }

  async getSubjectById(id: string, schoolId: string): Promise<ISubject | null> {
    return await this.repo.getSubjectById(id, schoolId);
  }

  async updateSubject(
    id: string,
    schoolId: string,
    data: ISubjectUpdate,
  ): Promise<ISubject | null> {
    const existing = await this.repo.getSubjectById(id, schoolId);
    if (!existing) return null;
    const classStage = data.classStage ?? existing.classStage;
    const academicTrackId =
      data.academicTrackId === undefined
        ? existing.academicTrackId
        : data.academicTrackId;
    await this.validateTrack(
      schoolId,
      classStage,
      academicTrackId,
      existing.academicTrackId,
      data.academicTrackId === undefined,
    );
    const name = data.name?.trim() ?? existing.name;
    const code =
      data.code === undefined ? existing.code : data.code?.trim() || null;
    this.validateSchedulingRequirements({
      defaultPeriodsPerWeek:
        data.defaultPeriodsPerWeek === undefined
          ? existing.defaultPeriodsPerWeek
          : data.defaultPeriodsPerWeek,
      defaultMaxPeriodsPerDay:
        data.defaultMaxPeriodsPerDay === undefined
          ? existing.defaultMaxPeriodsPerDay
          : data.defaultMaxPeriodsPerDay,
    });
    await this.ensureUnique(existing.schoolId, name, code, id);
    return await this.repo.updateSubject(id, schoolId, { ...data, name, code });
  }

  async updateSchedulingRequirements(
    id: string,
    schoolId: string,
    data: ISubjectSchedulingRequirements,
  ): Promise<ISubject | null> {
    const existing = await this.repo.getSubjectById(id, schoolId);
    if (!existing) return null;
    const requirements = {
      defaultPeriodsPerWeek:
        data.defaultPeriodsPerWeek === undefined
          ? existing.defaultPeriodsPerWeek
          : data.defaultPeriodsPerWeek,
      defaultMaxPeriodsPerDay:
        data.defaultMaxPeriodsPerDay === undefined
          ? existing.defaultMaxPeriodsPerDay
          : data.defaultMaxPeriodsPerDay,
    };
    this.validateSchedulingRequirements(requirements);
    return await this.repo.updateSubject(id, schoolId, requirements);
  }

  async deleteSubject(id: string, schoolId: string): Promise<boolean> {
    return await this.repo.deleteSubject(id, schoolId);
  }
}
