import { DEFAULT_TIME_OF_DAY_SETTINGS, } from "../generator.types.js";
import { filterDomain } from "../helper/generator.helper.js";
import { checkGenerationDeadline } from "../generator-error.js";
export const forwardCheck = ({ domains, placedLesson, timetable, timeOfDaySettings = DEFAULT_TIME_OF_DAY_SETTINGS, maxConsecutivePeriods, maxTeacherPeriodsPerWeek, teacherAvailability = [], deadline, }) => {
    checkGenerationDeadline(deadline);
    const updatedTimetable = [...timetable, placedLesson];
    const updatedDomains = domains.map((domain) => {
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
