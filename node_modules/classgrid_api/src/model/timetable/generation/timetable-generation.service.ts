import { ApiError } from "@/utils/errorHandler.js";
import { generateTimetable } from "@/service/generator/generator.js";
import {
  checkGenerationDeadline,
  GeneratorInputError,
  GeneratorTimeoutError,
  MAX_GENERATION_EXECUTION_TIME_MS,
} from "@/service/generator/generator-error.js";
import type {
  ITimetableGenerationHistoryItem,
  ITimetableGenerationRepo,
  ITimetableGenerationStatus,
} from "./timetable-generation.repo.js";
import type { IPaginatedResult } from "@/types/pagination.js";

export interface IGenerateTimetableRequest {
  termId: string;
  name: string;
  schoolId: string;
  userId: string;
}

export class TimetableGenerationService {
  constructor(private readonly repo: ITimetableGenerationRepo) {}

  async enqueue(
    request: IGenerateTimetableRequest,
  ): Promise<ITimetableGenerationStatus> {
    const job = await this.repo.enqueue(
      request.termId,
      request.schoolId,
      request.name,
      request.userId,
    );
    if (!job) throw new ApiError(404, "Academic term not found");
    return job;
  }

  async getStatus(
    generationId: string,
    schoolId: string,
  ): Promise<ITimetableGenerationStatus> {
    const status = await this.repo.getStatus(generationId, schoolId);
    if (!status) throw new ApiError(404, "Generation request not found");
    return status;
  }

  listHistory(
    schoolId: string,
    page: number,
    limit: number,
  ): Promise<IPaginatedResult<ITimetableGenerationHistoryItem>> {
    return this.repo.listHistory(schoolId, page, limit);
  }

  requeueInterrupted(): Promise<number> {
    return this.repo.requeueInterrupted();
  }

  async processNext(): Promise<boolean> {
    const job = await this.repo.claimNextPending();
    if (!job) return false;

    const startTime = Date.now();
    const deadline = startTime + MAX_GENERATION_EXECUTION_TIME_MS;
    try {
      if (!job.requestedTermId || !job.requestedName) {
        throw new GeneratorInputError(
          "Generation request is missing its term or timetable name.",
        );
      }

      const context = await this.repo.getContext(
        job.requestedTermId,
        job.sessionId,
      );
      checkGenerationDeadline(deadline);
      if (!context) {
        throw new GeneratorInputError(
          "The requested term is no longer available.",
        );
      }

      const placements = generateTimetable(context.input, deadline);
      checkGenerationDeadline(deadline);
      if (!placements) {
        throw new GeneratorInputError(
          "No valid timetable could be generated with the current constraints.",
        );
      }

      await this.repo.saveGeneratedTimetable({
        job: {
          ...job,
          requestedTermId: job.requestedTermId,
          requestedName: job.requestedName,
        },
        placements,

        completedAt: new Date(),
        executionTimeMs: Date.now() - startTime,
      });
    } catch (error) {
      const message =
        error instanceof GeneratorInputError ||
        error instanceof GeneratorTimeoutError
          ? error.message
          : "An unexpected error occurred while generating the timetable.";
      if (
        !(error instanceof GeneratorInputError) &&
        !(error instanceof GeneratorTimeoutError)
      ) {
        console.error(`Generation job ${job.id} failed unexpectedly:`, error);
      }
      await this.repo.failJob(
        job.id,
        message,
        new Date(),
        Date.now() - startTime,
      );
    }

    return true;
  }
}
