import { DEFAULT_TIME_OF_DAY_SETTINGS, } from "../generator.types.js";
import { orderValues, selectNextLesson } from "./mrv.heuristic.js";
import { createPlacedLesson } from "../helper/generator.helper.js";
import { checkGenerationDeadline } from "../generator-error.js";
export const backtrack = ({ domains, timetable, availableSlots, maxConsecutivePeriods, maxTeacherPeriodsPerWeek, teacherAvailability, timeOfDaySettings = DEFAULT_TIME_OF_DAY_SETTINGS, deadline, }) => {
    checkGenerationDeadline(deadline);
    if (domains.length === 0) {
        return true;
    }
    const nextLesson = selectNextLesson(domains);
    checkGenerationDeadline(deadline);
    if (!nextLesson) {
        return false;
    }
    const remainingDomains = domains.filter((domain) => domain.lesson.id !== nextLesson.lesson.id);
    const orderedCandidates = orderValues({
        domain: nextLesson,
        remainingDomains,
        timetable,
        availableSlots,
        timeOfDaySettings,
        maxConsecutivePeriods,
        maxTeacherPeriodsPerWeek,
        teacherAvailability,
        deadline,
    });
    checkGenerationDeadline(deadline);
    for (const { slot, remainingDomains: updatedDomains } of orderedCandidates) {
        checkGenerationDeadline(deadline);
        const placedLesson = createPlacedLesson(nextLesson, slot);
        timetable.push(placedLesson);
        if (backtrack({
            domains: updatedDomains,
            timetable,
            availableSlots,
            maxConsecutivePeriods,
            maxTeacherPeriodsPerWeek,
            timeOfDaySettings,
            teacherAvailability,
            deadline,
        })) {
            return true;
        }
        timetable.pop();
    }
    return false;
};
