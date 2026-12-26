import { DEFAULT_TIME_OF_DAY_SETTINGS, } from "../generator.types.js";
import { hasConflict, hasExceededDailyLimit, hasExceededMaxConsecutivePeriods, hasExceededTeacherWeeklyLimit, hasReachedWeeklyLimit, hasTeacherUnavailablePeriod, } from "../constraints/hard.constraints.js";
import { checkGenerationDeadline } from "../generator-error.js";
import { checkSubjectRestriction } from "./checkRestriction.js";
export const createPlacedLesson = (domain, slot) => {
    if (domain.lesson.duration === 1) {
        const singleSlot = slot;
        return {
            lesson: domain.lesson,
            day: singleSlot.day,
            periods: [singleSlot.period],
        };
    }
    const doubleSlot = slot;
    return {
        lesson: domain.lesson,
        day: doubleSlot.day,
        periods: [doubleSlot.firstPeriod, doubleSlot.secondPeriod],
    };
};
export const isValidPlacement = ({ candidate, timetable, timeOfDaySettings = DEFAULT_TIME_OF_DAY_SETTINGS, maxConsecutivePeriods = 3, maxTeacherPeriodsPerWeek = 25, teacherAvailability = [], deadline, }) => {
    checkGenerationDeadline(deadline);
    const timetableWithCandidate = [...timetable, candidate];
    return (!timetable.some((placedLesson) => hasConflict(candidate, placedLesson)) &&
        !hasExceededDailyLimit(timetable, candidate, candidate.lesson.maxPeriodsPerDay) &&
        !hasReachedWeeklyLimit(timetable, candidate, candidate.lesson.periodsPerWeek) &&
        !hasExceededMaxConsecutivePeriods(timetableWithCandidate, candidate.lesson.teacherId, maxConsecutivePeriods) &&
        !hasExceededTeacherWeeklyLimit(timetableWithCandidate, candidate.lesson.teacherId, maxTeacherPeriodsPerWeek) &&
        !hasTeacherUnavailablePeriod({
            availability: teacherAvailability,
            teacherId: candidate.lesson.teacherId,
            day: candidate.day,
            periodIds: candidate.periods.map((period) => period.id),
        }) &&
        checkSubjectRestriction(candidate, timeOfDaySettings));
};
export const filterDomain = ({ domain, timetable, timeOfDaySettings = DEFAULT_TIME_OF_DAY_SETTINGS, maxConsecutivePeriods = 3, // ToDo: use timetable configuration instead of hardcoding this value
maxTeacherPeriodsPerWeek = 25, // ToDo: use timetable configuration instead of hardcoding this value
teacherAvailability = [], // ToDo: use timetable configuration instead of hardcoding this value
deadline, }) => {
    if (domain.lesson.duration === 1) {
        const singleDomain = domain;
        const availableSlots = singleDomain.slots.filter((slot) => {
            checkGenerationDeadline(deadline);
            const candidate = createPlacedLesson(singleDomain, slot);
            return isValidPlacement({
                candidate,
                timetable,
                maxConsecutivePeriods,
                maxTeacherPeriodsPerWeek,
                teacherAvailability,
                timeOfDaySettings,
                deadline,
            });
        });
        return {
            ...singleDomain,
            slots: availableSlots,
        };
    }
    const doubleDomain = domain;
    const availableSlots = doubleDomain.slots.filter((slot) => {
        checkGenerationDeadline(deadline);
        const candidate = createPlacedLesson(doubleDomain, slot);
        return isValidPlacement({
            candidate,
            timetable,
            maxConsecutivePeriods,
            maxTeacherPeriodsPerWeek,
            teacherAvailability,
            timeOfDaySettings,
            deadline,
        });
    });
    return {
        ...doubleDomain,
        slots: availableSlots,
    };
};
