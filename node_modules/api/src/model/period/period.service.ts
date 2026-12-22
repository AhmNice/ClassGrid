import { ApiError } from "@/utils/errorHandler.js";
import { normalize } from "@/utils/cleaner.js";
import type { IPaginatedResult } from "@/types/pagination.js";
import type {
  IPeriod,
  IPeriodCreate,
  IPeriodListItem,
  IPeriodListQuery,
  IPeriodReorder,
  IPeriodUpdate,
} from "./period.interface.js";
import { IPeriodRepo, periodRepo } from "./period.repo.js";
import {
  IPeriodScheduleRepo,
  periodScheduleRepo,
} from "./Schedule/schedule.repo.js";

const timePattern = /^([01]\d|2[0-3]):[0-5]\d$/;

const validateTimes = (startTime: string, endTime: string): void => {
  if (!timePattern.test(startTime) || !timePattern.test(endTime)) {
    throw new ApiError(422, "Times must use HH:mm format");
  }
  if (startTime >= endTime) {
    throw new ApiError(422, "Start time must be before end time");
  }
};

export interface IPeriodService {
  createPeriod(data: IPeriodCreate): Promise<IPeriod>;
  createManyPeriods(data: IPeriodCreate[]): Promise<IPeriod[]>;
  getPeriods(
    query: IPeriodListQuery,
  ): Promise<IPaginatedResult<IPeriodListItem>>;
  getPeriodById(id: string): Promise<IPeriod | null>;
  updatePeriod(id: string, data: IPeriodUpdate): Promise<IPeriod | null>;
  deletePeriod(id: string): Promise<boolean>;
  reorderPeriods(data: IPeriodReorder): Promise<IPeriod[]>;
}

export class PeriodService implements IPeriodService {
  constructor(
    private readonly repo: IPeriodRepo,
    private readonly scheduleRepo: IPeriodScheduleRepo,
  ) {}

  async createPeriod(data: IPeriodCreate): Promise<IPeriod> {
    const clean = normalize(data) as IPeriodCreate;
    if (!clean.name) throw new ApiError(422, "Period name cannot be empty");
    validateTimes(clean.startTime, clean.endTime);
    if (clean.isActive !== false) {
      const duplicate = await this.repo.findDuplicateSequence(
        clean.schoolId,
        clean.periodScheduleId,
        clean.sequence,
      );
      if (duplicate) {
        throw new ApiError(422, "Active period sequence already exists");
      }
      const validSchedule =
        clean.periodScheduleId === null
          ? null
          : await this.scheduleRepo.findById(
              clean.schoolId,
              clean.periodScheduleId,
            );
      if (!validSchedule) throw new ApiError(400, "Invalid schedule");
    }
    return await this.repo.createPeriod(clean);
  }

  async createManyPeriods(data: IPeriodCreate[]): Promise<IPeriod[]> {
    if (!data.length) throw new ApiError(422, "At least one period is required");
    const clean = data.map((item) => normalize(item) as IPeriodCreate);
    const scheduleId = clean[0].periodScheduleId;
    if (!scheduleId || clean.some((item) => item.periodScheduleId !== scheduleId)) throw new ApiError(422, "Bulk periods must belong to one schedule");
    const schedule = await this.scheduleRepo.findById(clean[0].schoolId, scheduleId);
    if (!schedule) throw new ApiError(400, "Invalid schedule");
    const sequences = new Set<number>();
    for (const item of clean) {
      if (!item.name) throw new ApiError(422, "Period name cannot be empty");
      validateTimes(item.startTime, item.endTime);
      if (item.isActive !== false) {
        if (sequences.has(item.sequence) || await this.repo.findDuplicateSequence(item.schoolId, scheduleId, item.sequence)) throw new ApiError(422, "Active period sequence already exists");
        sequences.add(item.sequence);
      }
    }
    return this.repo.createManyPeriods(clean);
  }

  async getPeriods(
    query: IPeriodListQuery,
  ): Promise<IPaginatedResult<IPeriodListItem>> {
    return await this.repo.getPeriods(query);
  }

  async getPeriodById(id: string): Promise<IPeriod | null> {
    return await this.repo.getPeriodById(id);
  }

  async updatePeriod(id: string, data: IPeriodUpdate): Promise<IPeriod | null> {
    const existing = await this.repo.getPeriodById(id);
    if (!existing) return null;
    const clean = normalize(data) as IPeriodUpdate;
    if (Object.keys(clean).length === 0) {
      throw new ApiError(400, "No fields to update");
    }
    const startTime = clean.startTime ?? existing.startTime;
    const endTime = clean.endTime ?? existing.endTime;
    validateTimes(startTime, endTime);
    const isActive = clean.isActive ?? existing.isActive;
    if (isActive) {
      const duplicate = await this.repo.findDuplicateSequence(
        existing.schoolId,
        clean.periodScheduleId ?? existing.periodScheduleId,
        clean.sequence ?? existing.sequence,
        id,
      );
      if (duplicate) {
        throw new ApiError(422, "Active period sequence already exists");
      }
    }
    return await this.repo.updatePeriod(id, clean);
  }

  async deletePeriod(id: string): Promise<boolean> {
    return await this.repo.deletePeriod(id);
  }

  async reorderPeriods(data: IPeriodReorder): Promise<IPeriod[]> {
    const activePeriods = await this.repo.getActivePeriods(data.schoolId);
    const activeIds = new Set(activePeriods.map((period) => period.id));
    const requestedIds = new Set(data.periodIds);

    if (requestedIds.size !== data.periodIds.length) {
      throw new ApiError(422, "Period IDs must be unique");
    }
    if (
      activePeriods.length !== data.periodIds.length ||
      data.periodIds.some((id) => !activeIds.has(id))
    ) {
      throw new ApiError(
        422,
        "All and only active periods for the school must be provided",
      );
    }
    return await this.repo.reorderPeriods(data);
  }
}

export const periodService = new PeriodService(periodRepo, periodScheduleRepo);
