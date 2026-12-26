import { TeacherRepo } from "./teacher.repo.js";
import { TeacherService } from "./teacher.service.js";
import { TeacherImportService } from "../../modules/imports/services/teacher.import.service.js";
const teacherRepo = new TeacherRepo();
export const teacherService = new TeacherService(teacherRepo);
export const teacherImportService = new TeacherImportService(teacherRepo);
