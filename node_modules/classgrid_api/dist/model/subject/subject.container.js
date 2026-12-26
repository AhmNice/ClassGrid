import { SubjectRepo } from "./subject.repo.js";
import { SubjectService } from "./subject.service.js";
import { academicTrackRepo } from "../academic-track/academic-track.repo.js";
import { SubjectCatalogueRepo } from "./catalogue/catalogue.repo.js";
const subjectRepo = new SubjectRepo();
export const subjectService = new SubjectService(subjectRepo, academicTrackRepo, new SubjectCatalogueRepo());
