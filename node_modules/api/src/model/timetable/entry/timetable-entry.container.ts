import { TimeTableRepo } from "../timetable.repo.js";
import { TimetableEntryRepo } from "./timetabel-entry.repo.js";
import { TimetableEntryService } from "./timetable-entry.service.js";
import { TeacherAvailabilityRepo } from "@/model/teacher/availability/availability.repo.js";

const timetableEntryRepo = new TimetableEntryRepo();
export const timetableEntryService = new TimetableEntryService(
  timetableEntryRepo,
  new TimeTableRepo(),
  new TeacherAvailabilityRepo(),
);
