import { academicTrackRepo } from "./academic-track.repo.js";
import { AcademicTrackService } from "./academic-track.service.js";

export const academicTrackService = new AcademicTrackService(academicTrackRepo);
