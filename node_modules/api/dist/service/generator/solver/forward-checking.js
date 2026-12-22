import { filterDomain } from "@/service/generator/helper/generator.helper.js";
import { checkGenerationDeadline } from "@/service/generator/generator-error.js";
export const forwardCheck = ({ domains, placedLesson, timetable, maxConsecutivePeriods, maxTeacherPeriodsPerWeek, teacherAvailability = [], deadline, }) => {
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
            deadline,
        });
    });
    checkGenerationDeadline(deadline);
    if (updatedDomains.some((domain) => domain.slots.length === 0)) {
        return null;
    }
    return updatedDomains;
};
