import {
  IGeneratorTeacherAvailability,
  ILessonDomain,
  IPlacedLesson,
  ITimeOfDaySettings,
  DEFAULT_TIME_OF_DAY_SETTINGS,
} from "@/service/generator/generator.types.js";
import { filterDomain } from "@/service/generator/helper/generator.helper.js";
import { checkGenerationDeadline } from "@/service/generator/generator-error.js";

export const forwardCheck = ({
  domains,
  placedLesson,
  timetable,
  timeOfDaySettings = DEFAULT_TIME_OF_DAY_SETTINGS,
  maxConsecutivePeriods,
  maxTeacherPeriodsPerWeek,
  teacherAvailability = [],
  deadline,
}: {
  domains: ILessonDomain[];
  placedLesson: IPlacedLesson;
  timetable: IPlacedLesson[];
  maxConsecutivePeriods: number;
  maxTeacherPeriodsPerWeek: number;
  timeOfDaySettings?: ITimeOfDaySettings;
  teacherAvailability?: IGeneratorTeacherAvailability[];
  deadline?: number;
}): ILessonDomain[] | null => {
  checkGenerationDeadline(deadline);
  const updatedTimetable = [...timetable, placedLesson];
  const updatedDomains: ILessonDomain[] = domains.map((domain) => {
    checkGenerationDeadline(deadline);
    return filterDomain({
      domain,
      timetable: updatedTimetable,
      maxConsecutivePeriods,
      maxTeacherPeriodsPerWeek,
      teacherAvailability,
      timeOfDaySettings,
      deadline,
    });
  });
  checkGenerationDeadline(deadline);

  if (updatedDomains.some((domain) => domain.slots.length === 0)) {
    return null;
  }

  return updatedDomains;
};
