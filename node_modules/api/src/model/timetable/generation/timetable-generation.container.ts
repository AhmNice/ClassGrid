import { TimetableGenerationRepo } from "./timetable-generation.repo.js";
import { TimetableGenerationService } from "./timetable-generation.service.js";

export const timetableGenerationService = new TimetableGenerationService(
  new TimetableGenerationRepo(),
);
