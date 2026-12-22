import { SubjectRepo } from "./subject.repo.js";
import { SubjectService } from "./subject.service.js";
import { academicTrackRepo } from "@/model/academic-track/academic-track.repo.js";
import { SubjectCatalogueRepo } from "@/model/subject/catalogue/catalogue.repo.js";

const subjectRepo = new SubjectRepo();
export const subjectService = new SubjectService(
  subjectRepo,
  academicTrackRepo,
  new SubjectCatalogueRepo(),
);
